# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People curious about one of their own chats: a partner, a friend, a sibling, a family group. They open ConvoMetrics in a moment of curiosity or nostalgia ("how much do we actually talk?", "who texts first?"), look around their results, and share a fun one with the other person or online. They want a clear, well-made app that gets to the point. Most chats are one-to-one; group chats also occur and must work.

Phone first: many people export the chat on their phone and open it right there. Desktop matters too and adapts from the phone design.

## Product Purpose

Turn a WhatsApp or Telegram chat export into a personal report: who talks more, when you talk, how fast replies come, the words and emoji each person leans on, streaks and silences, and a share card. Success is a person who reaches their results within seconds of opening a file, enjoys reading them, and shares one.

## Positioning

Everything happens on the person's own device. The chat file is read and analysed inside the browser tab (a Python engine running in a Web Worker); there is no server, no upload and no account. After one visit it also opens and works offline. A service that analyses chats on its servers cannot truthfully say this.

## Operating Context

- Input: a WhatsApp `.txt`, a Telegram `result.json`, or a `.zip` of either, up to 50 MB. The start screen explains how to export from each app.
- A built-in sample chat (two fictional people, about two years, 13,350 messages) lets people try it without their own export.
- The first analysis loads a ~15 MB analysis engine from the same site; the start screen preloads it while idle. Later visits use the browser cache.
- Results can be limited to a year or a custom date range, re-analysed in well under a second.
- Names can be hidden (Person A, Person B) or renamed before sharing; phone-number senders are common in WhatsApp exports.

## Capabilities and Constraints

- Report pages: Overview, People, Activity, Replies, Words (with a search for any word), Emoji, Links and media, Save and share (a 1080×1350 card, JSON, two CSVs), and Story (up to twelve 1080×1920 cards). Every figure the engine produces is on one of them.
- Fully client-side: no third-party requests at runtime; fonts and icons are bundled. Content-Security-Policy allows only same-origin connections and workers.
- Light and dark themes; follows the system until the person chooses.
- Stack: React 18, Vite, Tailwind CSS 3, hand-drawn SVG and canvas charts, Pyodide in a Web Worker, deployed as static files on Vercel.

## Brand Commitments

- Name: ConvoMetrics.
- Open source on GitHub (github.com/MeetThakur/ConvoMetrics).
- Plain, specific copy; nothing that reads as machine-written filler.

## Evidence on Hand

- The sample chat (`frontend/analysis/sample.py`) is the only demonstration data; it is fictional and labelled as a sample.
- No testimonials, user counts, press or ratings exist. None may be invented.
- Real brand icons for WhatsApp and Telegram, and file-type icons, are in `frontend/src/assets/icons/` with licence notes.

## Product Principles

1. Private by construction: the chat never leaves the device, and the interface makes that obvious without lecturing.
2. Results in seconds: opening a file or the sample is one obvious step, on a phone as much as a desktop.
3. The report first, the story last: open on the numbers, keep every page one step away, and let the story be something people choose to play.
4. Made to be shared: every result worth sharing can become a picture, with names hidden when wanted.
5. Honest numbers: never show a figure the data cannot support (for example, reply times only from measurable gaps).

## Accessibility & Inclusion

Charts carry text summaries and data tables for screen readers; motion respects reduced-motion preferences; sound only follows an action, never carries information on its own, and can be turned off from any page; controls are keyboard reachable with visible focus. Keep these.
