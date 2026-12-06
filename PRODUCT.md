# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Single-file static HTML/CSS/JS (`index.html`, zero build step) deployed on Vercel with one serverless API route (`api/ask.js`).

## Users

Ziad (personal use, shared context with Zyad Ahmed on Instagram). Uses the checklist across desktop and mobile to triage, watch, read, and mark off saved links from Instagram DMs and X bookmarks.

## Product Purpose

A personal triage and review queue for two distinct streams of saved content:
1. **Instagram** (`ig_chat_checklist`): Shared reels and posts from the Instagram chat with Zyad Ahmed (`ziad25.5`), with thumbnail previews, sender attribution (`Me` / `Zyad`), creator name, date, note, and external link.
2. **X Bookmarks** (`x_bookmarks`): Saved X posts from the last 2 months, managed by X Saved, with author handle/name, posted date, text summary, and link.

Success means quickly scanning what's still open, previewing embeds or opening links without friction, sending items to "Saved Items" via `/api/ask`, and checking off completed items reliably.

## Positioning

A calm, personal reading and watch queue that respects the medium of each source—visual gallery for Instagram reels/posts and readable editorial feed for X bookmarks—rather than forcing both into a noisy generic dashboard.

## Operating Context

- Used in both daytime and nighttime lighting; theme follows system `prefers-color-scheme` automatically (with optional manual override).
- Content includes mixed English and Arabic (RTL) creator names, handles, notes, and summaries (`dir="auto"` required).
- Live data backed by Supabase REST API (`ig_chat_checklist` and `x_bookmarks`) with optimistic checkbox updates, 60-second background polling, and `/api/ask` webhook forwarding.

## Capabilities and Constraints

- Must preserve all existing Supabase endpoints, headers, fields, polling, and PATCH logic.
- Must preserve `/api/ask` POST payload structure (`platform`, `id`, `author`, `summary`, `url`) and button states (default, loading, sent, error with retry).
- Must preserve the embed modal (Instagram iframe embed, X tweet widget, fallback image) with prev/next navigation, keyboard shortcuts (`Escape`, `ArrowLeft`, `ArrowRight`), Done toggle, and external Open link.
- Must preserve URL hash routing (`#instagram` / `#x`) and filters (All/Open/Done, Everyone/Me/Zyad on IG, Newest/Oldest).
- Zero build step; all UI code lives in `index.html`.

## Evidence on Hand

- `index.html`: live Supabase configuration, data schema, modal embed logic, and `/api/ask` wiring.
- `img/01.jpg` .. `img/107.jpg`: local Instagram thumbnail assets.
- `api/ask.js`, `lib/ask-payload.js`, `test/ask.test.js`: tested webhook signing and forwarding.

## Product Principles

- Let the saved content lead; interface chrome recedes into the background.
- Match layout to medium: visual gallery for Instagram, calm editorial reading list for X.
- Fast, tactile triage: clear completion states, unobtrusive progress, instant filtering.
- Zero decorative noise: no glowing blobs, gradient headings, 3D card tilt, or confetti bursts.
