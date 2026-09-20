---
name: frontend-design
description: "Use when building, changing, or reviewing any UI in frontend/: components, CSS, layout, charts, forms, empty/loading/error states. Produces distinctive, accessible, data-dense interfaces that extend the existing ArbiSuits design tokens instead of generic AI-default styling."
---

# Frontend design

A distillation of three design skills, tuned for this project:
[impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0; surface modes, bounded verification),
[taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT; tunable dials, anti-slop rules), and
[ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (priority-ordered UX rules).
This is a summary, not a copy: it does not include their datasets (ui-ux-pro-max's 67 styles and 161
palettes) or commands. To get those, install the originals: `npx impeccable install` and
`npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max`.
Code you write here also follows [coding-standard](../coding-standard/SKILL.md) (TypeScript section).

## 1. Start from what exists

The design system is **Amber Ledger**, documented in `colour_palette.md` at the repo root and
implemented as CSS custom properties at the top of `frontend/src/App.css`: a warm, editorial finance
look with cream paper backgrounds and one amber accent. Read both before designing.

- **Themes:** light on `:root`, dark on `[data-theme='dark']`. Every change must work in both.
- **Colors:** `--bg`, `--surface`, `--surface-2`, `--border`, `--border-strong`, `--text`,
  `--text-muted`, `--text-faint`, `--accent`, `--accent-contrast`, `--accent-soft`, `--positive`,
  `--negative`, `--shadow`, and chart series `--series-1..3`.
- **Type and shape:** `--font-display` (Fraunces) for headings and big numbers, `--font-body`
  (Inter) for everything else; `--radius-sm|md|lg`; `--nav-h`.
- **Extend this system; don't replace it.** No hard-coded hex values in components: use a token, or
  add a new one to both theme blocks with a reason.
- Adding a UI or chart library, or a new font, is a critical decision: ask the owner first (see
  "Ask before deciding" in [coding-standard](../coding-standard/SKILL.md)). Hand-rolled SVG plus HTML
  labels is the established way to draw charts here.

## 2. Pick the surface mode, then set the dials

| Surface | Mode | Optimize for |
|---|---|---|
| Dashboard, stock cards, screener, financials, settings | **Operate** | scanability, task completion |
| Landing page (`LandingBody.tsx`), login/sign-up | **Persuade** | clarity, one clear action |
| News list and article-like text | **Read** | comprehension, line length |

Set and state three dials (1-10) before you design, as `variance / motion / density`:

- Operate: about 3 / 3 / 7. Consistent grid, restrained motion, information-dense.
- Persuade: about 5 / 4 / 3. More expressive layout, generous space.
- Read: about 2 / 2 / 4.

Higher variance = more asymmetric layout. Higher motion = more than hover and focus states.
Higher density = more information per viewport.

## 3. Rules in priority order

Resolve conflicts in favor of the lower number.

1. **Accessibility.** Text contrast at least 4.5:1 (3:1 for large text); visible focus ring; every
   interactive element reachable and operable by keyboard; use real `<button>`/`<a>`/`<label>`;
   `alt` text or `aria-label` where there's no text. Meaning is never carried by color alone: pair
   gain/loss color with a sign or arrow.
2. **Interaction.** Targets at least 44x44px on touch. Every action has feedback (hover, active,
   loading, disabled). Disable and show progress on submit; never allow double-submit.
3. **Performance.** No layout shift (reserve space for images, charts, async content). Avoid
   animating layout properties; animate `transform` and `opacity`.
4. **States.** Every async view has designed **loading, empty, and error** states, not just the
   happy path. Errors say what happened and what to do (the app has a `Toast` component).
5. **Layout and responsive.** Works at 390px and 1440px wide with no horizontal page scroll; wide
   tables scroll inside their own container.
6. **Typography and color.** Use the type scale consistently (few sizes, clear hierarchy). Body text
   at least 14px. Keep the palette to tokens; one accent.
7. **Motion.** Short (150-250ms), purposeful, and honors `prefers-reduced-motion`.
8. **Forms.** Visible labels (not placeholder-only), inline error next to the field, helpful
   validation text. The password meter in `passwordStrength.ts` is the pattern to follow.

## 4. Finance-data specifics

- Numbers: `font-variant-numeric: tabular-nums`; right-align numeric columns; a consistent number of
  decimals per metric; units and currency always visible; negative values styled the same way
  everywhere.
- Charts: title, labeled axes with units, legend when there is more than one series, tooltip on hover
  and focus, series colors from `--series-1..3`, and a text or table alternative for the data.
  Don't rely on hue alone to tell series apart.
- Never invent numbers, tickers, testimonials, or logos as placeholder content in shipped UI. Use the
  shapes in `mock_data.tsx` for tests and demos, and label them as sample data.

## 5. Anti-slop: reject these defaults

Purple-to-blue gradients; glassmorphism or glow on everything; a grid of identical rounded cards
with an icon and a heading; emoji used as icons; a centered hero with two buttons as the default
layout; decorative animation that carries no information; flat type with no hierarchy between
display and body; drop shadows stacked on borders; lorem ipsum. If you notice a choice was made because
it is the usual thing, choose again on purpose.

## 6. Build, then verify once

Implement, then check with the [browser-verify](../browser-verify/SKILL.md) skill. Verification is
bounded: inspect once at desktop and mobile widths together, fix everything found in a single batch,
confirm with at most one more pass, then stop. Check **both themes** (set
`data-theme="dark"` on `<html>`) and, after clicking, wait for the 0.15s button transition to settle
before judging a screenshot. Also run `npm run lint`, `npm run build`, and `npm test` in `frontend/`.
Add or update a Testing Library test for new behavior.
