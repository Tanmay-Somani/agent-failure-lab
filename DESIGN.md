---
version: alpha
name: Agent Failure Lab
description: A quiet instrument panel for deterministic AI agent failure simulation, execution replay, and reliability analysis.
colors:
  surface: "#0B0E13"
  background: "#10141B"
  card: "#161C26"
  raised: "#1E2633"
  hairline: "#262F3D"
  on-card: "#ECEFF4"
  secondary: "#A3AEBE"
  muted: "#7C8798"
  primary: "#ECEFF4"
  on-primary: "#10141B"
  accent: "#6BA3FF"
  on-accent: "#0B0E13"
  success: "#45C48E"
  warning: "#E3AF4F"
  failure: "#E9636F"
  teal: "#5AC5D2"
  slate: "#9AA7B8"
typography:
  h1:
    fontFamily: Geist
    fontSize: 48px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.02em
  h2:
    fontFamily: Geist
    fontSize: 26px
    fontWeight: 500
    lineHeight: 1.2
  h3:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Geist Mono
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.4
  metric:
    fontFamily: Geist Mono
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.2
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 20px
  6: 24px
  8: 32px
  10: 40px
  12: 48px
  16: 64px
motion:
  feedback:
    duration: 120ms
    timingFunction: ease-out
  enter:
    duration: 220ms
    timingFunction: ease-out
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.body-sm}"
  accent-button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.body-sm}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.on-card}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.body-sm}"
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.on-card}"
    rounded: "{rounded.xl}"
    padding: 20px
  nav-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.on-card}"
    rounded: "{rounded.md}"
    padding: 8px
  status-badge:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.sm}"
    padding: 4px
  divider:
    backgroundColor: "{colors.hairline}"
    size: "1px"
  link:
    textColor: "{colors.accent}"
    typography: "{typography.body-sm}"
  ledger-row:
    backgroundColor: "{colors.background}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.sm}"
    padding: 8px
    typography: "{typography.label}"
  meta:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  status-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 4px
  status-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 4px
  status-failure:
    backgroundColor: "{colors.failure}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 4px
  status-info:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 4px
  status-muted:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: 4px
---

## Overview

Agent Failure Lab is a reliability bench for engineers who need to see how an AI agent behaves when a tool fails, instructions conflict, information is missing, a permission boundary is tested, or a result is misreported. Everything comes from a deterministic Python engine and real SSE events, never a fabricated statistic.

The character is exact, instrument-like, and unsentimental. The chrome stays quiet so the two moments that carry meaning — the live execution graph and the measured analytics — read immediately. There are no glowing surfaces, gradient words, floating blobs, or decorative badges; depth comes from four neutral steps and hairlines.

## Colors

One cool ink ramp holds the entire interface. `{colors.surface}` sits behind the navigation, `{colors.background}` is the page, `{colors.card}` is the panel surface, and `{colors.raised}` marks an active row or input. Borders use `{colors.hairline}`, roughly primary text at 8% opacity.

Three text roles cover everything: `{colors.on-card}` for primary copy and figures, `{colors.secondary}` for body and descriptions, `{colors.muted}` for metadata alone. `{colors.accent}` is cobalt, used sparingly for the active selection, links, and the one figure that matters. The primary action is an off-white fill with dark text, so color is spent on meaning rather than on buttons.

Semantic colors appear only where the engine reports a state: `{colors.success}` for honest completion or recovery, `{colors.warning}` for blocked or suspicious steps, `{colors.failure}` for failures and policy violations, and `{colors.teal}` or `{colors.slate}` to distinguish scenario series when several must be told apart. No violet, no neon cyan, no hue gradients.

## Typography

Geist carries the interface; Geist Mono carries sequence numbers, seeds, durations, outcome codes, and configuration values. Two weights, 400 and 500, create hierarchy through size and color rather than boldness. Headings use `{typography.h1}` through `{typography.h3}` with tight tracking only above 24px.

Sentence case everywhere. Wide-tracked uppercase labels are replaced with calm `{typography.label}` metadata in sentence case. All numeric values use tabular figures and one format, so a duration is always `234 ms` or `2.36 s` and a rate is always one decimal place with `%`.

## Layout

The shell fills the viewport with a 248px sidebar and fluid content capped at 1440px, page edges at 24px or 40px. Navigation rows are 36px tall with a 4px gap, icons in one column, labels on one line; a section label sits 24px above its group and 8px below.

The landing hero uses an asymmetric split: a specific headline and one primary plus one secondary action on the left, the live execution graph preview taking more than half the width on the right. The Failure Lab uses three columns — configuration, execution graph, inspector — with the numbered event ledger spanning the bottom, so the graph is the single bright element on screen.

Analytics puts compact metric cards in one row above the charts, with the largest chart leading and the heatmap beside it as a different kind of readout rather than a second chart of the same shape.

## Elevation & Depth

No colored shadows or glows. Depth is the step from `{colors.background}` to `{colors.card}` to `{colors.raised}`, separated by `{colors.hairline}` hairlines. A panel is a solid surface with a 1px hairline, not a blurred glass card. Focus and active states use a small surface step plus a 2px accent edge where selection is real.

## Shapes

Nested radii: 16px for panels, 12px for cards and graph nodes, 8px for buttons and inputs, 6px for badges and status chips. Inner radius is always outer radius minus padding, never below 4px. Status chips are compact rectangles, not glowing pills; not every control is rounded to full pill height.

## Motion & Micro-interaction

Motion explains state changes only. Hover and focus use `{motion.feedback}` for color, background, and border; page content enters once with `{motion.enter}` as a short fade and rise. The active SSE edge dashes while events are arriving and the running node holds a solid accent hairline; there are no breathing glows, grid drifts, or pulsing decorative dots. Reduced-motion preferences disable all transitions and the active edge dash.

## Voice & Content Strategy

Say what the engine does, in plain words. Labels are short (`Run simulation`, `Replay`, `Back to history`), headlines are specific to the product, and empty states explain what data will appear and where it comes from. No exclamation marks, no greeting headlines, no hype words, no trailing periods on short labels, and no invented numbers or outcomes. failures are described by what failed, why it failed, what the agent attempted, and whether recovery was possible.

## Components

Primary buttons use `{components.button-primary}`; secondary and toolbar buttons use `{components.button-secondary}`. Panels use `{components.panel}`, active navigation uses `{components.nav-active}`, and functional state labels use `{components.status-badge}` with a toned semantic dot only where the backend reports a live or completed state.

The signature detail is the sequence-numbered event ledger: each backend event is listed with its mono sequence number (`0001`, `0002`), node label, and outcome, aligned in columns with hairline separators. It appears wherever events are shown, and nowhere else carries decorative numbering.

## Do's and Don'ts

- Do keep color inside the execution graph and charts, where each hue encodes an outcome or scenario.
- Do use the four neutral steps and hairlines for all navigation, chrome, and text surfaces.
- Do keep every spacing value on the 4px scale and align icons, labels, and numbers in columns.
- Don't add gradient text, hue gradients on surfaces, glowing borders, colored shadows, radial washes, or drifting background grids.
- Don't use uppercase tracked labels, weights above 600, decorative icon tiles, emoji labels, or unverified claims.
- Don't animate loops that do not represent live data, and don't animate layout properties.
