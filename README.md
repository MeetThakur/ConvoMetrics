# ConvoMetrics

ConvoMetrics turns a WhatsApp or Telegram export into a report on your chat: who writes most, who starts, how fast replies come, when you talk and the words you lean on.

It runs entirely in your browser. There is no server, no account and no upload, so the chat never leaves your device.

**Try it:** [convometricsapp.vercel.app](https://convometricsapp.vercel.app/). There is a sample chat if you don't have an export to hand.

![The start page, with the sample chat's report under the headline](docs/images/start.jpg)

| Overview | Activity |
| --- | --- |
| ![The overview: 13,350 messages, a bar for every month in two colours, and what stands out](docs/images/report.jpg) | ![The activity page: days with messages, the longest streak, and every day of two years on a calendar](docs/images/activity.jpg) |
| **Replies** | **Story** |
| ![The replies page: the usual time to reply, the longest silence, and who replies faster](docs/images/replies.jpg) | ![The story page: twelve cards, one figure on each](docs/images/story.jpg) |

On a phone:

| Overview | Words | People, in dark colours |
| --- | --- | --- |
| ![The overview on a phone](docs/images/phone-overview.jpg) | ![The words page on a phone, with a search for any word](docs/images/phone-words.jpg) | ![The people page on a phone in dark colours: Sam 51.2%, Alex 48.8%](docs/images/phone-people.jpg) |

All the pictures show the sample chat, between two made-up people.

## Getting your chat

**WhatsApp**, on your phone:

1. Open the chat and tap the contact or group name.
2. Choose **Export chat**, then **Without media**.
3. Save it to your files, then open the `.txt` or `.zip` in ConvoMetrics.

**Telegram**, on a computer (the phone app can't export):

1. Open the chat in Telegram Desktop.
2. Open the three-dot menu, choose **Export chat history** and untick the media.
3. Set the format to **Machine-readable JSON**, then open `result.json` in ConvoMetrics.

Files can be up to 50 MB, zipped or not. A `.zip` doesn't need unpacking first.

## What's in the report

| Page | What it shows |
| --- | --- |
| Overview | The total, every month in one chart, and what stands out |
| People | Each person's share, how they compare, who wrote when, everyone's totals, and titles such as Night Owl |
| Activity | Every day on a calendar, the week hour by hour, busiest days, streaks, milestones and years |
| Replies | How long each person takes to answer, who starts and who ends, the longest conversations and the fastest back-and-forth |
| Words | The most used words, words only one person says, laughter, repeated messages, and a search for any word |
| Emoji | The favourites, for the chat and for each person |
| Links and media | Who sends photos, videos, stickers and links, and which sites the links go to |
| Save and share | A picture of the whole chat, and the downloads |
| Story | The best of it on up to twelve full-screen cards, to play, step through or save as pictures |

You can count the whole chat, one year, or any two dates.

**Play it back** on the overview runs through the chat month by month, with a note for each person. The sounds are made on your device and can be turned off from any page.

**Hide names** changes everyone to Person A, Person B and so on, in the report, the pictures and the downloads, including inside quoted messages. Nicknames and other details in the messages can still give people away, so look before you share. You can also rename people, which helps when WhatsApp shows phone numbers.

**Downloads** are all the figures as JSON, a table of people as CSV, or messages per day as CSV.

It works on phones and computers, in light and dark, by touch, mouse or keyboard. Charts have their figures as tables for screen readers, and movement stops if your system asks for less of it.

## How things are counted

- A **conversation** ends after an hour of quiet. The next message starts a new one.
- A **reply** is a message from someone other than the last person to write. Gaps over six hours are left out.
- The **usual** reply time is the median, so a few very slow answers don't move it.
- Many WhatsApp exports have no seconds. Replies with the same timestamp as the message before are counted apart, because their exact timing is unknown.
- **Fast back-and-forth** means at least four messages, with no gap over five minutes.
- A **title** needs one clear winner. If two people tie, nobody gets it.
- Common filler words in English and Hinglish are left out of the most used words. In other languages, filler words will show up there.

## Privacy

- Your export is opened, unzipped and counted in the browser tab. The browser is told to connect only to the site the app came from, and a test fails if the app requests anything beyond its own files.
- Nothing about the chat is stored. Close the tab or open another file and it is gone.
- The app's own files are cached after the first visit (about 15 MB), so it opens faster and works offline.
- Your settings for sound and colours are kept in the browser.

## Running it yourself

You need Node.js 22 or newer.

```bash
cd frontend
npm ci
npm run dev
```

Then open `http://localhost:5173`. The first run fetches the pinned Python packages and checks them against their checksums.

The engine is Python (pandas), run in a web worker by [Pyodide](https://pyodide.org). The interface is React, Vite and Tailwind CSS, with charts drawn in SVG and canvas.

| Folder | What's there |
| --- | --- |
| `frontend/analysis/` | The engine: reading exports and counting |
| `frontend/src/components/pages/` | One file for each page of the report |
| `frontend/src/components/charts/` | The charts |
| `frontend/src/components/story/` | The story cards and their viewer |
| `frontend/src/lib/` | Sound, motion, names, dates, downloads and the worker |
| `frontend/tests/` | Engine and browser tests |

`PRODUCT.md` says what the app is for, and `DESIGN.md` how it should look, move and sound.

### Tests

```bash
npx playwright install chromium   # once
npm test
```

- `npm run test:engine` compares the engine's output with recorded results, and checks its speed.
- `npm run test:browser` builds the app and uses it in Chromium: privacy, offline use, hidden names, phones, big groups, sound and reduced motion.

If you change what the engine puts out, compare the old and new output by hand, then run `node tests/engine.test.mjs --update` and `npm run sample`. The second one refreshes the sample on the start page.

### Hosting

`npm run build` makes a static site in `frontend/dist/`. Any static host will do. On Vercel, set the project's root to `frontend/`. With Docker:

```bash
docker build -t convometrics .
docker run --rm -p 8000:80 convometrics
```

Then open `http://localhost:8000`.

## Credits

The type is [Onest](https://fonts.google.com/specimen/Onest), bundled with the app. The English filler words come from the NLTK stopwords corpus.

The [launch video](docs/media/convometrics-launch.mp4) shows an earlier design. Its music is "Happy Beats / Business Moves, Vol. 12" by ende.app, its interface sounds are from Kenney (CC0), and its type is Fraunces and Instrument Sans (SIL Open Font License). It was made with HyperFrames and GSAP.

<p align="center">Made by Meet.</p>
