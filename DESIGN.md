# AgriFuture 2026 — DESIGN.md

> AI agent design reference for the AgriFuture 2026 Web3 Smart Agriculture Platform.
> All new pages and components must follow this specification exactly.

---

## 1. Visual Theme & Atmosphere

**Mood:** Futuristic yet organic. A dark-mode-first "dreamy tech" aesthetic that merges nature (agriculture) with cutting-edge Web3/AI interfaces. Think deep space meets emerald forest.

**Philosophy:**
- Glassmorphism as the primary surface language — frosted cards floating over gradient backgrounds
- Generous blur and transparency to create depth without heavy shadows
- Data is beautiful: numbers are large, monospaced, and visually prominent
- Soft glow effects suggest life and energy, not cold machinery
- Motion is subtle — hover lifts, number rolls, pulse indicators — never jarring

**Density:** Medium. Breathable layouts with clear hierarchy. Not minimalist, not cluttered.

---

## 2. Color Palette & Roles

### Dark Theme (default / primary)
| Token | Hex | Role |
|-------|-----|------|
| `--color-primary` | `#34d399` | Emerald 400 — CTAs, highlights, active states, success indicators |
| `--color-secondary` | `#38bdf8` | Sky 400 — secondary actions, data accents, links |
| `--color-accent` | `#fbbf24` | Amber 400 — warnings, AI alerts, special badges |
| `--color-base-100` | `#022c22` | Emerald 950 — page background |
| `--color-base-200` | `#064e3b` | Emerald 900 — card backgrounds |
| `--color-base-300` | `#065f46` | Emerald 800 — elevated surfaces |
| `--color-base-content` | `#ecfdf5` | Emerald 50 — body text |
| `--color-success` | `#4ade80` | Positive states, online indicators |
| `--color-warning` | `#fcd34d` | Caution, AI alert badges |
| `--color-error` | `#f87171` | Errors, critical alerts |
| `white/5` | rgba(255,255,255,0.05) | Glass card background (dark) |
| `white/10` | rgba(255,255,255,0.10) | Glass card border |

### Light Theme
| Token | Hex | Role |
|-------|-----|------|
| `--color-primary` | `#10b981` | Emerald 500 — same roles as dark |
| `--color-secondary` | `#0ea5e9` | Sky 500 |
| `--color-base-100` | `#f0fdf4` | Green 50 — page background |
| `--color-base-200` | `#dcfce7` | Green 100 |
| Glass card bg | rgba(255,255,255,0.60) | Frosted white |
| Glass card border | `border-emerald-100/50` | Subtle green border |

### Glow Color Reference (for blur halos)
```css
primary glow:   rgba(52, 211, 153, 0.20)   /* emerald */
secondary glow: rgba(56, 189, 248, 0.15)   /* sky */
accent glow:    rgba(251, 191, 36, 0.12)   /* amber */
```

---

## 3. Typography Rules

**Font Stack:** System UI stack — Tailwind default (`font-sans`). Monospace (`font-mono`) for all numeric data.

| Element | Classes | Usage |
|---------|---------|-------|
| Page Hero | `text-5xl lg:text-6xl font-black tracking-tight` | Main title only |
| Section Title | `text-xl md:text-2xl font-bold` | Card/section headings |
| Subsection | `text-base font-bold` | Sub-card headers |
| Body | `text-sm opacity-70 leading-relaxed font-light` | Descriptions |
| Caption | `text-xs opacity-60 font-medium` | Labels, metadata |
| Big Number | `text-3xl font-black font-mono tracking-tighter` | KPI metrics |
| Huge Number | `text-5xl font-black font-mono tracking-tighter` | Hero metrics |
| Badge text | `text-[11px] font-bold uppercase tracking-wider` | Status badges |
| Micro | `text-[11px] opacity-50` | Supplementary info |

**Gradient Text (brand highlight):**
```css
.dreamy-gradient-text {
  @apply bg-clip-text text-transparent bg-gradient-to-r from-primary via-secondary to-accent font-extrabold;
}
```

---

## 4. Component Stylings

### Glass Card (primary surface)
```jsx
// Standard glass card
<div className="glass-card rounded-[2.5rem] p-8 md:p-10 border border-white/10">

// Compact glass card
<div className="glass-card rounded-[2.25rem] p-7 border border-white/10">

// Stat mini-card
<div className="rounded-3xl p-4 bg-base-100/35 border border-base-content/5">
```
`.glass-card` = `backdrop-blur-md border border-white/10 shadow-xl` + `background: rgba(255,255,255,0.05)`

### Buttons
```jsx
// Primary CTA
<button className="btn btn-primary btn-md shadow-xl shadow-primary/30 hover:shadow-primary/50 transition-all duration-300 border-none bg-gradient-to-r from-primary to-secondary text-white rounded-full px-6">

// Secondary / Outline
<button className="btn btn-outline btn-md backdrop-blur-md hover:bg-base-content/10 rounded-full px-6 border-base-content/20">

// Ghost
<button className="btn btn-ghost btn-md rounded-full px-5 hover:bg-base-content/10">

// Danger
<button className="btn btn-error btn-sm rounded-full">
```

### Status Badge / Pill
```jsx
// Live indicator badge
<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-base-100/60 backdrop-blur-md border border-primary/20 text-[11px] font-bold text-primary uppercase tracking-wider">
  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
  LIVE
</div>

// Pulsing dot (online status)
<span className="relative flex h-3 w-3">
  <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 animate-ping" />
  <span className="relative inline-flex rounded-full h-3 w-3 bg-success" />
</span>
```

### Input Fields
```jsx
<input className="input input-bordered w-full rounded-2xl bg-base-100/50 backdrop-blur-sm border-base-content/20 focus:border-primary/50 focus:outline-none" />

<select className="select select-bordered w-full rounded-2xl bg-base-100/50 backdrop-blur-sm border-base-content/20">
```

### Timeline Item
```jsx
<div className="flex gap-4">
  <div className="flex flex-col items-center">
    <div className="w-3 h-3 rounded-full bg-primary mt-1 ring-4 ring-primary/20" />
    <div className="w-px flex-1 bg-base-content/10 mt-2" />
  </div>
  <div className="pb-6">
    <p className="text-xs opacity-50 font-mono">2026-04-14 09:32</p>
    <p className="text-sm font-semibold mt-1">Action Label</p>
    <p className="text-xs opacity-60 mt-1">Detail text here</p>
  </div>
</div>
```

### KPI Stat Card
```jsx
<div className="rounded-3xl p-4 bg-base-100/35 border border-base-content/5">
  <div className="text-xs opacity-60 mb-2 font-medium">Label</div>
  <div className="text-3xl font-black text-primary font-mono tracking-tighter">1,205</div>
  <div className="text-[11px] opacity-50 mt-2">Sublabel</div>
</div>
```

### Section Header Pattern
```jsx
<div className="flex items-end justify-between gap-6 mb-6">
  <div>
    <h2 className="text-xl md:text-2xl font-bold">Section Title</h2>
    <p className="opacity-60 mt-1 text-sm">Subtitle description</p>
  </div>
  <div>/* optional action */</div>
</div>
```

---

## 5. Layout Principles

### Page Wrapper
```jsx
<div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
  {/* Background glow blobs — always present */}
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
    <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
    <div className="absolute top-[35%] left-[35%] w-[28%] h-[28%] bg-accent/10 rounded-full blur-[110px]" />
  </div>
  {/* Content */}
  <div className="relative z-10 flex flex-col flex-1 px-5 sm:px-6 py-8 lg:py-10">
    <div className="mx-auto w-full max-w-6xl">
      {/* page content */}
    </div>
  </div>
</div>
```

### Spacing Scale
| Token | Value | Use |
|-------|-------|-----|
| Inner card padding | `p-7 md:p-9` | Standard card |
| Compact padding | `p-4` | Mini stat card |
| Section gap | `gap-8` | Between major sections |
| Card gap | `gap-5` | Between cards in a grid |
| Item gap | `gap-4` | Between list items |

### Grid System
```jsx
// 2-column main layout
<div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
  <div className="lg:col-span-8">  {/* Main content */}
  <div className="lg:col-span-4">  {/* Sidebar/stats */}

// 3-column cards
<div className="grid grid-cols-1 md:grid-cols-3 gap-5">

// 2-column cards
<div className="grid grid-cols-1 md:grid-cols-2 gap-5">

// 4-column stats
<div className="grid grid-cols-2 gap-4">  {/* 2x2 on mobile, expand on lg */}
```

### Max Width
Always `max-w-6xl mx-auto` for page content container.

---

## 6. Depth & Elevation

| Layer | Treatment |
|-------|-----------|
| Page background | `bg-base-200` + 3 glow blobs with `blur-[120px]` |
| Primary surface | `.glass-card` — `backdrop-blur-md`, `bg-white/5`, `border-white/10`, `shadow-xl` |
| Secondary surface | `rounded-3xl bg-base-100/35 border border-base-content/5` |
| Overlay / Modal | `bg-base-300/50 backdrop-blur-lg border border-white/10` |
| Glow emphasis | `shadow-primary/30` on primary buttons; `ring-4 ring-primary/20` on active indicators |

**Gradient overlays inside cards (for visual interest):**
```css
background: linear-gradient(to right, rgba(primary, 0.05), transparent, rgba(secondary, 0.05))
```

---

## 7. Do's and Don'ts

### ✅ Do
- Always wrap pages in the standard page wrapper with glow blobs
- Use `font-mono tracking-tighter` for ALL numbers and hashes
- Use `rounded-[2.5rem]` for top-level glass cards, `rounded-3xl` for nested cards
- Add `animate-pulse` to live/status indicators
- Use `backdrop-blur-md` on any floating element over content
- Use `opacity-60` / `opacity-50` for secondary text rather than changing color
- Use the dreamy-gradient-text for only ONE headline element per page
- Add `transition-all duration-300` to all interactive elements
- Truncate long blockchain addresses with `truncate` or use scaffold-eth `<Address>` component
- Support both `language === 'zh'` and `language === 'en'` with inline `copy` objects

### ❌ Don't
- Don't use solid opaque backgrounds for cards — always use transparency
- Don't use `rounded-lg` or `rounded-xl` — minimum is `rounded-2xl`, prefer `rounded-3xl`
- Don't hardcode colors — use CSS tokens (`text-primary`, `bg-secondary`, etc.)
- Don't use external chart libraries — prefer SVG, CSS clip-path, or conic-gradient charts
- Don't add more than 3 glow blobs per page
- Don't use animations faster than 200ms or with jarring easing
- Don't break the bilingual pattern — every user-facing string needs both `en` and `zh`
- Don't use serif fonts or non-system fonts
- Don't use `border-radius: 0` on any visible UI element

---

## 8. Responsive Behavior

| Breakpoint | Behavior |
|-----------|----------|
| `sm` (640px) | Single column, full-width cards |
| `md` (768px) | 2-col grids activate, padding increases |
| `lg` (1024px) | 12-col grid, sidebar layouts, hero row becomes horizontal |
| `xl+` (1280px+) | Max-width container caps at `max-w-6xl` |

**Touch targets:** All buttons minimum `h-10` (40px). Pill buttons use `px-6 py-2` minimum.

**Collapsing strategy:**
- Sidebars stack below main content on mobile
- Stat grids collapse from 4-col → 2-col → 1-col
- Navigation handled by scaffold-eth Header component — do not replace

---

## 9. Agent Prompt Guide

### Quick color reference for inline styles
```
primary = emerald (#34d399 dark / #10b981 light)
secondary = sky blue (#38bdf8 dark / #0ea5e9 light)
accent = amber (#fbbf24 dark / #f59e0b light)
background = very dark green (#022c22 dark / #f0fdf4 light)
text = near-white (#ecfdf5 dark / #064e3b light)
```

### Ready-to-use page scaffold
```tsx
"use client";
import { useLanguage } from "~~/components/LanguageProvider";

export default function MyPage() {
  const { language } = useLanguage();
  const copy = {
    en: { title: "Title", subtitle: "Subtitle" },
    zh: { title: "标题", subtitle: "副标题" },
  } as const;
  const t = copy[language];

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
        <div className="absolute top-[35%] left-[35%] w-[28%] h-[28%] bg-accent/10 rounded-full blur-[110px]" />
      </div>
      {/* Content */}
      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-8">
          {/* Hero glass card */}
          <div className="glass-card rounded-[2.5rem] p-8 md:p-10 border border-white/10">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight dreamy-gradient-text">
              {t.title}
            </h1>
            <p className="mt-2 text-sm opacity-70">{t.subtitle}</p>
          </div>
          {/* Content area */}
        </div>
      </div>
    </div>
  );
}
```

### Key import paths
```tsx
import { useLanguage } from "~~/components/LanguageProvider";
import { useAccount, useChainId } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { Address } from "~~/components/scaffold-eth";
import { notification } from "~~/utils/scaffold-eth";
import { QRCodeSVG } from "qrcode.react";  // already installed
```
