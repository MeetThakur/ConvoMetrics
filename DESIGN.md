---
name: "ConvoMetrics"
description: "A tide table for the messages, silences and rhythms of a chat."
colors:
  accent: "rgb(196 26 92)"
  on-accent: "rgb(255 255 255)"
  sun: "rgb(242 183 5)"
  danger: "rgb(178 34 52)"
  paper: "rgb(236 244 248)"
  sheet: "rgb(247 251 253)"
  surface: "rgb(222 236 244)"
  ink: "rgb(11 37 64)"
  muted: "rgb(66 93 120)"
  rule: "rgb(172 202 222)"
  on-current: "rgb(255 255 255)"
  p1: "rgb(196 26 92)"
  p2: "rgb(14 124 134)"
  p3: "rgb(148 98 0)"
  p4: "rgb(190 70 26)"
  p5: "rgb(42 111 166)"
  p6: "rgb(92 127 43)"
  d1: "rgb(207 231 243)"
  d2: "rgb(169 211 234)"
  d3: "rgb(125 186 224)"
  d4: "rgb(78 152 203)"
  d5: "rgb(42 111 166)"
  d6: "rgb(18 66 112)"
  night-accent: "rgb(255 92 147)"
  night-on-accent: "rgb(6 24 43)"
  night-sun: "rgb(255 200 61)"
  night-danger: "rgb(255 128 128)"
  night-paper: "rgb(6 24 43)"
  night-sheet: "rgb(11 34 58)"
  night-surface: "rgb(14 42 70)"
  night-ink: "rgb(232 243 250)"
  night-muted: "rgb(150 181 206)"
  night-rule: "rgb(36 70 104)"
  night-on-current: "rgb(6 24 43)"
  night-p1: "rgb(255 92 147)"
  night-p2: "rgb(60 198 201)"
  night-p3: "rgb(255 200 61)"
  night-p4: "rgb(255 138 91)"
  night-p5: "rgb(125 183 255)"
  night-p6: "rgb(166 211 107)"
  night-d1: "rgb(12 40 68)"
  night-d2: "rgb(16 56 92)"
  night-d3: "rgb(22 78 124)"
  night-d4: "rgb(36 108 160)"
  night-d5: "rgb(70 148 200)"
  night-d6: "rgb(132 196 232)"
  dock-accent: "rgb(214 36 104)"
  deep-paper: "rgb(8 28 50)"
  shallow-paper: "rgb(158 206 233)"
  light-paper: "rgb(184 20 84)"
  high-water-paper: "rgb(246 190 22)"
  shallow-accent: "rgb(178 16 78)"
  night-shallows: "rgb(14 50 84)"
typography:
  display:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "clamp(2.625rem, 11vw, 5.25rem)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  headline-wide:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  title:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.028em"
  body:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.5
  small:
    fontFamily: "'Schibsted Grotesk Variable', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.25rem
  word:
    fontFamily: "'Source Serif 4 Variable', 'Iowan Old Style', Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  water:
    fontFamily: "'Source Serif 4 Variable', 'Iowan Old Style', Georgia, serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  reading:
    fontFamily: "'Source Serif 4 Variable', 'Iowan Old Style', Georgia, serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  reading-wide:
    fontFamily: "'Source Serif 4 Variable', 'Iowan Old Style', Georgia, serif"
    fontSize: "2.375rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  chat-name:
    fontFamily: "'Source Serif 4 Variable', 'Iowan Old Style', Georgia, serif"
    fontSize: "clamp(2.75rem, 11.5vw, 5.75rem)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.025em"
rounded:
  tide-label: "3px"
  tick: "5px"
  md: "0.375rem"
  full: "9999px"
spacing:
  '1': "0.25rem"
  '2': "0.5rem"
  '3': "0.75rem"
  '3.5': "0.875rem"
  '4': "1rem"
  '5': "1.25rem"
  '6': "1.5rem"
  '8': "2rem"
  '10': "2.5rem"
  '12': "3rem"
  '14': "3.5rem"
  '16': "4rem"
  '20': "5rem"
  '28': "7rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.full}"
    typography: "{typography.control}"
    padding: "0.5rem 1.15rem"
    height: "2.75rem"
  button-secondary:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    typography: "{typography.control}"
    padding: "0.5rem 1.15rem"
    height: "2.75rem"
  button-story-next:
    backgroundColor: "{colors.on-accent}"
    textColor: "{colors.light-paper}"
    rounded: "{rounded.full}"
    typography: "{typography.control}"
    padding: "0.5rem 1.05rem"
    height: "3.25rem"
  chip:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: "0 0.875rem"
    height: "2.25rem"
  chip-selected:
    backgroundColor: "{colors.ink}"
    typography: "{typography.small}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    padding: "0 0.875rem"
    height: "2.25rem"
  field:
    backgroundColor: "{colors.sheet}"
    typography: "{typography.small}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 0.875rem"
    height: "2.5rem"
  word-search:
    textColor: "{colors.ink}"
    typography: "{typography.word}"
    padding: "0 0 0.5rem"
  chapter-link:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    padding: "0 0.4375rem"
    height: "3.25rem"
  chapter-link-current:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "0 0.4375rem"
    height: "3.25rem"
  plate:
    textColor: "{colors.ink}"
    padding: "1rem 0 0"
  reading-row:
    textColor: "{colors.ink}"
    padding: "1rem 0"
  tide-label:
    textColor: "{colors.muted}"
    rounded: "{rounded.tide-label}"
    typography: "{typography.label}"
    padding: "1px 4px 2px"
  day-reading:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0.5rem 0.75rem"
    width: "182px"
  week-day-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    height: "3.25rem"
---

# Design System: ConvoMetrics

## Overview

**Creative North Star: "The Tide Table"**

A conversation has tides. A smooth surface shows the rhythm of a chat across months. Under a fingertip, one day comes into focus with its date and exact count. The busiest day carries a flag. A bracket spans the longest silence.

The harbour almanac gives each finding room to breathe. A few large figures tell the story, then fine rules lead the eye through denser rows of evidence. The page feels like a chart someone can read at arm’s length or study up close.

**Key Characteristics:**

- Cool chart paper by day and deep navy by night.
- Upright headings and italic readings from the chat.
- Full-width water, fine contours and a shared datum.
- Ruled panels with detail one tap away.

## Colors

Stepped blues carry the data, with a magenta light for the eye to follow and a yellow ground for high water.

### Primary

- **Magenta light** (day rgb(196 26 92), night rgb(255 92 147)) marks the main action, the selected reading, the current chapter and the record’s flag. Set action text in white by day and dark navy by night.
- **Dock magenta** (rgb(214 36 104)) carries white lettering on the fixed navy dock in both themes. The shallows use a deeper magenta (rgb(178 16 78)) against pale blue.
- **Magenta ground** (rgb(184 20 84)) fills the streak moment. Here the Next button is white with magenta lettering.

### Secondary

- **High water yellow** (day rgb(242 183 5), night rgb(255 200 61)) belongs to the record. The high water moment and its picture use a fixed yellow ground (rgb(246 190 22)) with dark lettering and warm depth bands.
- **Error red** (day rgb(178 34 52), night rgb(255 128 128)) identifies a problem with a file or a search.

### Tertiary

- **Depth tints** run from the surface to the datum. The five bands of the curve use the first five steps in order. The full scale runs from pale to deep by day (rgb(207 231 243) to rgb(18 66 112)) and from dark to bright by night (rgb(12 40 68) to rgb(132 196 232)).
- **People’s colours** follow the same person through the buoy, bar and current. The day sequence is magenta, teal, ochre, burnt orange, blue and green. In a group of more than six, the first five keep individual colours and the rest share the sixth. Use the ground’s current lettering for names inside the bands.

### Neutral

- **Chart paper** (day rgb(236 244 248), night rgb(6 24 43)) is the page ground. **Sheet** (day rgb(247 251 253), night rgb(11 34 58)) backs fields and controls. **Quiet blue** (day rgb(222 236 244), night rgb(14 42 70)) fills subdued areas.
- **Ink** (day rgb(11 37 64), night rgb(232 243 250)) draws text, datum lines and strong rules. **Slate blue** (day rgb(66 93 120), night rgb(150 181 206)) carries explanations, dates and units. **Contour blue** (day rgb(172 202 222), night rgb(36 70 104)) divides rows.
- **Deep water** (rgb(8 28 50)) anchors the clock chapter and the dock. **Shallows** (day rgb(158 206 233), night rgb(14 50 84)) frame sharing. The story and saved pictures carry their own fixed grounds across themes.

### Named Rules

**The High Water Rule.** Reserve yellow as a scene colour for high water. Keep the record’s flag magenta on the chart.

**The Reading Rule.** Use magenta to locate the active value. Keep the person’s colour beside their name when the reading changes.

## Typography

**Display Font** — Schibsted Grotesk Variable, system-ui, sans-serif  
**Body Font** — Schibsted Grotesk Variable, system-ui, sans-serif  
**Chat Font** — Source Serif 4 Variable, Iowan Old Style, Georgia, serif

The tight, upright grotesk makes the chapter structure easy to scan. The italic serif gives a name or a number the character of a note written directly on the chart.

### Hierarchy

- **Display** (700, clamp(2.625rem, 11vw, 5.25rem), 0.98, −0.04em) sets the opening headline.
- **Headline** (700, 2.75rem rising to 3.75rem at 768px, 0.98, −0.04em) names an almanac chapter. Story headings use a smaller step (1.75rem rising to 2.5rem).
- **Title** (700, 1.375rem, 1.12, −0.028em) heads a ruled panel. Larger section titles use 1.5rem.
- **Body** (400, 1rem, 1.5) carries explanations. Chapter leads open up (1.25rem rising to 1.5rem, 1.5, maximum width 44rem).
- **Label** (400, 0.8125rem, normal tracking, sentence case) identifies units and sources. Column heads use medium weight (500).
- **Chat name** (italic 400) scales with length. Use clamp(2.75rem, 11.5vw, 5.75rem) through 20 characters, clamp(2.375rem, 9.5vw, 4.75rem) through 34 and clamp(2rem, 8vw, 4rem) beyond that. The report sets it tightly (0.98, −0.025em). The opening moment gives it more room (1.02, −0.015em).
- **Story figures** (italic 400, 0.92, −0.035em) shrink with the length of the reading and the available screen height. Cap the size at 15rem. Give a quoted passage slightly more leading (1.06).
- **Readings** (italic 400, 2rem rising to 2.375rem, 1, −0.015em) sit on the same baseline as their units. Inline figures grow to 1.4em. The High water and Low water marks use 1.1875rem.

### Named Rules

**The Water Rule.** Set the chat’s name, its figures, quoted words, names on the current and the High water and Low water chart labels in italic Source Serif 4. Use bold upright Schibsted Grotesk for headings, including the headings of story moments.

**The Lining Figures Rule.** Use lining numerals for upright counts. Align columns by their edges and let the punctuation keep its natural width.

## Layout

Keep the bar, chapter text and footer on one centred column (maximum 76rem including gutters). The gutters double from 1.25rem to 2.5rem at 768px. Let the water reach both screen edges. A scrolling row starts at the text edge and can travel past it.

Use a quarter-rem rhythm. Give each chapter generous vertical space (5rem per side, 7rem from 768px). Leave 3.5rem after a ruled panel and 1.5rem between its heading and drawing. A reading row takes 1rem above and below its text.

On phones, put the reading beside the label and the detail below. At 768px, give the label, figure and detail three columns (9–13rem, 11–15rem, remaining width). The heatmap turns to put hours down the page on narrow screens. At 1024px the clock and its explanation sit side by side, and the chart can carry a double-ruled title block (16rem wide).

## Elevation & Depth

The page is flat. Depth comes from the water bands, a change of ground across a chapter and the contrast of the dock. The small shadows belong to actions, temporary readings and pictures that can be taken away.

### Shadow Vocabulary

- **Primary action** (0 1px 0 rgb(255 255 255 / 0.25) inset, 0 6px 18px −10px accent at 90%) adds a fine highlight and a tinted shadow. Hover lifts the button by 1px and extends the shadow (0 10px 24px −10px accent at full opacity).
- **Floating reading** (0 10px 24px −12px rgb(0 0 0 / 0.55)) separates the date and count from the water.
- **Picture** (0 24px 40px −28px rgb(4 16 30 / 0.75) for a moment, 0 24px 48px −28px rgb(4 16 30 / 0.7) for the share card) outlines the edge of the image.

### Named Rules

**The Ruled Panel Rule.** Give a report panel a single top rule and let its chapter ground show through. Keep the corners square and the panel flat.

## Shapes

Use full pills for actions, filters and name fields. Round a day cell or a floating reading lightly (6px) and the paper behind a scale label just enough to clear the water (3px). A checkbox is a small square (1.375rem, 5px radius). A person’s buoy is a circle (0.625rem).

Draw the date scale as alternating ink and sheet blocks (5px high). Use a slanted gap across a cut line, a circular point at the record and a thin bracket for low water. Line icons use a 24-unit grid with rounded ends and joins (1.5-unit stroke).

## Components

### Buttons

A solid pill leads, with a quieter outlined action beside it.

- **Shape** — fully rounded (9999px), at least 2.75rem high, with a 0.5rem icon gap.
- **Primary** — magenta with contrasting lettering and medium text (500, 0.9375rem). Pad the button vertically and horizontally (0.5rem 1.15rem).
- **Secondary** — ink on a translucent sheet (60%) with a fine ink border (1px, 22%). Hover brings the sheet to full opacity and the border to 55%. Story controls use solid paper.
- **Large** — at least 3.25rem high. Use 1.05rem side padding, reduced to 0.7rem through 380px. From 640px use 1.5rem and 1rem text.
- **Hover and focus** — ease changes over 200ms. Press scales to 98% over 80ms. Give keyboard focus a magenta outline (2px, offset 3px). Disabled actions fade to 45%.

### Chips

The filter row reads as a run of short choices.

- **Style** — muted text on a clear pill (0.875rem text and side padding, 2.25rem minimum height).
- **State** — hover adds a wash of ink (6%). A pressed filter uses ink behind paper lettering. Increase the minimum height to 2.75rem on coarse pointers and through 767px.

### Cards / Containers

A chart panel begins with a line. The share card is a picture with its own edges.

- **Panel** — square corners, transparent ground, no shadow. Draw the top rule in ink (1px, 85%) and leave 1rem before the heading. Divide rows with contour blue.
- **Picture** — square edges and a soft shadow. The colour choices show a split between the ground and the third depth tint (58% and 42%). Outline the selected swatch in magenta (2px).

### Inputs / Fields

A name sits in a pill. A word sits on a line.

- **Field** — ink on sheet, full radius, 0.875rem side padding and a fine border (1px ink at 20%). Minimum height is 2.5rem, rising to 2.75rem on coarse pointers and through 767px.
- **Focus** — hover deepens the border to 45%. Focus changes it to magenta with a soft ring (3px, 18%).
- **Word search** — italic serif on a transparent ground with a single bottom rule (1px ink at 80%). Use 0.5rem bottom padding and grow the text from 1.875rem to 2.25rem at 768px.

### Navigation

The sticky chapter bar reads like a contents line. Use a translucent paper ground (95%), a fine bottom rule and plain links (3.25rem minimum height, 0.4375rem side padding). Muted words turn to ink on hover. The current chapter adds a magenta underline (3px). Allow horizontal scrolling on phones. Show the mark and the short chat note from 768px.

### Tide curve

The surface shows a smoothed daily average. The reading gives the exact day.

- **Surface** — draw five bands at equal fractions of the water height (100%, 80%, 60%, 40%, 20%). Trace the top in ink (1.75px) and the inner contours in fine ink (16%). Lead the eye to the record with a magenta flag.
- **Day lines** — draw a line for every nonzero day only when the span covers at least two days and every day has room (4.5px each). Omit the entire set in tighter spans. Mark every drawn value beyond the scale with a slanted break.
- **Reading** — a selected day gets a magenta stem (2px) and a point (5px radius). Set the date above the italic count in a compact ink box (182px wide, 0.5rem vertical and 0.75rem horizontal padding).
- **Motion** — the water rises over 1.4s, swells gently and ripples under the pointer. Reduced motion shows the settled curve immediately.

### Currents and tide clock

Each current widens with the number of messages a person sent that month. Stack the bands around a common centre line. Place names where the band has room across the whole word. Keep full names in the key. The clock runs clockwise from midnight at the top. Its 24 wedges grow outward relative to the busiest hour. A heavy night arc (6 units) meets a fine day arc (1 unit) at 06 and 18.

## Do's and Don'ts

### Do:

- **Do** give every interactive chart a reading by touch, mouse and keyboard, a text summary and a captioned data table for screen readers.
- **Do** let the arrow keys step through readings and Home and End reach the bounds. Keep the exact value available even when the drawing is smoothed.
- **Do** keep the sample identified and the words and figures faithful to the chat.

### Don't:

- **Don't** float report panels or surround each chart with a rounded border.
- **Don't** draw a partial set of day lines or hide a value cut off by the scale.
- **Don't** use yellow for ordinary actions or set chapter headings in italic serif.
