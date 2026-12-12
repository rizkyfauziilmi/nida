---
version: "alpha"
name: "Nida Calm"
description: "Quiet, warm-neutral desktop interface for a prayer reminder. Calm surfaces, olive-tinted neutrals, restrained motion, shadcn/ui primitives only. Built for daily glanceability, not for marketing pages."
colors:
  background: "#ffffff"
  foreground: "#0c0c09"
  primary: "#1d1d16"
  secondary: "#f4f4f0"
  muted: "#f4f4f0"
  muted-foreground: "#7c7c67"
  border: "#e8e8e3"
  ring: "#abab9c"
  destructive: "#e7000b"
  dark-background: "#0c0c09"
  dark-card: "#1d1d16"

typography:
  h1:
    fontFamily: Geist Variable, sans-serif
    fontSize: 1.875rem
    fontWeight: 600
  h2:
    fontFamily: Geist Variable, sans-serif
    fontSize: 1rem
    fontWeight: 500
  body-md:
    fontFamily: Geist Variable, sans-serif
    fontSize: 0.875rem
    fontWeight: 400
  label-caps:
    fontFamily: Geist Variable, sans-serif
    fontSize: 0.75rem
    fontWeight: 500
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    cornerRadius: 1rem
    padding: 0 0.75rem
    height: 2rem
  card:
    backgroundColor: "{colors.background}"
    cornerRadius: 1.125rem
    ring: 1px solid rgb(12 12 9 / 5%)
  input:
    backgroundColor: transparent
    border: 1px solid "{colors.border}"
    cornerRadius: 0.5rem
---

## Overview

Nida is a calm, offline-first prayer reminder that lives on the desktop. The
interface answers one question fast: which prayer is next, and how long until
it. Everything else is secondary and stays visually quiet.

The visual language is warm-neutral, not religious decoration. No mosque
silhouettes, no gold ornament, no gradient glow. Olive-tinted neutrals,
generous spacing, one strong typographic moment per screen, and shadcn/ui
primitives doing the structural work.

- Density: 4/10 — Airy, glanceable
- Variance: 2/10 — Deliberately plain
- Motion: 3/10 — Functional only

- **Style:** Calm, Neutral, Utilitarian, Accessible
- **Keywords:** quiet surfaces, olive neutrals, tabular numerals, sticky header, single accent
- **Era:** 2020s Modern
- **Light/Dark:** ✓ Full / ✓ Full

## shadcn/ui is mandatory

This project uses shadcn/ui with the **Base UI** variant
(`components.json`, style `base-rhea`, base color `olive`). These rules are not
optional.

1. Every control, surface, and status message composes a primitive from
   `src/components/ui`. Do not hand-roll markup that a primitive already
   provides.
2. Use the right primitive for the intent:

   | Intent                 | Primitive                                    |
   | ---------------------- | -------------------------------------------- |
   | Action                 | `Button`                                     |
   | Status message         | `Alert`                                      |
   | Grouped content        | `Card`, `CardHeader`, `CardContent`          |
   | Labelled form row      | `Field`, `FieldLabel`, `FieldDescription`    |
   | Text / numeric input   | `Input`, `InputGroup`, `Textarea`            |
   | Searchable list        | `Combobox`                                   |
   | Fixed option list      | `Select`                                     |
   | Boolean setting        | `Switch`                                     |
   | Section split          | `Tabs`, `Separator`                          |
   | Tag or state chip      | `Badge`                                      |
   | Loading placeholder    | `Skeleton`, `Spinner`                        |
   | Empty collection       | `Empty`, `EmptyHeader`, `EmptyTitle`         |
   | Destructive confirm    | `AlertDialog`                                |
   | Transient feedback     | `toast`                                      |
   | Disclosure             | `Collapsible`                                |
   | Long scroll region     | `ScrollArea`                                 |

3. Add a missing primitive with the CLI, then review the diff before committing:

   ```sh
   pnpm dlx shadcn@latest add <component>
   ```

4. Treat `src/components/ui` as vendored code. Local edits stay minimal,
   commented, and explained in the pull request.
5. Extend a primitive through `className` and existing variants. Never fork a
   primitive into a bespoke copy, and never add a parallel design system.
6. Icons come from `lucide-react`. No icon packs, emoji, or inline SVG icons
   when Lucide has the glyph. Decorative icons get `aria-hidden="true"`.

## Colors

Source of truth is the CSS variable set in `src/index.css`. Front matter hex
values are approximations; always use the token class, never a hex literal.

- **Background** (`--background`) — App surface, white in light mode, near-black in dark.
- **Foreground** (`--foreground`) — Primary text, warm off-black.
- **Primary** (`--primary`) — The only strong fill. Reserved for the main action and the next-prayer emphasis.
- **Secondary / Muted** (`--secondary`, `--muted`) — Nav active state, subtle fills, secondary buttons.
- **Muted foreground** (`--muted-foreground`) — Supporting text, timestamps, metadata.
- **Border** (`--border`) — Dividers and input strokes. Low contrast by design.
- **Ring** (`--ring`) — Focus ring only.
- **Destructive** (`--destructive`) — Errors and destructive actions only.

Rules:

- No accent color beyond the neutral palette. Emphasis comes from weight, size, and space.
- Next-prayer emphasis uses `bg-primary/[0.03]` with `border-primary/20`, not a new hue.
- Dark mode ships with the app. Every screen must be checked in both themes.
- Never use pure black text on pure white. Use `foreground` on `background`.

## Typography

- **Font:** Geist Variable, loaded via `@fontsource-variable/geist`. No second family.
- **Hero (next prayer name):** `text-3xl font-semibold tracking-tight`.
- **Clock / countdown value:** `text-2xl font-medium tabular-nums`.
- **Section title:** `text-base font-medium` via `CardTitle`.
- **Body:** `text-sm`, muted when secondary.
- **Label / overline:** `text-xs font-medium tracking-wide uppercase text-muted-foreground`.
- **Metadata:** `text-xs text-muted-foreground`.

Rules:

- All times and countdowns use `tabular-nums` so digits do not jitter.
- Numbers, dates, and clock format follow the active locale (`en` / `id`).
- Maximum line length for prose: 72ch.
- No display fonts, no letter-spacing on body text, no all-caps sentences.

## Layout

- **Shell:** sticky top header, `max-w-5xl` centered, `px-6`, `py-8` main.
- **Desktop app canvas:** `min-h-svh`. Never `h-screen`; webviews resize.
- **Stack rhythm:** `flex flex-col gap-5` for page sections, `gap-3` inside
  cards, `gap-2` for label/value pairs.
- **Today grid:** main column plus a `20rem` side rail at `lg`
  (`lg:grid-cols-[minmax(0,1fr)_20rem]`). Main holds the next-prayer hero and
  the schedule card; the rail holds qibla, reminder status, and calculation
  summary. Calculation notes span the full width below the grid.
- **Other pages:** single column. Settings keeps its own section rail.
- **Mobile / narrow window:** everything collapses to one column. No horizontal
  overflow at 360px width.
- **z-index contract:** base `0` / sticky header `10` / overlay `200` /
  dialog `300` / toast `500`.

## Elevation and Depth

Depth is a hairline border plus a very soft shadow. No glassmorphism, no glow.

- Cards: `shadow-sm ring-1 ring-foreground/5`, `dark:ring-foreground/10`.
- Sticky header: `border-b border-border/60 bg-background/85 backdrop-blur`.
- Focus: `focus-visible:ring-3 focus-visible:ring-ring/30`, never remove outline.
- Hover: background or border shift only. No scale, no lift, no bounce.
- Entry animations are unnecessary. Use `tw-animate-css` only for overlays and
  toasts that already ship it.
- Animate `transform` and `opacity` only; respect `prefers-reduced-motion`.

## Shapes

Base radius token is `--radius: 0.625rem`, scaled in `src/index.css`.

- `rounded-lg` — nav items, small controls.
- `rounded-xl` — hero section, panels.
- `rounded-2xl` — buttons (primitive default).
- `rounded-[min(var(--radius-4xl),24px)]` — cards (primitive default).

Do not invent radii. Use the token scale.

## Components

- **Buttons:** use the primitive variants `default`, `outline`, `secondary`,
  `ghost`, `destructive`, `link`. Sizes `xs`, `sm`, `default`, `lg`, `icon`.
  One `default` button per view; everything else is `outline` or `ghost`.
- **Cards:** `Card` + `CardHeader` + `CardTitle` + `CardContent`. Never rebuild
  a card out of divs.
- **Inputs:** label above the control via `Field`. Focus ring from the token.
  Error text below, `text-destructive`, tied with `aria-describedby`.
- **Selects and comboboxes:** `Select` for short fixed lists, `Combobox` for
  searchable lists such as cities and timezones.
- **Settings rows:** `Item` or `Field` with the control on the trailing edge.
- **Status:** `Alert` for inline errors and warnings; toast for transient
  failures. An error that blocks the page gets an `Alert` with a retry
  `Button`, not a toast.
- **Empty states:** `Empty` with title, description, and at most one action.
- **Loading:** `Skeleton` matching final dimensions. `Spinner` only inside a
  button that is submitting.
- **Confirmations:** `AlertDialog` for destructive or irreversible actions.

## Do's and Don'ts

- Do compose from `src/components/ui`.
- Do keep one primary action per screen.
- Do use `tabular-nums` for all times.
- Do keep every string in both `en` and `id` catalogues.
- Do verify light and dark mode, and 360px width.
- Do keep keyboard reachability and visible focus.

- Don't hand-roll a button, input, dialog, or dropdown.
- Don't add a color, font, radius, or shadow outside the tokens.
- Don't use emojis or decorative iconography in the UI.
- Don't use `h-screen`, `overflow-x-auto` on the page, or fixed pixel widths.
- Don't animate layout properties or add ambient motion.
- Don't add a dependency for something shadcn/ui or Lucide already covers.
- Don't put implementation detail, technical IDs, or English-only fallback
  strings in the interface.

## Accessibility

- Every icon-only button needs `aria-label` from the message catalogue.
- Every form control has a visible label.
- Focus is always visible; never `outline-none` without a replacement ring.
- Status changes that matter (adhan playing, save failed) are announced via
  `Alert` or toast, not color alone.
- Minimum contrast 4.5:1 for body text and 3:1 for large text.
- Respect `prefers-reduced-motion` for any non-trivial transition.

## Use Case

Daily prayer schedule and countdown, qibla direction, reminder and adhan
settings, city and timezone selection, local logs, and credits. Desktop only:
Windows, macOS, and Linux.
