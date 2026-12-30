# flow_state Design System

## 1. Visual Theme and Atmosphere
- **Mood:** Calm, nocturnal, cosmic life-planning workspace balancing deep midnight surfaces with gentle glowing violet/indigo accents and warm nature motifs (blooming habit garden, moonlit lake).
- **Surface Lightness:** Deep dark mode (`#081627` to `#19183f` canvas gradient, `#0f1830` primary app surface, `#16203a` elevated cards).
- **Layout Density:** Airy bento grid with generous padding (`16px–24px`), `16px` rounded cards (`rounded-2xl`), and crisp `1px solid rgba(255, 255, 255, 0.08)` borders.

## 2. Color Palette and Roles
- **Primary Foundation:**
  - Deep Abyss Canvas Gradient: `#081627` → `#19183f` (outer backdrop)
  - Midnight App Surface: `#0f1830` (main workspace background)
  - Twilight Sidebar Rail: `#212941` (210px navigation rail)
  - Elevated Card Surface: `#16203a` (bento cards and modals)
  - Recessed Input Well: `#0b1326` (inputs, textareas, progress tracks)
- **Accent and Interactive:**
  - Royal Indigo Primary: `#4362c3` (`#5374d9` hover — primary CTAs like `+ New task`, `Save`)
  - Soft Periwinkle Accent: `#9eaaff` (display highlight `"your year."`, orbit rings, eyebrow labels)
  - Sleep Dusk Violet: `#342d5f` (sleep arc widget background)
- **Typography Hierarchy:**
  - Primary Ink: `#f8fafc`
  - Secondary Ink: `#cbd5e1`
  - Muted Metadata: `#94a3b8`
- **Functional Status & Habit Tiles:**
  - Emerald Success: `#10b981` (`✓ Saved` pill, consistency heatmap, completion rings)
  - Habit Tile Palette: Forest `#2a4b4a`, Amber `#694935`, Violet `#51446c`, Slate `#2e4260`, Plum `#583851`, Indigo `#383b5d`

## 3. Typography Rules
- **Display / Headings:** `Instrument Serif` (400 regular & italic), tight tracking for editorial warmth (`Good afternoon, Friend`, `Make 2027 your year.`).
- **UI Body & Controls:** `Plus Jakarta Sans` (400, 500, 600, 700), clean geometric legibility.
- **Metrics & Currency:** `tabular-nums` applied to all money (`₹15,300`), sleep hours (`7.5 h`), hydration (`1000 ml`), and consistency counts.

## 4. Component Stylings
- **Cards:** `rounded-2xl`, `border: 1px solid rgba(255,255,255,0.08)`, subtle glow shadow on landing panels.
- **Buttons:** `rounded-xl`, `px-3.5 py-2`, clear `focus-visible` ring (`2px solid #9eaaff`).
- **Sidebar Navigation:** Fixed `210px` rail grouped into `WORKSPACE`, `LIFE`, `PERSONAL`, collapsing into a slide-over drawer below `768px`.

## 5. Layout Principles
- **Max Container Width:** `1400px` inside `/app` shell, `1280px` (`max-w-7xl`) on `/` landing page.
- **Grid & Breakpoints:** 12-column bento grid on `md+` (`768px+`), collapsing to single-column stack below `768px` while keeping the `Daily habits` grid compact (`2 columns` mobile, `3 columns` desktop).
- **Spacing Unit:** `4px` base grid (`gap-4` = `16px`, `p-5` = `20px`).

## 6. Stitch Generation Notes
- Keep `flow_state` branding (`PRO · 2027` badge) and all calm cosmic dark tokens intact.
- Enhance interactivity: add tactile quick-action controls, interactive expandable/filterable widgets, command-bar search (`⌘K`), micro-progress rings, inline editable states, and responsive mobile parity without cluttering the serene atmosphere.
