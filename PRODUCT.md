# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Shipped three ways from one codebase: mobile web/PWA, an Android app (Capacitor shell that loads https://musico.prashantshirke.me), and desktop browsers. Phone and desktop are equally important; desktop needs a properly designed wide layout, not a stretched phone UI.

## Users

The owner plus friends and family, each with their own account on a private Navidrome server (about 26 accounts). Most listeners are not technical: everything must be obvious without explanation. The owner also uses power features (queue editing, AI Radio settings, stats).

## Product Purpose

A personal music streaming app for a self-hosted library: browse, search, play, and keep listening. Success means music starts fast, never stops unexpectedly, and the library feels like a premium streaming service rather than a file browser.

## Positioning

It plays the owner's own curated library (about 2,600 songs: Hindi, Punjabi, Marathi, English indie, hip-hop, R&B, qawwali) and its AI Radio keeps going with songs chosen by audio embeddings of the actual tracks (MuQ) instead of popularity data.

## Operating Context

Listening on phones (often with the screen off or in the background, controlled from the Android notification), on desktop while working, and casually by friends who were given an account. Playback state and scrobbles sync back to Navidrome. A Telegram bot on the same server builds playlists ("Vibe: Chill", "Radio: …") that appear in the app.

## Capabilities and Constraints

- Navidrome/Subsonic API through a same-origin proxy (`/api/navidrome`); token auth; no other backend.
- Screens: Login, Home, Library, Search, Album, Artist, Playlist, Now Playing, Queue, Recents, Recently Added, Listening Stats, Profile, Settings; mini player; song action sheet; lyrics panel; install prompt.
- Player: Howler (HTML5 audio), queue, shuffle, repeat, AI Radio auto-refill, sleep timer, data saver, streaming quality, lyrics, scrobbling, Media Session plus a native Android media notification.
- Performance rules from a prior memory audit: virtualized long lists, lazy images, route code-splitting, bounded caches (see CLAUDE.md).
- Deployed as a Cloudflare Worker with static assets (`wrangler deploy`), with a legacy Vercel copy.

## Evidence on Hand

Real album art from the library via `getCoverArt`. No marketing copy, testimonials, or metrics exist; do not fabricate any.

## Product Principles

1. Music first: the current song and its artwork are the hero of every screen.
2. Never make a friend think: plain labels, obvious controls, forgiving gestures.
3. Playback must feel unbreakable: clear state for loading, buffering, and recovery.
4. Same app, right shape: phone and desktop each get a layout made for them.

## Accessibility & Inclusion

Large touch targets (48 px minimum on Android), visible focus, screen-reader labels on every icon control, respects reduced motion and system font scaling, readable contrast in bright outdoor light.
