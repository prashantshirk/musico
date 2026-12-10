---
name: Musico
description: A private music player for a self-hosted Navidrome library, styled as a live departure board.
colors:
  ink: "#0b0d10"
  slate-panel: "#13171c"
  slate-raised: "#1c2127"
  rule: "#23292f"
  steel: "#8c939b"
  panel-ink: "#e6e8eb"
  signal-yellow: "#ffd400"
  alarm-red: "#ff5a4e"
  light-ground: "#e6e8eb"
  light-surface: "#ffffff"
  light-rule: "#c9cdd2"
  light-steel: "#4e555c"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "0em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.02em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.375
  body-secondary:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.14em"
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  chip: "3px"
  control: "4px"
  primary: "6px"
  panel: "8px"
spacing:
  row: "56px"
  touch: "44px"
  gutter-phone: "16px"
  gutter-desktop: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.primary}"
    height: "48px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.panel-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "48px"
  chip-live:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    height: "24px"
  chip-outline:
    backgroundColor: "transparent"
    textColor: "{colors.steel}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    height: "24px"
  board-row:
    backgroundColor: "transparent"
    textColor: "{colors.panel-ink}"
    typography: "{typography.body}"
    height: "{spacing.row}"
  pass-panel:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.panel-ink}"
    rounded: "{rounded.panel}"
    padding: "16px"
---

# Design System: Musico

## Overview

**Creative North Star: "The Departure Board"**

Musico reads like a live departure board for music: what is playing now and what leaves next, set in exact columns that update in place. The ground is a dark ink for night and in-pocket listening, panels are flat slate, and structure comes from 1px hairline rules rather than boxes or shadows. Condensed display type carries names, small uppercase mono labels carry every column header and status, and every number is tabular.

One colour is loud: signal yellow, and only for live state. It marks what is playing, the single primary action on a screen, and anything that has just changed. Everything else stays calm, so a friend can find Play without looking for it.

The category default this refuses is shelves of rounded cards on a black wash with a green accent. Album art is the only imagery; there is no decorative illustration, glass, or gradient except the album-art colour wash at the top of Now Playing.

## Colors

### Primary
- **Signal Yellow** (`#ffd400`): live state only. Now-playing chips, the primary Play button, progress fill, the active tab and nav marker, the selection highlight, newly arrived queue rows (as an 8% tint plus a "New" chip).

### Neutral
- **Ink** (`#0b0d10`): page ground in dark mode.
- **Slate Panel** (`#13171c`) / **Slate Raised** (`#1c2127`): cards, the boarding pass, sidebar, player bar, sheets.
- **Rule** (`#23292f`): every hairline divider and border.
- **Steel** (`#8c939b`): secondary text and labels (6:1 on ink).
- **Panel Ink** (`#e6e8eb`): primary text in dark mode; the ground in light mode.
- **Light Surface** (`#ffffff`), **Light Rule** (`#c9cdd2`), **Light Steel** (`#4e555c`): the light theme. In light mode the primary button and active states use ink, with yellow kept for chips and fills where ink text sits on it.
- **Alarm Red** (`#ff5a4e`): destructive actions only.

### Named Rules
**The Live Signal Rule.** Yellow means "this is happening now". Never use it for decoration, body text, or a paused or idle state.

## Typography

**Display Font:** Barlow Condensed (with Arial Narrow fallback), self-hosted via @fontsource.
**Body Font:** Inter.
**Label/Mono Font:** JetBrains Mono.

### Hierarchy
- **Display** (600, 34px phone / 48px desktop, 1.02): the song title in Now Playing and album, artist and playlist names in their heroes. Keeps the name's own case.
- **Headline** (600, 22–24px, uppercase, 0.02em): section headings and page titles ("Next departures", "Up next", "Library").
- **Body** (Inter 500, 15px): song titles in rows. **Body secondary** (Inter 400, 13px, steel): artists, descriptions.
- **Label** (JetBrains Mono 500, 11px, uppercase, 0.14em, steel; the `.board-label` class): column headers, segment labels, chip text, small links.
- **Data** (JetBrains Mono, 13px, tabular): durations, departure times, counts, queue positions.

### Named Rules
**The Scale Contrast Rule.** Hierarchy comes from the gap between display names and tiny labels. Nothing in between competes; there are no mid-size bold headings.

## Layout

- Phone: a single column inside 16px gutters. Bottom chrome is a 64px four-tab bar (Home, Search, Library, Queue) with a 64px mini player docked directly above it; pages pad 10rem at the bottom.
- Desktop (≥1024px): a fixed 256px left sidebar (wordmark, clock, nav, playlists), content in `max-w-6xl` with 32px gutters, and an 88px full-width player bar. Pages pad 3rem at the bottom.
- Song lists are tables: a mono column header (`#`, Title, Album on md+, Time), then 56px rows divided by hairlines. Album rails scroll horizontally on phones and become 4 to 6 column grids on md and up.
- Touch targets are at least 44px; icon buttons carry an invisible hit area to 48px.

## Elevation & Depth

Flat by default. Depth comes from tonal layering (ink, then slate panel, then slate raised) and 1px hairlines, not shadows. The one shadow is on a queue row while it is being dragged. Sticky headers are opaque; there is no blur or glass.

## Shapes

Corners are small and deliberate: 3px chips, 4px art, buttons and inputs, 6px for the primary Play button, 8px for the boarding-pass panel and sheets. The boarding pass has a perforated tear line: a dashed hairline with two circular notches cut into its edges.

## Components

### Buttons
Primary: signal yellow, ink text, 6px radius, 48px high, mono uppercase label with an icon. Outline: a rule border on transparent, 4px radius, mono uppercase label. Icon buttons: 44px, steel at rest, foreground on hover; a pressed toggle shows a 4px yellow square under the icon.

### Chips
24px high with a 3px radius and mono uppercase text. `signal` is for live state (Now playing, New); `outline` is for neutral facts (AI Radio, Paused, Buffering); `solid` uses ink on panel.

### Board rows (SongRow)
A 56px row: two-digit index or yellow playing bars, 44px art, title over artist, optional album column, tabular time, then star and menu. The playing row gets a 7% yellow tint.

### Boarding pass (Now Playing, Home)
A slate panel with: a status chip and album label, the cover, the display-size title, a segment strip (YEAR / TRACK / FORMAT / KBPS, or QUEUE / TIME LEFT / SOURCE), the perforation, then the stub with progress and transport.

### Departure board (Queue)
The signature component. Upcoming songs with their estimated start time ("Departs", 24-hour), title, time and remove. Rows animate to new positions in place when the order changes (FLIP, 420ms expo-out). Songs AI Radio adds hold a yellow tint and a "New" chip until they have been visible for 2 seconds.

### Navigation
Phone tabs: icon plus a mono label, with a 3px yellow bar over the active tab. Desktop sidebar: 40px rows, the active row filled with the accent colour and a yellow square marker.

### Inputs
44–48px high, 4px radius, rule border, input-tone fill. The focus ring is the global 2px outline in the ring colour.

## Do's and Don'ts

### Do:
- **Do** keep yellow for what is live: the current song, the primary Play, new arrivals.
- **Do** set every number in JetBrains Mono with tabular figures.
- **Do** separate content with 1px hairlines instead of boxes and shadows.
- **Do** keep names (songs, albums, artists) in their own case; uppercase only short labels and headings.

### Don't:
- **Don't** put a kicker or eyebrow label above a heading.
- **Don't** add glass, blur, gradients (other than the Now Playing art wash), or decorative illustration.
- **Don't** colour a paused or idle state yellow.
- **Don't** nest cards, or round art beyond 4px.
