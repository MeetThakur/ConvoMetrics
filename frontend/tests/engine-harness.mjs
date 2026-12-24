// Runs the chat engine under Pyodide in Node, the same Python runtime the browser worker uses.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { loadPyodide } from 'pyodide';

const runtime = new URL('../public/analysis/pyodide-314.0.8/', import.meta.url);

/** Load Pyodide with the engine's packages and the given engine files ({ 'engine.py': source, ... }). */
export async function loadEngine(files) {
  const python = await loadPyodide({ packageBaseUrl: runtime.pathname, stdout: () => {}, stderr: () => {} });
  await python.loadPackage(['pandas', new URL('emoji-2.16.0-py3-none-any.whl', runtime).pathname]);
  python.FS.mkdirTree('/home/pyodide/analysis');
  for (const [name, contents] of Object.entries(files)) {
    python.FS.writeFile(`/home/pyodide/analysis/${name}`, contents);
  }
  const analyze = python.runPython('from analysis.browser import analyze\nanalyze');
  return { python, analyze: (bytes, name, start = '', end = '') => analyze(bytes, name, start, end) };
}

/** The engine files in frontend/analysis, as they are on disk now. */
export async function currentEngineFiles() {
  const dir = new URL('../analysis/', import.meta.url);
  const files = {};
  for (const name of await readdir(dir)) {
    if (name.endsWith('.py') || name.endsWith('.txt')) files[name] = await readFile(new URL(name, dir), 'utf8');
  }
  return files;
}

// Seeded synthetic chats: no real messages, the same bytes on every run.
const GENERATOR = String.raw`
import random, datetime, json
def build(n, seed):
    random.seed(seed)
    words = "hey ok lol haha coffee tonight tomorrow work meeting sure yes no maybe love that movie dinner where are you home soon call later sounds good what why how nice great thanks sorry wait omg really".split()
    emo = ["😂", "❤️", "👍", "🙏", "😭", "🔥", "🇮🇳", "1️⃣", "👩‍💻", "", "", ""]
    people = ["Ivy", "Jules", "+44 7700 900123", "Mo"]
    t = datetime.datetime(2021, 1, 1, 8, 0)
    rows = []
    for i in range(n):
        t += datetime.timedelta(seconds=random.choice([0, 5, 20, 60, 300, 900, 3600, 7200, 30000]))
        r = random.random()
        if r < 0.03: msg = "<Media omitted>"
        elif r < 0.04: msg = "https://example.com/x?a=%d" % i
        elif r < 0.045: msg = "This message was deleted"
        else: msg = " ".join(random.choices(words, k=random.randint(1, 14))) + random.choice(emo)
        rows.append((t, random.choice(people), msg))
    return rows
def whatsapp_us(rows):
    def stamp(t):
        return f"{t.month}/{t.day}/{t:%y}, {t:%I}:{t:%M} {t:%p}".replace(", 0", ", ", 1)
    return "\n".join(f"{stamp(t)} - {who}: {msg}" for t, who, msg in rows).encode()
def whatsapp_eu(rows):
    return "\n".join(f"[{t:%d/%m/%Y}, {t:%H:%M:%S}] {who}: {msg}" for t, who, msg in rows).encode()
def telegram(rows):
    return json.dumps({"name": "x", "messages": [
        {"id": i, "type": "message", "date": f"{t:%Y-%m-%dT%H:%M:%S}", "from": who, "text": msg}
        for i, (t, who, msg) in enumerate(rows)]}).encode()
rows = build(20000, 7)
big = build(50000, 11)
{"whatsapp-us.txt": whatsapp_us(rows), "whatsapp-eu.txt": whatsapp_eu(rows),
 "result.json": telegram(rows), "whatsapp-50k.txt": whatsapp_us(big)}
`;

/** Build the fixture chats inside Pyodide. Returns [{ name, bytes }]. */
export function makeFixtures(python) {
  const proxy = python.runPython(GENERATOR);
  const chats = proxy.toJs({ dict_converter: Object.fromEntries });
  proxy.destroy();
  return Object.entries(chats).map(([name, bytes]) => ({ name, bytes }));
}

/** Every case the test checks: each fixture whole and limited to a date range, plus the built-in sample. */
export function cases(fixtures) {
  const list = [
    { id: 'sample', name: '', bytes: new Uint8Array() },
    { id: 'sample 2024', name: '', bytes: new Uint8Array(), start: '2024-01-01', end: '2024-12-31' },
  ];
  for (const f of fixtures) {
    list.push({ id: f.name, ...f });
    list.push({ id: `${f.name} 2022 H1`, ...f, start: '2022-01-01', end: '2022-06-30' });
  }
  return list;
}

export const fingerprint = (text) => createHash('sha256').update(text).digest('hex');
