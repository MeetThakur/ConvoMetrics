# ConvoMetrics

**ConvoMetrics** turns a WhatsApp or Telegram export into a report on your chat: when you talk, who starts, how fast replies come and the words you lean on. It draws the chat as a tide that rises on busy days and falls when nobody writes.

It is a static site. The analysis is Python, running in the browser through Pyodide, so the chat and the results never leave your device.

**Try it:** [convometricsapp.vercel.app](https://convometricsapp.vercel.app/)

![The start screen: the sample chat's messages per day drawn as a tide, with high and low water marked](docs/images/start.jpg)

| The moments | The report |
| --- | --- |
| ![Full-screen story moments: busiest day, longest silence, busiest hour](docs/images/moments.jpg) | ![The report on desktop: the chat's tide, its longest silence and its busiest day](docs/images/report.jpg) |

Every picture here shows the built-in sample chat between two made-up people. The [24-second launch video](docs/media/convometrics-launch.mp4) shows an earlier design.

---

## Privacy & Architecture Guarantee

- **On-device analysis.** The browser reads and decompresses your export, calculates analytics, and builds the word-search index locally.
- **In-memory sessions.** Starting a new file or closing the page releases the selected file, calculated results, and analysis worker. Downloads and clipboard actions happen when you choose them.
- **Static assets.** The Python runtime and packages load from the same origin as the app. The start screen begins loading them in the background once the page is idle (skipped when the browser asks to save data), so the first file opens faster.
- **Works offline.** A service worker keeps the app's files and the Python runtime in the browser's cache after the first visit, so later visits open faster and work with no connection. It caches only the app's own files; chat exports are read from disk and never stored.

---

## Key Features

**Input**
- WhatsApp `.txt`, Telegram `result.json`, or a `.zip` of either (unzipped in memory, no need to extract first).
- File type and size checks, with a 50 MB limit for the file and the chat export inside a ZIP.
- A date filter: all time, one calendar year, or any custom range, re-analysed from the same file.
- A built-in sample chat to try the app without an export.

**The moments**

A new chat opens on its biggest readings, one full screen each: the whole tide, high water (busiest day), low water (longest silence), who carries the chat, the busiest hour, the longest streak, the top word, the top emoji and the first message. Step with a tap, a swipe or the arrow keys, save any of them as a 1080×1920 picture, or skip straight to the report.

**The report**

| Chapter | What is in it |
| --- | --- |
| The tides (days) | Messages a day, busiest day, longest silence and streak, every day of each year with the week around it; milestones, other streaks and yearly totals |
| Currents (people) | Each person's messages over time, who starts, who has the last word, usual reply time, titles such as Night Owl; reply bands, long conversations, rallies, double-texting |
| The tide clock (hours) | A 24-hour dial, each person's own day, the whole week hour by hour; weekdays, months, parts of the day |
| Your words | Most used words, a search for any word, signature words, emoji; writing habits, vocabulary, repeated messages |
| Photos and links | Photos, videos, stickers, links by person and site, deleted messages |
| Share it | The card, names, downloads |

**Sharing and privacy**
- **Hide names** swaps every name for Person A, Person B and so on, in the report, the pictures and the downloads, including inside quoted messages. Nicknames and other details people write can still identify them.
- **Rename people**, useful when WhatsApp shows phone numbers.
- **The card** is a 1080×1350 picture of the whole chat in three colours. Names stay off it until you switch them on.
- **Downloads:** all stats as JSON, a people table as CSV, or messages per day as CSV. They follow what is on screen.

**Interface**
- A day chart and a night chart. It follows your system theme until you choose.
- Built for phones first. Any chart can be read by touch, mouse or arrow keys, and has its figures as a table for screen readers.
- Motion respects the reduced-motion setting.
- In groups, the top five people get their own colour and the rest are gathered as Others. WhatsApp groups take their name from the export's file name.
- Source Serif 4 and Schibsted Grotesk, bundled with the app.

---

## Local development

Use Node.js 22 or newer.

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The dev and build scripts prepare pinned WebAssembly assets and check package checksums.

Run `npm test` for everything: `npm run test:engine` checks the engine's output and speed under Pyodide against recorded fingerprints, and `npm run test:browser` (after `npx playwright install chromium`) checks privacy, offline use and the phone layout in Chromium. After changing the sample chat or the engine's output, run `npm run sample` to refresh the start screen's previews.

## Deployment

Build with `npm run build` from `frontend/` and serve the entire `dist/` directory on a static host. The [Vercel project](https://convometricsapp.vercel.app) uses `frontend/` as its root.

The Docker image serves the same static site.

```bash
docker build -t convometrics .
docker run --rm -p 8000:80 convometrics
```

---

## How to Export Your Chats

### Telegram (Desktop)
1. Open the Telegram Desktop app.
2. Open the desired chat.
3. Click the three dots (top-right corner) and select **Export chat history**.
4. Uncheck media files to keep export file lightweight.
5. Under "Format", select **Machine-readable JSON** (`result.json`).
6. Open the file in ConvoMetrics.

### WhatsApp (Mobile)
1. Open WhatsApp on your phone and open the chat you wish to analyze.
2. Tap the contact or group name at the top.
3. Scroll down and tap **Export Chat**.
4. Choose **Without Media** (creates a `.txt` file).
5. Open the `.txt` or `.zip` in ConvoMetrics on your device.

---

## Tech Stack
- **Browser analysis:** Pyodide, pandas, Emoji, and the English stopword list from the NLTK stopwords corpus
- **Frontend:** React 18, Vite, Tailwind CSS, Motion. The charts are drawn by hand in SVG and canvas.
- **Deployment:** Static hosting or Nginx in Docker

---

## Credits (launch video)

- Music: "Happy Beats / Business Moves, Vol. 12" by ende.app.
- Interface sounds: Kenney (CC0).
- Type: Fraunces and Instrument Sans (SIL Open Font License).
- Made with HyperFrames and GSAP.

---

<p align="center">Made by Meet. 100% in-memory and privacy-first.</p>
