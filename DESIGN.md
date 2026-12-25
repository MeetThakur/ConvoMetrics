---
name: "ConvoMetrics"
description: "A clean app for reading one chat: big plain figures, quiet pages, and colour that always means a person."
colors:
  bg: "rgb(255 255 255)"
  side: "rgb(246 246 244)"
  soft: "rgb(241 241 238)"
  ink: "rgb(20 22 26)"
  muted: "rgb(95 100 109)"
  line: "rgb(228 229 232)"
  danger: "rgb(178 34 34)"
  p1: "rgb(20 98 74)"
  p2: "rgb(214 108 64)"
  p3: "rgb(63 111 216)"
  p4: "rgb(176 68 156)"
  p5: "rgb(192 138 0)"
  p6: "rgb(0 146 168)"
  h1: "rgb(220 222 219)"
  h2: "rgb(187 191 190)"
  h3: "rgb(147 152 154)"
  h4: "rgb(104 110 115)"
  h5: "rgb(63 68 74)"
  h6: "rgb(20 22 26)"
  dark-bg: "rgb(19 20 22)"
  dark-side: "rgb(26 27 30)"
  dark-soft: "rgb(34 36 40)"
  dark-ink: "rgb(242 242 239)"
  dark-muted: "rgb(164 169 177)"
  dark-line: "rgb(48 50 56)"
  dark-danger: "rgb(255 138 128)"
  dark-p1: "rgb(42 168 115)"
  dark-p2: "rgb(232 116 63)"
  dark-p3: "rgb(90 139 240)"
  dark-p4: "rgb(197 102 182)"
  dark-p5: "rgb(185 134 8)"
  dark-p6: "rgb(0 163 187)"
typography:
  display:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "clamp(2.625rem, 5.9vw, 5.125rem)"
    fontWeight: 650
    lineHeight: 1
    letterSpacing: "-0.047em"
  headline:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "0.9688rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.006em"
rounded:
  bar: "4px"
  control: "12px"
  panel: "16px"
---

# Design System: ConvoMetrics

The values live in `frontend/src/index.css` (tokens and shared classes) and `frontend/tailwind.config.js` (their names). This file says what they are for.

## Overview

An app, not a poster. A person opens a chat and is on the overview at once: the total, the whole chat as one chart, and the things that stand out. Everything else is a page away in a menu that never moves. The story is the last page, and plays only when asked.

The look is white (or near-black) paper, one typeface, large plain figures, hairlines instead of boxes, and strong colour used for one thing.

## Colours

**Colour means a person.** `p1` to `p6` belong to people and to nothing else: bars, dots, their part of any chart. The order is fixed by the whole chat, so someone keeps their colour when the dates change. Past six people the busiest five have their own and everyone else shares the sixth. The set was checked for colour blindness on both backgrounds; keep the order. The first two are a pine green and a terracotta, softened as far as the check allows: a darker orange runs into the green.

**Everything else is ink.** Amounts that belong to nobody (words, hours, days) run from `h1` to `h6`, lightest to darkest. In dark mode the ramp flips, so more is always further from the background. The bar being read, or the highest one, is solid ink and the rest are `h2`.

**Text is ink or muted**, never a person's colour. A dot beside a name carries the colour.

`danger` is for errors only.

## Typography

Onest, bundled with the app, for everything. Headings are 650 and tight (-0.03em); page text is regular at 15.5 px. The big figures use the same face at 600 to 700, tighter still.

Figures are proportional, not tabular: Onest's tabular "1" leaves a hole. The one exception is the seconds counter on the start page, which would jitter.

No small capitals, no labels above headings, no italics for effect.

## Layout

- From 768 px: a 15.25 rem sidebar with every page, and names, colours and "Open another chat" at the bottom. Content is at most 70 rem wide.
- Below 768 px: five tabs along the bottom (Overview, People, Activity, Words, More). More is a sheet with the other pages and the settings.
- Pages: Overview, People, Activity, Replies, Words, Emoji, Links and media, Save and share, Story. The address holds the page (`#replies`), so Back works. Nothing about the chat goes in it.
- Every page ends with a ruled link to the next one; the story, being last, has none.
- Sections sit 3.5 to 4 rem apart with a heading and at most one line of explanation. Pairs of sections go side by side only where both keep room to breathe.
- Tables of people become a list of small figures when the columns would squeeze the names.

## Elevation

Flat. A hairline separates rows, a black rule tops a headline figure, and `side` or `soft` marks a panel or a control. The only shadows are under the selected menu item, the selected segment and the preview on the start page.

## Components

- **Buttons.** `.btn-solid` (ink on paper reversed) for the one main action, `.btn` (outline) for the rest. 12 px corners, at least 44 px tall.
- **Segments.** `.seg`: two to six choices in a soft tray, the chosen one raised. More than that, or more than fit in a row, becomes a menu.
- **Stats.** A black rule, a label, a large figure with a small unit, and one line of context if it needs any.
- **Rows.** Hairline, name on the left, figure on the right. Equal values share a rank.
- **Bars.** 8 px tall, rounded, on a soft track. A long note moves under the name on a phone.
- **Months, columns, calendar, week.** All drawn in SVG or plain elements at real pixel size. Each can be read by hover, by a tap or a sideways drag, or with the arrow keys, and says what it is on in a line above it. A page scrolled from on top of a chart leaves the chart alone, and a reading ends when the pointer leaves or something else is tapped. Selecting a month offers to show only that month.
- **Summary card** (1080 x 1350) and **story cards** (1080 x 1920). One canvas function paints both the screen and the saved file, so they cannot differ. Grounds: ink, paper, sand, green, orange. On green and orange, people are told apart by strength and not by hue. Text on a person's colour is white where that reads at 4.5:1, or else ink. On a phone held sideways the card takes the full height and its controls sit beside it.

## Motion

Motion shows where something came from or what changed. It happens once, settles without a bounce, and never holds anyone up. Easing is `cubic-bezier(0.22, 1, 0.36, 1)`.

- **Arriving.** The headline rises from behind its line, then the buttons and the preview. When a chat opens, the preview's frame grows into the app's frame (a view transition), and the bars draw in as it lands.
- **Reading down.** A section settles by 16 px as it is reached. Bars grow, the rule over a headline figure is drawn, and the calendar is uncovered from the left, the way time runs.
- **Changing.** Figures roll to a new value; while someone is pointing along a chart they change in a tenth of a second, so they can be read. The menu highlight slides to the new page. Pages and colour themes fade.
- **Play it back** (overview). The months come in one by one, the total counts up with them, and each person has a voice.

Nothing loops, except the bars on the sound switch while something is ringing. No tilts, bounces, parallax or cursor effects. With reduced motion everything is simply there, and the story waits to be stepped through.

## Sound

On to start with, and quiet. The switch is on the start page, in the sidebar (under More on a phone) and in the story, and the choice is remembered.

- **Buttons and links are silent.** A sound either reads the chat out or says that something finished or failed.
- **Charts.** Moving along one plays each reading as a soft note, higher for more.
- **Play it back.** Up to three people, each in their own octave and on their own side.
- **The story.** One chord a card, from a set of four that lead into one another.
- **Marks.** A chat opened, a file saved, something failed.

All of it is made on the device from one five-note scale (`frontend/src/lib/sound.ts`), so there is nothing to download and any notes agree. Nothing sounds before the first press, when the tab is hidden, or while a page scrolls under a still pointer. Sound never says anything the screen doesn't.

## Words

- Say what the number is, the way a friend would: "Sam starts most conversations", "19.6 days of silence".
- Times in the 12-hour form, "10 pm". Ranges with "to", not a dash, except under a chart's bars where there is no room for the word.
- They/them for everyone.
- A statement that names someone needs one clear leader. Ties, and chats too small to show a habit, say nothing.
- Never show a figure the export cannot support. Replies that share a timestamp are counted apart, labelled, and hatched where the other bands are shaded. They do count as "within a minute", and that share is only given when the export has seconds.

## Accessibility

Each chart has a one-line summary and a data table for screen readers. Focus is always visible, targets are at least 44 px on touch screens, and changing page moves focus to its heading. The story traps focus while open, closes with Escape, and returns to where it was opened from.

## Do and don't

- Do keep one idea per section and let the figure lead.
- Do check a chart with one person, two, four and ten, and with one day and four years.
- Don't use a person's colour for a button, a highlight or a mood.
- Don't put sections in cards, or cards in cards.
- Don't add a second typeface.
- Don't open with the story.
- Don't give a button a sound.
