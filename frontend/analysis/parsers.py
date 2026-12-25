import io
import json
import re
import zipfile
from pathlib import Path
from typing import Optional, Tuple
import emoji
import pandas as pd

# The English list from NLTK's stopwords corpus, bundled for offline analysis.
DEFAULT_STOPWORDS = set(Path(__file__).with_name("english-stopwords.txt").read_text(encoding="utf-8").splitlines())
CHAT_ARTIFACTS = {
    "media", "omitted", "deleted", "image", "video", "sticker", "gif",
    "voice", "call", "missed", "message", "audio", "attached", "null",
    "edited", "edit", "pm", "am", "http", "https", "www", "com", "none"
}
# Common Hindi/Hinglish filler, so chats written that way don't drown in it
HINGLISH_STOPWORDS = {
    "hai", "hain", "ki", "ka", "ke", "ko", "se", "bhi", "aur", "toh", "to", "ye", "yeh", "wo", "woh",
    "kya", "tha", "thi", "the", "mai", "main", "hum", "ab", "phir", "kuch", "koi", "karo", "kar", "kr",
    "raha", "rha", "rahi", "rhi", "hu", "hoon", "haan", "han", "na", "nhi", "nahi", "ni", "acha", "accha",
    "bhai", "yar", "yaar", "mera", "meri", "tera", "teri", "tu", "tum", "aap", "abhi", "kal", "bas",
}
COMBINED_STOPWORDS = DEFAULT_STOPWORDS.union(CHAT_ARTIFACTS, HINGLISH_STOPWORDS)

MEDIA_RE = re.compile(
    r"^(?:<media omitted>|(?:image|video|audio|sticker|gif|document|voice message|contact card)\s+omitted"
    r"|<attached: [^>]+>)$",
    re.IGNORECASE,
)
EDITED_RE = re.compile(r"\u200e?<This message was edited>\s*$", re.IGNORECASE)
EMOJI_RUN_RE = re.compile(r"[0-9#*\u0080-\U0010FFFF]+")
DELETED_RE = re.compile(r"^(?:this message was deleted|you deleted this message)\.?$", re.IGNORECASE)


def say_date(when) -> str:
    """A date as people write it: 5 Mar 2024."""
    return f"{when.day} {when:%b} {when.year}"


def quote(text, most: int) -> str:
    """The start of a message, cut between words: hiding names looks for whole ones, so none may be left in part."""
    text = str(text)
    if len(text) <= most:
        return text
    cut = max((i for i, c in enumerate(text[: most + 1]) if c.isspace()), default=0)
    return (text[:cut] or text[:most]).rstrip(" ,.\n\t") + "…"


def parse_telegram(file_bytes: bytes) -> pd.DataFrame:
    """Parse Telegram JSON export in-memory without disk storage."""
    data = json.loads(file_bytes.decode("utf-8", errors="replace"))
    messages = []

    for m in data.get("messages", []):
        if m.get("type") == "message":
            sender = m.get("from") or m.get("actor") or m.get("sender_name") or "Unknown"
            text = m.get("text", "")
            if isinstance(text, list):
                parsed_text = ""
                for part in text:
                    if isinstance(part, str):
                        parsed_text += part
                    elif isinstance(part, dict) and "text" in part:
                        parsed_text += str(part["text"])
                text = parsed_text
            else:
                text = str(text)

            messages.append({
                "timestamp": m.get("date"),
                "sender": sender,
                "message": text,
                "is_media": bool(m.get("photo") or m.get("file") or m.get("media_type")),
            })

    return pd.DataFrame(messages)


def parse_whatsapp(file_bytes: bytes) -> pd.DataFrame:
    """Parse WhatsApp TXT export in-memory across multiple locale formats."""
    text_content = file_bytes.decode("utf-8", errors="replace")

    # Matches both Android and iOS formats:
    # 1. 12/31/22, 11:59 PM - Sender: Message
    # 2. [31/12/2022, 23:59:59] Sender: Message
    # 3. 31.12.2022, 23:59 - Sender: Message
    # 4. 2022-12-31, 23:59 - Sender: Message
    pattern = re.compile(
        r"^\[?(?P<date>\d{1,4}[-./]\d{1,2}[-./]\d{1,4})[, ]\s*(?P<time>\d{1,2}:\d{2}(?::\d{2})?\s*(?:[aApP]\.?[mM]\.?)?)\]?\s*[-~]?\s*(?P<sender>[^:\n]+):\s*(?P<message>.*)$",
        re.IGNORECASE,
    )

    messages = []
    current_msg = None

    for raw_line in text_content.splitlines():
        # Remove invisible RTL / LTR / non-breaking space markers
        cleaned_line = raw_line.replace("\u200e", "").replace("\u202f", " ")
        stripped_line = cleaned_line.strip()

        # Skip completely empty lines before any message starts
        if not current_msg and not stripped_line:
            continue

        match = pattern.match(stripped_line)
        if match:
            if current_msg:
                messages.append(current_msg)
            date_str = match.group("date")
            time_str = match.group("time")
            sender = match.group("sender").strip()
            msg_text = match.group("message").strip()

            current_msg = {
                "timestamp": f"{date_str} {time_str}",
                "sender": sender,
                "message": msg_text,
            }
        else:
            # Multi-line message continuation (preserve empty lines inside text)
            if current_msg:
                current_msg["message"] += "\n" + cleaned_line

    if current_msg:
        messages.append(current_msg)

    return pd.DataFrame(messages)


MAX_UNZIPPED_BYTES = 50 * 1024 * 1024


def _extract_from_zip(file_bytes: bytes) -> Tuple[bytes, str]:
    """Pull the chat export out of a zip, entirely in memory."""
    try:
        zf = zipfile.ZipFile(io.BytesIO(file_bytes))
    except zipfile.BadZipFile:
        raise ValueError("The zip file is damaged or not a zip.")

    with zf:
        candidates = [
            i for i in zf.infolist()
            if not i.is_dir()
            and not i.filename.startswith("__MACOSX")
            and i.filename.lower().endswith((".txt", ".json"))
        ]
        if not candidates:
            raise ValueError("No .txt or .json chat export found inside the zip.")
        best = max(
            candidates,
            key=lambda i: (i.filename.lower().endswith("result.json"), i.filename.lower().endswith(".txt"), i.file_size),
        )
        with zf.open(best) as f:
            # Read with a hard cap: the declared size in a zip header can be forged.
            data = f.read(MAX_UNZIPPED_BYTES + 1)
        if len(data) > MAX_UNZIPPED_BYTES:
            raise ValueError("The file inside the zip exceeds the 50 MB limit.")
        return data, best.filename


def detect_and_parse(file_bytes: bytes, filename: str = "") -> Tuple[pd.DataFrame, str]:
    """Auto-detects file type (.txt, .json or a .zip of either) and parses into a standard DataFrame."""
    if filename.lower().endswith(".zip") or file_bytes[:4] == b"PK\x03\x04":
        file_bytes, filename = _extract_from_zip(file_bytes)
    lower_name = filename.lower()
    first_bytes = file_bytes[:200].strip()
    is_json = lower_name.endswith(".json") or first_bytes.startswith(b"{")

    if is_json:
        df = parse_telegram(file_bytes)
        platform = "Telegram"
    else:
        df = parse_whatsapp(file_bytes)
        platform = "WhatsApp"

    return df, platform


# Day, month and year in any order, then the time with optional seconds and AM/PM (a.m., PM, pm ...).
_STAMP_RE = (
    r"^\s*(?P<a>\d{1,4})[-./](?P<b>\d{1,2})[-./](?P<c>\d{1,4})(?:[T ,]\s*|,\s+)"
    r"(?P<h>\d{1,2}):(?P<m>\d{2})(?::(?P<s>\d{2}))?\s*(?P<ap>[aApP])?\.?(?:[mM]\.?)?\s*$"
)


def _two_digit_year(years: pd.Series) -> pd.Series:
    """Expand 2-digit years the way dateutil does: into the century that keeps them within 50 years of now."""
    now = pd.Timestamp.now().year
    full = years + (now // 100) * 100
    full = full.where(full < now + 50, full - 100)
    return full.where(full >= now - 50, full + 100)


def _parse_timestamps(raw: pd.Series, dayfirst: bool) -> pd.Series:
    """Parse export timestamps quickly with one vectorised pass.

    Rows the fast path cannot read exactly (unusual layouts, impossible dates) go through pandas'
    flexible parser, which is what every row used before, so results match it."""
    text = raw.astype("string")
    parts = text.str.extract(_STAMP_RE)
    nums = parts[["a", "b", "c", "h", "m", "s"]].apply(pd.to_numeric, errors="coerce").astype("float64")
    a_len = parts["a"].str.len().astype("float64")
    c_len = parts["c"].str.len().astype("float64")

    iso = a_len == 4
    year = nums["a"].where(iso, nums["c"])
    first, second = (nums["b"], nums["a"]) if dayfirst else (nums["a"], nums["b"])
    month = nums["b"].where(iso, first)
    day = nums["c"].where(iso, second)
    # Only 2- or 4-digit years are certain; anything else is left to the flexible parser.
    short_year = ~iso & (c_len <= 2)
    year = year.where(~short_year, _two_digit_year(year))
    year = year.where(iso | c_len.isin([2, 4]))
    year = year.where(~iso | (c_len <= 2))
    if dayfirst:
        year = year.where(~iso)  # pandas reads ISO dates day-first here too; keep its answer

    hour = nums["h"]
    ap = parts["ap"].str.lower().astype(object)
    has_ap = ap.notna()
    hour = hour.where(~has_ap | ((hour >= 1) & (hour <= 12)))  # "13:00 PM" is left to the flexible parser
    hour = hour.where(~has_ap, (hour % 12) + (ap == "p").astype(int) * 12)

    fast = pd.to_datetime(
        pd.DataFrame({
            "year": year, "month": month, "day": day,
            "hour": hour, "minute": nums["m"], "second": nums["s"].fillna(0),
        }),
        errors="coerce",
    )

    slow_rows = fast.isna() & raw.notna()
    if not slow_rows.any():
        return fast
    slow = pd.to_datetime(raw[slow_rows], format="mixed", dayfirst=dayfirst, errors="coerce")
    fast = fast.astype(slow.dtype) if fast.dtype != slow.dtype else fast
    fast[slow_rows] = slow
    return fast


def preprocess_messages(df: pd.DataFrame) -> pd.DataFrame:
    """Preprocess, validate timestamps, and extract conversational features."""
    if df.empty:
        return df

    # Day-first or month-first? Look at every timestamp, not just the first few: a day above 12 in either
    # position settles it. (A 4-digit first token is a year, i.e. ISO, which needs no guess.)
    parts = df["timestamp"].dropna().astype(str).str.extract(r"^(\d{1,2})[-./](\d{1,2})[-./]").astype(float)
    first_is_day = bool((parts[0] > 12).any())
    second_is_day = bool((parts[1] > 12).any())
    dayfirst = first_is_day and not second_is_day

    df["timestamp"] = _parse_timestamps(df["timestamp"], dayfirst)
    df = df.dropna(subset=["timestamp"]).copy()
    if df.empty:
        return df

    df["message"] = df["message"].astype(str).str.replace(EDITED_RE, "", regex=True)

    # Flag media placeholders and drop deleted messages so neither skews word stats
    stripped = df["message"].astype(str).str.replace("\u200e", "", regex=False).str.strip()
    if "is_media" not in df:
        df["is_media"] = False
    df["is_media"] = df["is_media"].astype(bool) | stripped.str.match(MEDIA_RE)
    deleted = stripped.str.match(DELETED_RE)
    df.loc[stripped.str.match(MEDIA_RE), "message"] = ""
    df = df[~deleted].reset_index(drop=True)
    df.attrs["deleted"] = int(deleted.sum())
    if df.empty:
        return df

    # "Others" is what a big group's charts call everyone past the fifth person.
    senders = set(df["sender"])
    if "Others" in senders:
        spare = "Others (one person)"
        while spare in senders:
            spare += "'"
        df["sender"] = df["sender"].replace("Others", spare)

    df["date"] = df["timestamp"].dt.strftime("%Y-%m-%d")
    df["hour"] = df["timestamp"].dt.hour
    df["day_name"] = df["timestamp"].dt.day_name()

    # Text length metrics
    df["char_count"] = df["message"].apply(lambda x: len(str(x).replace(" ", "")))
    df["word_count"] = df["message"].apply(lambda x: len(str(x).split()))

    # Robust compound Emoji extraction (ZWJ, skin tones, flags). An emoji is made of non-ASCII code points
    # plus, for keycaps, a digit, # or *; so only runs of those characters are handed to the emoji library,
    # plain-ASCII messages are skipped, and repeated messages are looked up once.
    cache: dict = {}

    def emojis_in(text: str) -> list:
        if text.isascii():
            return []
        found = cache.get(text)
        if found is None:
            found = cache[text] = [
                e["emoji"]
                for run in EMOJI_RUN_RE.findall(text)
                if not run.isascii()
                for e in emoji.emoji_list(run)
            ]
        return list(found)

    df["emojis"] = [emojis_in(str(x)) for x in df["message"]]

    return df
