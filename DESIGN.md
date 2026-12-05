# Design system

Goonerboxd uses the Hallmark Darkroom (`amber`) theme tokens declared in [app/tokens.css](./app/tokens.css), baseline floor rules in [app/base.css](./app/base.css), and layout styles in [app/globals.css](./app/globals.css).

## Palette

All colors use OKLCH tokens declared at `:root`:

- Print plate ground (`--color-plate`): `oklch(9.5% 0.008 55)`
- Page paper (`--color-paper`): `oklch(12.5% 0.008 55)`
- Raised wells (`--color-paper-2`, `--color-paper-3`): `oklch(16% 0.009 55)`, `oklch(20.5% 0.01 55)`
- Primary and secondary ink (`--color-ink`, `--color-ink-2`): `oklch(92% 0.012 78)`, `oklch(82% 0.012 75)`
- Muted labels (`--color-muted`): `oklch(70% 0.012 68)` (passes WCAG AA 4.5:1 across all three dark grounds)
- Hairline rules (`--color-rule`): `oklch(30% 0.01 55)`
- Safelight accent (`--color-accent`, `--color-accent-ink`): `oklch(73% 0.15 58)` paired with `oklch(12.5% 0.008 55)`

## Typography and surfaces

- Display headings (`h1`, `h2`, `.figure`) use self-hosted `Sofia Sans Extra Condensed` weight 200 in uppercase with `word-spacing: 0.08em` and `line-height: 1.04`.
- Subheads, controls, and plate titles (`h3`, `.btn`, `.plate-card__title`) use `Sofia Sans Extra Condensed` weight 400.
- Body copy, nav links, form labels, and table headers use `Barlow` weight 400 in sentence case with zero letter tracking.
- Border radius stays `0` everywhere. Elevation comes from lightness steps and 1px rules instead of drop shadows.
- Amber safelight fills stay scarce: one primary action per page, active half-star ratings, rating histogram bars, and focus rings.
