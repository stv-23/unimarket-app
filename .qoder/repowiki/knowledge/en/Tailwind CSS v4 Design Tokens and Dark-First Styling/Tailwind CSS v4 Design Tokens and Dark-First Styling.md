---
kind: frontend_style
name: Tailwind CSS v4 Design Tokens and Dark-First Styling
category: frontend_style
scope:
    - '**'
source_files:
    - app/globals.css
    - postcss.config.mjs
    - package.json
    - next.config.ts
    - components/ui/Badge.tsx
    - components/Navbar.tsx
    - components/CookiePolicy.tsx
---

## System / Approach

UniMarket styles its Next.js App Router frontend with **Tailwind CSS v4** (via `@tailwindcss/postcss`), using a **dark-first, CSS custom-property design-token** approach rather than a traditional Tailwind config file. There is no `tailwind.config.*` in the repo — all tokens are declared inline in `app/globals.css` and exposed through Tailwind's `@theme inline` directive.

Key tooling:
- `tailwindcss` ^4 and `@tailwindcss/postcss` ^4 as dev dependencies (`package.json`).
- PostCSS pipeline configured in `postcss.config.mjs` to run `@tailwindcss/postcss`.
- No SCSS/Sass; only plain `.css` files under `app/`.
- Component styling is done via inline Tailwind utility classes in JSX `className` strings (no CSS-in-JS library beyond React).
- A small set of hand-built UI primitives live in `components/ui/` (`Badge.tsx`, `Avatar.tsx`, `ConfirmModal.tsx`, `Icons.tsx`) that compose Tailwind utilities into reusable components.

## Key Files

- `app/globals.css` — single source of truth for design tokens, theme mapping, base typography, and global dark-mode scrollbars.
- `postcss.config.mjs` — PostCSS plugin registration for Tailwind v4.
- `next.config.ts` — security headers and image remotePatterns; also declares `style-src 'self' 'unsafe-inline'` in the CSP, which permits the inline styles used throughout the app.
- `components/ui/Badge.tsx` — example of a token-aware primitive using semantic color names (`bg-blue-500/15 text-blue-300 border-blue-500/30`).
- `components/Navbar.tsx` — representative page-level component showing responsive breakpoints (`hidden md:flex`, `sm:px-6 lg:px-8`), token usage (`bg-card/85 backdrop-blur-lg border-border/80`), and gradient utilities.
- `components/CookiePolicy.tsx` — another representative component using tokens like `text-muted-foreground`, `bg-input/50`, `border-border`.

## Architecture and Conventions

### Design tokens
All colors are defined as CSS variables on `:root` in `app/globals.css`:

| Token | Value |
|---|---|
| `--background` | `#030712` |
| `--foreground` | `#f8fafc` |
| `--card` | `#0f172a` |
| `--card-foreground` | `#f8fafc` |
| `--popover` | `#0f172a` |
| `--primary` | `#3b82f6` |
| `--primary-foreground` | `#ffffff` |
| `--secondary` | `#1e293b` |
| `--muted` | `#1e293b` |
| `--accent` | `#1e293b` |
| `--destructive` | `#ef4444` |
| `--border` | `#1e293b` |
| `--input` | `#111827` |
| `--ring` | `#3b82f6` |

These are then mapped to Tailwind's semantic color namespace via `@theme inline { --color-* }`, so components can use `bg-primary`, `text-muted-foreground`, `border-border`, etc., without hard-coded hex values.

Fonts are also declared as tokens:
- `--font-sans`: `"Inter", "Segoe UI", ui-sans-serif, system-ui, -apple-system, sans-serif`
- `--font-mono`: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`

### Global base styles
- `html { color-scheme: dark; }` forces a dark color scheme across the document.
- `body` sets `background: var(--background)`, `color: var(--foreground)`, `font-family: var(--font-sans)`, and `min-height: 100vh`.
- Custom webkit scrollbars are styled with `::-webkit-scrollbar` selectors (width 8px, track `#030712`, thumb `#1e293b`, hover `#334155`).

### Responsive strategy
Responsive behavior uses Tailwind's built-in breakpoints directly in `className` strings:
- `hidden md:flex` — hide mobile menu, show desktop nav.
- `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` — container spacing at sm/lg.
- `hidden sm:inline` — hide short labels on small screens.
No custom media queries or breakpoint overrides exist in the codebase.

### Component styling conventions
- Components in `components/ui/` accept an optional `className` prop and merge it onto a base class string (see `Badge.tsx`: `` `${VARIANT_CLASSES[variant]} ${className}` ``).
- Variant systems are expressed as `Record<Variant, string>` maps of utility class strings (e.g. `VARIANT_CLASSES` in `Badge.tsx`).
- Semantic tokens (`bg-primary`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-input`) are preferred over raw colors.
- Gradients are applied via Tailwind gradient utilities (`from-blue-500 to-indigo-600`, `from-white to-slate-300 bg-clip-text text-transparent`).
- Transitions use `transition-colors` / `transition-all` with explicit hover states.

### Constraints enforced by configuration
- `next.config.ts` sets a strict Content Security Policy including `style-src 'self' 'unsafe-inline'`, which allows the inline `<style>` blocks and inline `className` utilities used here but restricts external style sources.
- `images.remotePatterns` limits `Next/Image` to `https://res.cloudinary.com`; this constrains where product/profile images can be loaded from.
- The project has no `tailwind.config.*`, so extending Tailwind (plugins, custom utilities, custom breakpoints) would require adding one — none exists today.