---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/pages/NowPlaying.tsx","src/pages/Home.tsx"]
---

## Scope

The whole Musico app shell and every screen (Operate mode): Home, Search, Library, Album, Artist, Playlist, Now Playing, Queue, Recents, Recently Added, Stats, Profile, Settings, Login, mini player, desktop player bar, song action sheet. Phone and desktop equally.

## Audience and job

The owner and friends/family on one private Navidrome server. Job: find something, press play, keep it playing. Non-technical listeners must never hunt for a control.

## Direction contract

THESIS: Musico reads as a live departure board for your music: what is playing now and what departs next, in exact columns that update in place. It refuses the category default of shelves of rounded cards on a black wash with a green accent.

OWN-WORLD: Ink #0B0D10 ground, slate #1C2127 panels, steel #6B7178 secondary ink, panel #E6E8EB primary ink, one alert yellow #FFD400 reserved for live state (now playing, a change, the primary action). Light theme inverts to panel ground with ink. Hairline 1px rules instead of boxes, square-ish 4px corners, no blur glass, no gradients except the album-art accent wash in Now Playing. Type: Barlow Condensed (display, uppercase codes and titles), JetBrains Mono (uppercase tracked labels and every number, tabular), Inter (song titles and body).

STORY: The listener sees what is playing, what is next, and where to go in one glance; tables of songs read like a board with fixed columns (#, TITLE / ARTIST, ALBUM, TIME); every change (a song starts, AI Radio adds tracks) lights yellow until noticed.

FIRST VIEWPORT: Phone Home: a header strip with MUSICO wordmark, live clock and profile; a "Now boarding" pass for the current or last song (art, title, artist, segmented ALBUM / YEAR / TRACK / QUALITY, play button in yellow); then "Next departures" (the queue board, 5 rows); then album rails with mono labels. Mini player docked above a four-tab bar (Home, Search, Library, Queue). Desktop: left rail (wordmark, nav, playlists), main column, right Up Next board, bottom player bar spanning the width.

FORM: Departure board (vernacular-ephemera-boarding-pass-and-gate-board), challenger chosen by the user over my ordered list; seed:8fa0c224560387db. Signature move: the Up Next board reranks rows in place with row identity preserved (FLIP), and new or changed rows hold a yellow mark until seen; the playing song is a segmented boarding pass.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
