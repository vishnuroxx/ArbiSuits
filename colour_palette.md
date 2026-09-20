# Design System — "Amber Ledger"

**Amber Ledger** is ArbiSuits' design direction: a warm, editorial finance aesthetic — cream paper backgrounds, an amber/gold accent standing in for ink stamps and ledger highlights, a serif display face (Fraunces) for numbers and headings paired with a clean grotesque (Inter) for body text. It reads as a considered financial ledger rather than a generic SaaS dashboard: warm neutrals instead of cold grays, one confident accent instead of a rainbow of brand colors, and generous card-based structure.

Design tokens are defined in [`frontend/src/App.css`](./frontend/src/App.css) as CSS custom properties, with light and dark variants selected via `[data-theme]` (see [`frontend/src/theme.ts`](./frontend/src/theme.ts)).

## Typography

| Token | Stack | Use |
|---|---|---|
| `--font-display` | `'Fraunces', Georgia, 'Times New Roman', serif` | Headings, big numeric values (verdict figures, metric tiles, tickers), anything that should feel like a stamped ledger entry |
| `--font-body` | `'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` | Body copy, labels, inputs, buttons |

Conventions:
- Base body size 15px, line-height 1.6.
- Uppercase labels (card labels, table headers, category pills) use `letter-spacing: 0.5–1.5px` and `--text-faint`/`--text-muted`.
- Numeric/data columns (prices, quantities, percentages) use `font-variant-numeric: tabular-nums` so figures align.
- Headings and hero numbers use tight `letter-spacing` (roughly -0.3px to -1.5px) at larger sizes for an editorial, confident feel.

## Light mode

| Token | Value | Use |
|---|---|---|
| `--bg` | `#f7f4ec` | page background (warm cream) |
| `--surface` | `#ffffff` | cards, panels |
| `--surface-2` | `#f1ede2` | secondary surface |
| `--border` | `#e5e0d3` | hairlines |
| `--border-strong` | `#cfc7b4` | emphasized borders |
| `--text` | `#17150f` | primary text (ink) |
| `--text-muted` | `#6b6457` | secondary text |
| `--text-faint` | `#a09a8b` | tertiary / disabled text |
| `--accent` | `#c77e1f` | amber/gold — CTAs, links, highlights |
| `--accent-contrast` | `#ffffff` | text on accent |
| `--accent-soft` | `rgba(199, 126, 31, 0.12)` | accent background tint |
| `--positive` | `#1f8a4c` | green — undervalued / pass |
| `--positive-soft` | `rgba(31, 138, 76, 0.12)` | positive background tint |
| `--negative` | `#c0392b` | red — overvalued / fail |
| `--negative-soft` | `rgba(192, 57, 43, 0.12)` | negative background tint |
| `--shadow` | `0 16px 40px rgba(23, 21, 15, 0.12)` | drop shadow |
| `--series-1` | `#c77e1f` | chart series 1 |
| `--series-2` | `#6b6457` | chart series 2 |
| `--series-3` | `#1f8a4c` | chart series 3 |
| `--series-4` | `#3d6fc7` | chart series 4 |
| `--series-5` | `#8a4c9e` | chart series 5 |
| `--series-portfolio` | `#2e9bd6` | the user's portfolio line on the Analysis chart (sky blue; deeper than CSS `skyblue` so it keeps 3:1 contrast on the white card) |

## Dark mode

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0b0b0b` | page background |
| `--surface` | `#121212` | cards, panels |
| `--surface-2` | `#181818` | secondary surface |
| `--border` | `#232323` | hairlines |
| `--border-strong` | `#353535` | emphasized borders |
| `--text` | `#f5f2ea` | primary text |
| `--text-muted` | `#a9a396` | secondary text |
| `--text-faint` | `#6e6a61` | tertiary / disabled text |
| `--accent` | `#e8a33d` | amber/gold (brighter) — CTAs, links, highlights |
| `--accent-contrast` | `#17150f` | text on accent |
| `--accent-soft` | `rgba(232, 163, 61, 0.14)` | accent background tint |
| `--positive` | `#3dd68c` | green — undervalued / pass |
| `--positive-soft` | `rgba(61, 214, 140, 0.12)` | positive background tint |
| `--negative` | `#ff6b6b` | red — overvalued / fail |
| `--negative-soft` | `rgba(255, 107, 107, 0.12)` | negative background tint |
| `--shadow` | `0 16px 40px rgba(0, 0, 0, 0.4)` | drop shadow |
| `--series-1` | `#e8a33d` | chart series 1 |
| `--series-2` | `#a9a396` | chart series 2 |
| `--series-3` | `#3dd68c` | chart series 3 |
| `--series-4` | `#6f9bf0` | chart series 4 |
| `--series-5` | `#c084e0` | chart series 5 |
| `--series-portfolio` | `#87ceeb` | the user's portfolio line on the Analysis chart (CSS `skyblue`) |

## Shape & elevation tokens

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | `8px` | buttons, inputs, small controls |
| `--radius-md` | `12px` | panels, dropdowns, standard cards |
| `--radius-lg` | `16px` | hero/primary cards (e.g. the Analysis card, verdict card) |
| `--nav-h` | `64px` | fixed nav bar height |
| `--shadow` | see above | reserved for elevated/floating surfaces (cards on hover, modals, toasts, settings drawer) — not applied to every card by default |

## Component patterns

These patterns are established in [`frontend/src/App.css`](./frontend/src/App.css) and repeated by the interactive portfolio mockup ([Portfolio Overview](https://claude.ai/artifact/X3dMQvtS1t8pk9dPR8nJza)); reuse them rather than inventing new spacing/radius combinations.

**Cards / panels** — `background: var(--surface)`, `border: 1px solid var(--border)`, `border-radius: var(--radius-md)` (or `--radius-lg` for primary/hero cards), `padding: 24–32px`. Hover-interactive cards (e.g. screener cards, how-it-works steps) add `border-color: var(--border-strong)` and a subtle `translateY(-2px to -3px)` + `box-shadow: var(--shadow)` on hover, transition `0.15s ease`.

**Buttons** — `border-radius: var(--radius-sm)`, `padding: 10–11px 18px`, `font-weight: 600`, `font-size: 14px`.
- Primary: `background: var(--accent)`, `color: var(--accent-contrast)`; hover reduces opacity (~0.88) or brightens (~1.08).
- Secondary/ghost: `background: transparent`, `border: 1px solid var(--border-strong)` (secondary) or borderless (ghost); hover fills `var(--surface-2)`.
- Disabled: `opacity: 0.45–0.55`, `cursor: not-allowed`.

**Inputs** — `background: var(--surface-2)` (inline) or `var(--surface)` (in a dark form well), `border: 1px solid var(--border)`, `border-radius: var(--radius-sm)`, `padding: ~11px 14px`. Focus state: `border-color: var(--accent)` with a 2px accent outline (`outline-offset: 1px`), never a default browser outline.

**Dropdowns / pickers** (e.g. category selector) — trigger styled like an input; the open menu is `background: var(--surface)`, `border: 1px solid var(--border-strong)`, `border-radius: var(--radius-sm)`, `box-shadow: var(--shadow)`, `padding: 6px`. Options highlight with `background: var(--accent-soft)` on hover/selected, plus a colored dot (`.cat-dot`, 8–9px circle) showing the item's assigned category color.

**Category color cycling** — when a UI shows multiple user-defined categories (portfolio weightage, holdings groups), assign colors from a fixed palette array cycled by creation order rather than reusing one or two hues: `[--series-1, --series-3, --series-4, --series-2, --series-5]`. All five tokens resolve to distinct hex values (never reuse `--accent`/`--negative`/etc. here — they alias existing series colors or carry unrelated semantic meaning). This guarantees every category (including ones the user creates on the fly) gets a visually distinct swatch, applied consistently across donut/pie segments, slider accents, category pills, and dropdown option dots.

**Badges / pills** — `border-radius: 999px` (fully rounded), `padding: 6–8px 14–16px`, `font-size: 12–13px`, `font-weight: 700`. Semantic variants use the soft background + solid text pairing: `background: var(--positive-soft); color: var(--positive)` (pass/undervalued) and the `--negative` equivalent (fail/overvalued) — never color alone without the paired background tint.

**Metric tiles** — uppercase label (11px, 700 weight, `--text-faint`), large value in `--font-display` with `tabular-nums`, optional hint text below in `--text-muted`. Grouped in a responsive grid (`repeat(auto-fill, minmax(140px, 1fr))` or a fixed column count that collapses to 1 column under 720px).

**Segmented / range toggles** (e.g. time-range presets, financials tabs/units) — pill-shaped container `background: var(--surface-2)`, `border: 1px solid var(--border)`, `border-radius: 999px`, `padding: 3px`; individual buttons are borderless, `border-radius: 999px`, `padding: 5–7px 12–14px`, `font-size: 12–13px`, `font-weight: 600`, `color: var(--text-muted)`; the active button fills `background: var(--accent)` with `color: var(--accent-contrast)`.

**Sliders** — native `<input type="range">` restyled: 4px track, `background: var(--border-strong)`, `border-radius: 999px`; thumb is an 18px circle, `background: var(--accent)`, `border: 3px solid var(--surface)`, ring via `box-shadow: 0 0 0 1px var(--accent)`.

**Scrollable inner lists** — when a card's content can grow unbounded (holdings list, news carousel), cap the *inner* list with `overflow-y/x: auto` and let the outer card keep a stable height, rather than letting the card grow indefinitely. Thin custom scrollbar tokens are already defined globally (`::-webkit-scrollbar-thumb: var(--border-strong)`).

**Charts** — SVG line/area charts use `--series-1/2/3` for up to three series (the Analysis chart is the exception: your portfolio is `--series-portfolio` and the S&P 500 is `--series-2`), `--border` for gridlines, `--text-faint` for axis labels, and a dashed marker line (`stroke-dasharray: 3 4`, color `--text-faint`) for annotating a specific point in time (e.g. a "portfolio created" date) — positioned at its actual data x-coordinate, not merely at the chart's edge. Donut/pie charts reuse the category color cycling above per segment, with an inset circular tag showing the aggregate total (`--font-display`, bold, centered).

**Overlays (modals, drawers, panel overlays)** — full-viewport scrim `background: rgba(0,0,0,0.5)` with `backdrop-filter: blur(4px)`; the panel itself uses `--surface`, `--radius-md` or `--radius-lg`, `--shadow`, and slides/animates in over ~0.25–0.28s with an ease-out curve (`cubic-bezier(0.16, 1, 0.3, 1)`).

**Motion** — transitions are short and functional: `0.15s ease` for hover/press states, `0.25–0.28s` for panel/overlay entrances. All animation respects `prefers-reduced-motion: reduce` (durations collapsed to near-zero globally).
