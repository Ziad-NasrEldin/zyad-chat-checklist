# Design System

## Aesthetic Direction

**Crisp Archival Index** — a quiet, native-feeling triage utility that lets saved content lead and keeps interface chrome restrained. Automatically adapts to system light and dark mode (`prefers-color-scheme`) with an optional manual override (`Auto / Light / Dark`).

## Palette & Surfaces

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#f7f7f5` | `#111110` | Page canvas |
| `--surface` | `#ffffff` | `#191917` | Cards, feed sheet, controls, modal |
| `--surface-subtle` | `#efefec` | `#232320` | Segmented tracks, hover fills, skeletons |
| `--border` | `rgba(20,20,19,0.09)` | `rgba(243,243,240,0.09)` | Default hairline boundaries |
| `--ink` | `#141413` | `#f3f3f0` | Primary copy & headings |
| `--ink-secondary` | `#4e4e4a` | `#adada6` | Notes, control labels, metadata |
| `--ink-muted` | `#70706a` | `#96968f` | Timestamps, counts, placeholders (≥4.5:1) |
| `--accent` | `#1f5eff` | `#5b8def` | Focus rings, active selection |
| `--ok` | `#15803d` | `#34d399` | Completed checkboxes, progress bar, sent status |
| `--err` | `#c81e1e` | `#f87171` | Failed send/save states |

Sender badges use quiet tinted surfaces (`--me-bg`/`--me-ink` cobalt tint; `--zy-bg`/`--zy-ink` warm ochre tint).

## Typography

- Single native system grotesque stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif`) for instant render and crisp mixed LTR/RTL (`dir="auto"`) rendering.
- Fixed `px`/`rem` scale: `22px` page title (`-0.02em`), `15px` X reading prose (`1.62` line-height, `68ch` max measure), `14.5px` card titles, `13px` controls and metadata, `tabular-nums` on all counters and dates.

## Layout & Medium Fit

- **Top bar:** Single sticky 56px bar with collection switcher (Instagram / X Bookmarks + live open counts), compact progress indicator (`transform: scaleX()`), and theme switcher.
- **Instagram (`#g`):** Responsive 4:5 visual gallery (`repeat(auto-fill, minmax(236px, 1fr))`), 12px card radius, 1px border, clean footer with Done checkbox, `Ask Saved Items`, and external link icon button.
- **X Bookmarks (`#gx`):** Centered 800px editorial reading feed in a hairline-divided list sheet; full summary text without inner scrollbars, left-aligned Done checkbox, author avatar/handle/date header, and inline `Preview`, `Ask Saved Items`, and `Open on X` actions.
- **Embed Modal (`#md`):** Centered dialog with Instagram/X embed (matching active light/dark theme), prev/next navigation, Done sync, and keyboard shortcuts (`Esc`, `←`, `→`).

## Iconography & Motion

- Uniform `1.75px` stroke inline SVG icons (`24×24` viewBox) plus brand marks for Instagram and X; zero emojis.
- Transitions capped at `140–200ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) for state feedback only; `transform`/`opacity` animations only; full `prefers-reduced-motion` support.
