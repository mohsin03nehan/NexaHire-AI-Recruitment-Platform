---
name: "NexaHire Design System"
description: "Clean, trustworthy light-mode SaaS design system for NexaHire, an AI-powered recruitment and career development platform."
---

## Overview

NexaHire's visual language is engineered for clarity, trust, and high-signal decision making. Inspired by Linear and Stripe, the interface pairs crisp slate-and-white surfaces with a deep indigo primary accent, semantic emerald and amber status indicators, and generous whitespace. Every view prioritizes scannability—surfacing explainable AI match scores, skill gaps, and hiring workflows without visual clutter.

## Colors

The palette anchors on cool slate neutrals (`#F8FAFC` canvas, `#FFFFFF` elevated cards) paired with deep indigo (`#4F46E5`) for primary actions and active navigation. Semantic colors are strictly functional: emerald (`#10B981` indicator, `#047857` text) denotes verified status and high match scores, while amber (`#F59E0B` indicator, `#B45309` text) marks pending reviews and missing skills.

```yaml
colors:
  primary: "#4F46E5"
  on-primary: "#FFFFFF"
  primary-container: "#EEF2FF"
  on-primary-container: "#3730A3"
  secondary: "#047857"
  on-secondary: "#FFFFFF"
  secondary-container: "#ECFDF5"
  on-secondary-container: "#065F46"
  emerald-accent: "#10B981"
  tertiary: "#B45309"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#FFFBEB"
  on-tertiary-container: "#92400E"
  amber-accent: "#F59E0B"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEF2F2"
  on-error-container: "#991B1B"
  background: "#F8FAFC"
  on-background: "#0F172A"
  surface: "#F8FAFC"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E2E8F0"
  surface-container-high: "#CBD5E1"
  on-surface: "#0F172A"
  on-surface-variant: "#64748B"
  outline: "#94A3B8"
  outline-variant: "#E2E8F0"
  inverse-surface: "#0F172A"
  inverse-on-surface: "#F8FAFC"
```

## Typography

**Plus Jakarta Sans** drives display headlines, section headers, and card titles with geometric precision. **Instrument Sans** handles UI labels, body copy, and table cells for effortless legibility at compact sizes. **Red Hat Mono** formats timestamps, audit IDs, and tabular metrics. All numeric metrics and match percentages use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.96px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.64px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.42px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop applications use a persistent `240px` left sidebar and a fluid main content area (`max-w-7xl`) over the `#F8FAFC` canvas. Public marketing pages use a centered `1200px` container. On mobile viewports (`< 768px`), multi-column grids collapse to single-column stacks and sidebars collapse behind a header menu button. Spacing follows a strict `4px` base grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on crisp `1px` `outline-variant` (`#E2E8F0`) borders and tonal contrast between `#F8FAFC` page backgrounds and `#FFFFFF` cards, paired with subtle ambient shadows (`0 1px 2px rgba(15, 23, 42, 0.04)`) on primary interactive cards. Avoid heavy drop shadows or glassmorphic blurs.

## Shapes

Cards and primary containers use a consistent `12px` (`md`) corner radius. Buttons, inputs, and sidebar navigation items use `8px` (`DEFAULT`) for a crisp, structured feel, while status badges and skill chips use `9999px` (`full`) pills.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate. Button hovers, sidebar active states, and row highlights transition color and opacity within `120ms`. Modal or drawer transitions decelerate over `200ms`. Never animate layout geometry.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, objective, and encouraging—never hype-driven or opaque. AI insights explain *why* (e.g., "84% Match: Strong React & TypeScript alignment; missing Docker experience") and always remind users that AI assists rather than decides.
- **Capitalisation:** Sentence case for headings, labels, and table headers; title case only for product and proper nouns.
- **Action Labels:** Specific verb-first phrases (`Analyze Resume`, `Post New Job`, `Verify Company`, `Shortlist`).
- **Numbers:** Tabular alignment for all percentages, counts, and ISO-style timestamps (`Dec 24, 2026 · 09:42 UTC`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
