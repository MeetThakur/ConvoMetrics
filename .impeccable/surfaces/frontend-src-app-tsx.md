---
version: 1
slug: "frontend-src-app-tsx"
primary_target: "frontend/src/App.tsx"
related_targets: ["frontend/src/components/UploadDropzone.tsx"]
---

# ConvoMetrics app: start screen and report

Scope: the whole app world (start screen, loading, tide-moment story, almanac report, share card). Visitor mode: Experience (the person's own chat is the work; it leads from the first viewport), with the start screen's action held to Persuade rules (a working file drop and sample, visible at once).

Audience and job: someone curious about one of their own chats (partner, friend, family), phone first; reads results like a story, then shares one.

Confirmed decisions: report opens with a skippable story of full-screen tide moments, then the almanac below. Every current stat stays, regrouped into fewer chapters with detail one tap away.

Constraints: fully client-side, nothing uploaded, no third-party requests at runtime, works offline, light and dark, reduced motion respected, charts keep text summaries and data tables. No invented claims or figures; sample data is labelled as the sample.

## Direction contract

THESIS: A conversation has tides. The app prints your chat's tide table: messages as water, busiest day as high water, longest silence as low water, the hours the tide comes in. It refuses both the category default (swipe-through neon Wrapped cards over colour fields) and its opposite (a grey analytics dashboard).

OWN-WORLD: Hydrographic chart and harbour almanac. Cool chart-paper ground by day, deep-water navy by night; depth tints in stepped blues; magenta for lights, the current day and the primary action; sun yellow only for high water. Italic serif for water names and chapter titles, a sturdy grotesk for UI, tabular figures for every reading. Hairline depth contours, soundings, datum lines and tide ticks are the component language: rules, not cards.

STORY: The visitor sees their chat as a tide, understands in one screen what the app does and that the file stays on the device, opens an export or the sample, steps through the tide moments, then reads and shares the almanac.

FIRST VIEWPORT: Phone first. The full screen is water: a full-width tide curve drawn from the sample chat's real daily counts, breathing slowly, high and low water marked like a chart. Headline in italic serif above it. A docked bar at the foot holds the working actions: Open a chat export (drop or pick) and Try the sample. Scrubbing the curve reads any day.

FORM: Tide Table, candidate 7 of 7 on my ordered list (Dear Data postcards, photo-booth strip, mixtape insert, itemised phone bill, transit map, friendship bracelet, tide table). seed:f6c8a20a66c5614f. Signature interaction: scrub the tide curve to read a day; motion grammar: water that rises, breathes and settles, nothing else moves for decoration.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

AS BUILT (24 December 2026): headings are upright bold Schibsted Grotesk, including the start headline. Italic Source Serif 4 is kept for what comes from the chat: its name, its figures, quoted words, names on the current, and the High water and Low water labels. Figures are lining, not tabular. DESIGN.md records the shipped system and wins where the two differ.
