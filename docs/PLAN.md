# Plan: November 2026

Design and implementation plan for the current items in [MEETING_TASKS.md](MEETING_TASKS.md).
Everything under "Paused" there stays paused. Each item gets its own branch and pull request.

| Order | Item | Branch | Main files | Reviewer |
| --- | --- | --- | --- | --- |
| 1 | Learn shows what the Lens shows | `feature/tutorial-lens-points` | `src/lib/trace/visuals.js`, `steps.js`, `sampling-inspection.js`, both Lens demos | Chenchen |
| 2 | Light/dark toggle in the top bar | `feature/theme-toggle` | `src/layouts/Layout.astro`, `src/styles/global.css` | Team |
| 3 | Guided tour | `feature/guided-tour` | new `src/components/tour/`, `src/lib/tour/`, data attributes in both Lens demos | Team |
| Next | Simplify Tutorial steps 1–2 | `feature/tutorial-steps-simplify` | `src/lib/trace/steps.js`, `education.js`, `ComputationTutorial.astro` | Chenchen |

The theme goes before the tour so the tour is styled with the theme colours from the start.
Simplifying steps 1–2 is paused until items 1–3 are done; it's next after that.

---

## 1. Learn shows what the Lens shows

### The rule

Every image, point overlay and map in the Tutorial is the visitor's own Lens result: it points to
the same item the Lens made. Nothing in the Tutorial is generated separately or stands in for it.

| Tutorial shows | Comes from the Lens |
| --- | --- |
| Your image | the image loaded in the Lens (already the case) |
| Points | the same points as **Show points**, drawn by the same code |
| Chances map | the Lens's own density and sampling arrays (already the case) |
| Regions, colours, triangles | the Lens's own cell labels, colours and triangles (already the case) |
| Final picture | the Lens canvas itself (already the case) |

When the visitor moves from Lens to Tutorial, the Tutorial reads the Lens result that is still
open in the page. After a reload it reads the saved copy of that same result.

### What's wrong now

- On the Lens, **Show points** draws the current points: the ones that actually make the cells
  you see, after any Grow, Relax, Breathe or Honeycomb motion
  (`VoronoiMosaicDemo.astro:180`, `SamMosaicDemo.astro:186`).
- In the Tutorial, the main **"See where the points were placed"** view draws a different set: the
  *first draw* (`trace.sampledSites`), as white dots on the chances map. The current points are
  hidden behind an extra option (`visuals.js`, `sites` step; `sampling-inspection.js`,
  `inspectionOptions`).
- After any relaxing, the two sets differ. In the team's own reproduction all 300 points had moved
  (`docs/TUTORIAL_CHANCES_POINTS_CORRESPONDENCE.md`). A visitor who turned on Show points sees a
  pattern in the Tutorial that doesn't match their mosaic.
- The two overlays are also drawn differently (Lens: small dark, semi-transparent 1.7 px dots;
  Tutorial: larger 2.2 px gold, white or gray dots with dark outlines), so even matching points
  look unrelated.

### Design

The points step shows **your Lens points**.

- **Main view:** the current active points (`trace.sites`, first `activeSeedCount`), drawn exactly
  as the Lens draws them, over your image. Caption: "These are the N points that made your
  mosaic."
- **Background switch:** Image · Chances. With Chances on, a visitor can see whether the points sit
  where the chances are high.
- **"Where they started"** appears only when relaxing moved the points. It shows the first draw as
  faint dots with short lines to where each point ended up. Caption: "Relax moved each point toward
  the middle of its cell."
- **Chances step copy:** add one sentence when the run was relaxed, so the visitor isn't surprised
  that the final points are spread more evenly than the chances map suggests.

### Implementation

1. **One shared point drawer.** Add `src/lib/points-overlay.js` with `drawPoints(ctx, xs, ys, n,
   scaleX, scaleY, options)`. Use it in both Lens demos and in `visuals.js`, so the two overlays are
   the same code: same radius (scaled to the canvas), same colour.
2. **Default to the Lens points.** In `inspectionOptions`, list the current points first. Rename the
   views to `lens` (current points) and `start` (first draw), keeping old saved view names readable.
3. **`visuals.js` `sites` step:** draw the Lens points with `drawPoints`. Draw the first draw and
   its movement lines only in the `start` view.
4. **Audit every step against the rule above.** Confirm each Tutorial view reads its captured Lens
   array. Fix any view that recomputes or substitutes.
5. **Copy:** update the `sites` and `probability` text in `steps.js` and the matching math text in
   `education.js`.
6. **Tests:**
   - The points drawn in the default view equal the Lens's `seedX`/`seedY` exactly, including after
     Grow (only the points grown so far) and after Relax.
   - Update `correspondence.test.js`, `sampling-inspection.test.js` and `content-accuracy.test.js`
     for the new default and wording.
7. **Check in the browser:** Adaptive and SAM; Mosaic (no motion) and Honeycomb (Breathe);
   Show points on the Lens side by side with the Tutorial view, before and after a reload.

### Done when

With Show points on, the Lens and the Tutorial's points step show the same dots in the same
places, for every preset and both modes, and every other Tutorial view is drawn from the same
Lens result.

---

## 2. Light/dark toggle in the top bar

### Design

- A round icon button at the right end of the top bar, after Lens and Tutorial. Each click moves
  to the next of three modes:

  **System** (default, follows the device) → **Light** → **Dark** → back to System.

  The icon shows the current mode (monitor, sun, moon). Its label names the mode and what the next
  click does: "Theme: System. Switch to Light."
- The choice is remembered on this device (`localStorage` key `vorolens-theme`; System clears it).
  In System mode the page also follows the device when it switches between light and dark.
- **No flash:** a tiny inline script in `<head>` sets `data-theme` on `<html>` before the page
  paints, and runs again after each Astro page swap, so moving between Lens and Tutorial keeps the
  theme.

**Dark palette.** UCLA tokens adapted for a dark background:

| Token | Light | Dark |
| --- | --- | --- |
| `--bg` | `#ffffff` | `#0b1824` |
| `--surface` | `#f5f8fc` | `#112536` |
| `--surface-2` | `#eaf1f9` | `#17324a` |
| `--border` / `--border-2` | `#dde6f0` / `#c5d3e3` | `#22405b` / `#2f5373` |
| `--text` | `#0f2233` | `#e7eff7` |
| `--muted` | `#4a5a6a` | `#a3b6c8` |
| `--accent` (links) | UCLA Blue `#2774AE` | UCLA Lighter Blue `#8BB8E8` |
| `--gold` / `--on-gold` | Gold / Darkest Blue | unchanged |
| `--nav-bg` (new) | `rgba(255,255,255,.85)` | `rgba(11,24,36,.85)` |

Gold stays a fill with darkest-blue text in both modes. The mosaics themselves don't change
colour: they are the artwork.

### Implementation

1. **Tokens:** add the dark values in `global.css` under
   `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { … } }` (System) and
   again under `:root[data-theme='dark']` (Dark).
2. **Remove hard-coded colours.** About 55 lines across 8 files, mostly `global.css`, the two Lens
   demos and `PresetPicker.astro`. Each becomes a token.
3. **Toggle:** button and script in `Layout.astro`.
4. **Tutorial canvases:** check that the dot outlines and map colours read from CSS stay legible on
   the dark background.
5. **Contrast check:** every text/background pair passes WCAG AA (4.5:1 for body text, 3:1 for
   large text and icons).
6. **Check in the browser:** both pages × all three modes × phone and desktop, including after
   switching pages, reloading, and changing the device setting while in System.

### Done when

The toggle cycles System → Light → Dark on both pages without a flash, remembers the choice, and
every text passes AA in both colour schemes.

---

## 3. Guided tour

### Design

The tour is a series of small cards, each pointing at one part of the Lens. Every card can be
dismissed.

- **Card:** an arrow toward the highlighted control, a short title, one or two sentences,
  "2 of 6", and **Back**, **Next** and **Skip tour**. A × closes it.
- **Highlight:** the target gets a soft spotlight (the rest of the page dims slightly), and it stays
  clickable so visitors can try it right away.
- **When it runs:** automatically on a visitor's first visit, then not again. A **"Take the tour"**
  button near the top of the Lens replays it. Finishing or skipping is remembered on this device,
  so the tour doesn't run every time for every visitor.
- **To decide later: cookies.** The "already seen" flag starts in browser storage
  (`localStorage`). Check with the team whether a cookie would suit better (for example, one that
  expires so returning visitors see an updated tour, or so the museum kiosk can reset it between
  visitors), and whether either needs a notice for visitors.
- **Phones:** the card docks to the bottom of the screen and the page scrolls the target into view.
- **Accessibility:** focus moves to the card; Esc closes it; arrow keys or Tab move between Back and
  Next; reduced motion turns off the slide animation.

**Adaptive tour (6 cards):**

1. **Upload a photo.** "Start with your own photo, or try the sample. Photos with one clear subject
   and good lighting work best; very dark or very busy photos give muddier mosaics."
2. **Pick a style.** "Each style turns the same points into a different look."
3. **Your mosaic.** "Every cell takes the colour of its point. Detailed areas get more, smaller
   cells."
4. **Bring it to life.** "Grow builds it point by point. Relax evens the cells out. Breathe keeps
   relaxing."
5. **Fine-tune (optional).** "Change how much darkness and edges matter, and how many points to
   use."
6. **Save it, then see how it works.** "Download your mosaic, or open the Tutorial to see each
   step of how it was made."

**SAM tour.** The first time a visitor opens the SAM tab: upload a photo → **click an object** to
select it → **Select multiple** to add more → **Clear selection** → Download.

### Implementation

1. **Engine** in `src/lib/tour/tour.js`: step list, positioning (above or below the target, flipping
   at screen edges), spotlight, keyboard handling, and the "seen" flags in `localStorage`
   (`vorolens-tour-adaptive`, `vorolens-tour-sam`; wrapped in try/catch).
2. **Copy** in `src/lib/tour/steps.js`, one entry per card. Each targets a `data-tour="…"`
   attribute, not an id, so markup changes don't break the tour. A step whose target is hidden is
   skipped.
3. **Component** `src/components/tour/GuidedTour.astro`: the card markup and styles (theme tokens
   only), mounted once in `index.astro`, plus the "Take the tour" button.
4. **Markup:** add `data-tour` attributes to the upload row, preset picker, canvas, motion buttons,
   Advanced section and Download in both demos.
5. **Tests** (vitest): step filtering for hidden targets, seen-flag storage, position flipping at
   screen edges.
6. **Check in the browser:** first visit, replay, skip, both tabs, phone and desktop, all three
   theme modes.

### Done when

A first-time visitor can follow the cards from upload to download without other help, and can
dismiss the tour at any point and never see it again unless they ask.

---

## Next: simplify Tutorial steps 1–2 (paused until items 1–3 are done)

### What's wrong now

- Step 1 ("Start with your image") and step 2 ("Find light and edges") are each two or three
  sentences of abstract text.
- Step 2 shows Light and Edges one at a time behind a toggle, so the visitor never sees them
  together.
- Body text is 16–17 px and captions 13–14 px, small for a museum screen.

### Design

**Step 1: Start with your image**

> Your picture. Each step shows one part of how it became a mosaic.

The image only; no extra labels.

**Step 2: Find light and edges**

> The computer looks for two things: how dark each spot is, and where the outlines are.

Two pictures side by side (stacked on phones), each with a one-line label:

| Darkness | Edges |
| --- | --- |
| Darker spots get more points. | Outlines get more points. |

When the two measurements are identical, show one picture, as now.

**Type sizes:** body 20 px, step headings 28–32 px, labels 16 px. Longer explanations move into
"Explore the math".

### Implementation

1. **Copy:** new `text` for `original` and `features` in `src/lib/trace/steps.js`; move the
   removed detail into `education.js`.
2. **Layout:** in `ComputationTutorial.astro`, replace the Light/Edges toggle with a two-panel
   figure for the `features` step (both drawn by `drawTrace` with `feature` set).
3. **Type scale:** raise the sizes above; check that the stage area still fits a phone at 360 px.
4. **Tests:** update `content-accuracy.test.js` and `audit.test.js` for the new wording and for
   the two-panel view.
5. **Check in the browser:** desktop, tablet and phone widths; portrait and landscape images.

### Done when

Steps 1–2 each fit on one screen with no scrolling, read in a few seconds, and Chenchen agrees the
wording is still accurate.

---

## Open questions for the team

1. **Tour memory:** keep the "already seen" flag in browser storage, or use a cookie? And should
   the museum kiosk reset it for each new visitor (for example after two minutes idle)?
2. **"Where they started":** keep it as a second view in the points step, or show only the Lens
   points?

## Decided

- **The tour starts automatically** on a visitor's first visit only, with a replay button
  (November 2026).
- **Relax and Breathe stay as they are** for now: they keep evening out the cells. No Lens engine
  change in this plan (November 2026).
