# Color palette — AI instructions

Paste the **Prompt** section into any AI coding assistant, or point it at this file. It is written for this repo (React + TypeScript + Tailwind CSS v4) but the rules carry over to any Tailwind project.

---

## Prompt

> You are styling the Journi app. Use only the palette below, through the Tailwind tokens in `frontend/src/index.css`. Never hard-code a hex value in a component.
>
> | Role | Swedish name | Hex | Token | Tailwind classes |
> | --- | --- | --- | --- | --- |
> | Page background | Bakgrund | `#F8EFDE` | `--color-canvas` | `bg-canvas` |
> | Card / panel surface | Kort | `#FFFBF2` | `--color-card` | `bg-card` |
> | Brand accent, primary actions | Primär | `#E27D3A` | `--color-primary` | `bg-primary`, `text-primary`, `border-primary` |
> | Hover / pressed accent, accent text | Primär (mörk) | `#C9692D` | `--color-primary-strong` | `bg-primary-strong`, `text-primary-strong` |
> | Brand ink, headings, solid buttons | Sekundär | `#1F4E5F` | `--color-secondary` | `bg-secondary`, `text-secondary`, `border-secondary` |
> | Soft highlight, badges, map accents | Himmel | `#8FB8C4` | `--color-sky` | `bg-sky/20`, `text-secondary`, `border-sky` |
> | Body text | — | `#1F4E5F` | `--color-ink` | `text-ink` |
> | Secondary / muted text | — | `#54727B` | `--color-muted` | `text-muted`, `text-muted/70` |
> | Borders, dividers | — | `#D6E1D9` | `--color-line` | `border-line/15`, `divide-line/15` |
> | Danger (only for destructive actions) | — | Tailwind red | — | `bg-red-600`, `text-red-700` |
>
> ### Rules
> 1. **Use tokens, not hex.** `bg-canvas`, `bg-card`, `bg-primary`, `text-ink`, `text-muted`, `border-line` — the dark theme depends on it.
> 2. **Backgrounds:** `bg-canvas` for pages, `bg-card` for cards, panels, inputs, modals and the sidebar. Never `bg-white` or `bg-gray-*`.
> 3. **Text:** `text-ink` for headings and body copy, `text-muted` (or `text-muted/70`) for hints, labels and metadata. Never `text-gray-*`, `text-slate-*` or `#1d4237`-style hexes.
> 4. **Orange is an accent, not a text colour.** Use `bg-primary` for the one primary action per view, active nav pills and icons; `text-primary` only for the wordmark, small labels and icons. For orange text on light surfaces use `text-primary-strong`, and only at `sm`+/semibold or larger — plain orange (`#E27D3A`, ≈2.5:1 on the background) fails WCAG AA for body text.
> 5. **Filled buttons:** `bg-primary text-white hover:bg-primary-strong` for primary, `bg-secondary text-white` for an alternative solid button. Outline buttons: `border border-primary text-primary hover:bg-primary/10`.
> 6. **Teal is the anchor.** Headings, hero gradients and image overlays use `secondary` (`from-secondary/95 via-secondary/70`). Hover washes are `bg-ink/10`, not gray.
> 7. **Sky is a tint, never a surface for white text.** Use `bg-sky/20`, `bg-sky/30`, `border-sky/40`, with `text-secondary`/`text-ink` on top, for badges and highlights.
> 8. **Borders:** `border-line/15` (cards), `border-line/25` (inputs, stronger dividers), `border-primary` for focus/selected states. Never gray borders.
> 9. **Destructive actions keep red** (`bg-red-600`, `text-red-700`) — never orange or teal; danger must stay visually distinct.
> 10. **Shadows and overlays** use the palette with low alpha, e.g. `shadow-secondary/10`, `bg-secondary/60` for modal backdrops, `bg-card/90 backdrop-blur` for floating panels.
> 11. **Keep the dark mode working.** Do not add colours that only exist in one theme; everything goes through the tokens below, and any new semantic colour gets both a light and a `.dark` value.
> 12. **Do not recolour the home page** (`src/pages/HomePage.tsx`) or its login/register modal (`src/shared/AuthModal.tsx`, the `isModal` branches of `LoginForm`/`AddUserForm`); that surface is intentionally locked to its original look.

### Token setup (Tailwind v4, `frontend/src/index.css`)

```css
@theme {
    /* Journi palette */
    --color-canvas: #f8efde;   /* Bakgrund */
    --color-card: #fffbf2;     /* Kort */
    --color-primary: #e27d3a;  /* Primär */
    --color-primary-strong: #c9692d;
    --color-secondary: #1f4e5f; /* Sekundär */
    --color-sky: #8fb8c4;      /* Himmel */

    /* Semantic colors */
    --color-ink: #1f4e5f;
    --color-muted: #54727b;
    --color-line: #d6e1d9;
}

.dark {
    color-scheme: dark;
    --color-canvas: #0f1a1d;
    --color-card: #17262a;
    --color-ink: #e9f1f2;
    --color-muted: #9fb6bc;
    --color-line: #2b4046;
    --color-primary: #e8894a;
    --color-primary-strong: #d9762f;
    --color-secondary: #2c6478;
}
```

### Recipes

```tsx
// Page shell
<div className="min-h-dvh bg-canvas text-ink">

// Card
<section className="rounded-2xl border border-line/15 bg-card p-6 shadow-sm">

// Primary action
<button className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-strong">
  Spara resa
</button>

// Secondary action
<button className="rounded-lg border border-primary px-4 py-2 font-medium text-primary hover:bg-primary/10">
  Avbryt
</button>

// Input
<input className="w-full rounded-lg border border-line/25 bg-card px-3 py-2 text-ink placeholder:text-muted focus:border-primary focus:outline-none" />

// Badge
<span className="rounded-full bg-sky/20 px-3 py-1 text-sm font-medium text-secondary">Pågående</span>

// Hero / image overlay
<div className="bg-linear-to-b from-secondary/95 via-secondary/70 to-sky/40 text-card">

// Modal
<div className="fixed inset-0 bg-secondary/60">
  <div className="rounded-2xl bg-card p-6 text-ink shadow-xl">
```

### Colour mapping (when replacing an old theme)

| Old value | Replace with |
| --- | --- |
| `#1d4237`, `#134c38`, `#103c2b`, `#173c31` | `text-ink` / `bg-secondary` |
| `#526c62`, `#606561` | `text-muted` |
| `#235e4f` | `bg-primary` |
| `#365f53` | `bg-primary-strong` |
| `#e8f0dd`, `#edf3e5`, `#e5eed9` | `bg-primary/10` |
| `#e7efea`, `#e5ede6` | `bg-ink/10` |
| `#d6e1d9`, `#d6ddd5`, `#dfe5dc`, `#e1e5de` | `border-line/15` |
| `#f4f7f3`, `#f7f9f4` | `bg-canvas` |
| `#f8faf7` | `bg-card` |
| `#9fb0aa` | `text-muted/60` |
| `bg-white` | `bg-card` |
| `text-gray-*`, `text-slate-*` | `text-ink` / `text-muted` |
| `bg-gray-*`, `bg-slate-*` | `bg-canvas` / `bg-card` / `bg-ink/10` |

### Checklist before you finish

- [ ] No new hex values or Tailwind gray/slate colours in the diff.
- [ ] Every surface is `canvas` or `card`; every border uses `line` or `primary`.
- [ ] Orange is used for accents/actions, not for long body text.
- [ ] White text only on `primary`, `secondary`, images and video.
- [ ] Destructive buttons are still red.
- [ ] Build passes (`npx vite build`) and the result looks right in both light and dark mode.
