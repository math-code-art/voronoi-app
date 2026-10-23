# VoroLens v1 — implementation plan

v1 ("Living Mosaic") is the exhibition-ready version. The goal from [ROADMAP.md](ROADMAP.md):
a polished page that a 10-year-old and a mathematician both enjoy in two minutes, where
visitors *watch* the mosaic form instead of only seeing the result.

**Feature freeze:** April 2027. **Exhibition:** August 2027.

Work splits into two tracks that can run in parallel once Phase 1 lands:

- **Lens track:** the interactive mosaic, styles, kiosk (Phases 1–4, 6, 7)
- **Learn track:** the educational layer (Phase 5) and nature content (Phase 6)

Each phase is one or more feature branches and PRs into `main`, following CONTRIBUTING.md.

---

## Phase 1: Shared engine (foundation; everything else depends on it)

**Why:** `VoronoiMosaicDemo.astro` and `SamMosaicDemo.astro` each carry their own ~250-line
copy of the same pipeline. Every later feature (animation, styles, Learn demos, kiosk) needs
that pipeline, so it has to live in one place first.

**Build:** `src/lib/voronoi/`, plain ES modules with no DOM access, so the same code runs on
the main thread, in a Worker, or in tests.

| Module | Responsibility |
| --- | --- |
| `field.js` | sRGB→linear luminance, Sobel edge magnitude, density `w_b(1−L) + w_e·E` (optionally × mask), CDF |
| `sampling.js` | Seeds from the density CDF by inverse-transform sampling (binary search) |
| `partition.js` | Uniform-grid spatial index plus `nearestSeed(x, y)` |
| `lloyd.js` | Pixel labels and centroid accumulation (mask-aware), one relaxation step, snap-into-mask |
| `render.js` | Paint the mosaic into an `ImageData` at any output size (style hook for Phase 3) |
| `index.js` | `createMosaic()`: a small state object tying the modules together |

**Both demos become thin UI wrappers:** DOM wiring, sliders, the SAM worker, and nothing else.

**Tests:** add `vitest` (dev-only). Cover:
- `nearestSeed` matches brute force on random seeds
- The density CDF ends at 1 and is monotonic
- Sampling with a mask never places a seed outside it
- A Lloyd step moves seeds to their cell centroids

**Done when:** both tabs look and behave exactly as before, `npm test` passes, and the
duplicated engine code is gone from the components.

## Phase 2: Motion, making the math visible

- **Animated relaxation ("Breathe").** Each Lloyd step tweens every seed from its current
  position to its centroid over ~450 ms (ease-out), re-rendering every frame. A play/pause
  toggle runs steps continuously so the mosaic visibly settles. It stops automatically once
  the mean seed movement drops below 0.05 px.
- **Grow mode.** Seeds appear one batch at a time, in sampling order, over ~2.5 s, so the
  mosaic builds itself from coarse to fine. Triggered on load and by a "Grow" button.
- **Frame budget.** Measured on a dev laptop, a full 512 px frame (re-index the seeds and
  render) takes ~14 ms for 500–1200 seeds, just inside 60 fps. Every frame therefore renders at
  full resolution for now. `draw(moving)` already tells the caller when a frame is in-between,
  so a cheaper in-motion render can be added if kiosk hardware turns out slower (see Phase 4).
- **Respect `prefers-reduced-motion`.** Steps jump instead of tweening, and Grow shows the
  result at once.

**Done when:** Grow plays on first load, Breathe settles a mosaic smoothly on a mid-range
laptop, and reduced-motion users get no animation.

## Phase 3: Style presets

Plain-language presets above the sliders. The raw `w_b` / `w_e` / `N` sliders move into a
collapsed **Advanced** drawer.

| Preset | How it renders |
| --- | --- |
| **Mosaic** (default) | Flat cell colour (today's look) |
| **Stained glass** | Dark lead lines where neighbouring output pixels belong to different seeds; slightly boosted saturation |
| **Tiles** | Light grout gap (distance-to-bisector threshold), small per-tile colour jitter |
| **Low-poly** | Delaunay triangulation of the seeds (via `d3-delaunay`), each triangle filled with its vertices' average colour |
| **Honeycomb** | Many Lloyd steps, then a UCLA gold/amber tint |

Each preset is a `{ params, renderStyle }` object, so adding one later is a single entry.
Low-poly also hands the Learn track a natural Delaunay/Voronoi duality section.

## Phase 4: Performance

Needed before the kiosk work in Phase 7, where the mosaic runs at full screen.

- Move `createMosaic()` into a Worker (`OffscreenCanvas` where supported), so sliders and
  animation never block input.
- Raise output to 1024 px on the long side (2048 px for downloads).
- **Stretch:** a WebGL jump-flood renderer for the per-pixel nearest-seed step. It's
  O(pixels · log size) on the GPU and is also the basis for v2's live mirror. Fall back to
  the CPU path if WebGL is unavailable.

## Phase 5: Learn page interactives (Learn track)

The Learn page's three sections each become one interactive figure plus about three sentences:

1. **Seeds:** a small canvas where visitors drop and drag 5–15 points. A toggle switches between
   uniform random placement and density-weighted placement on a photo.
2. **Cells:** the same points with their cells drawn live. Hovering a cell highlights its seed;
   hovering a border shows the perpendicular bisector between the two neighbouring seeds.
3. **Alterations:** a Lloyd stepper ("Step", "Play", "Reset") with centroids shown as
   hollow dots, plus a link that opens the Lens's Breathe mode on a real photo.

These figures reuse `src/lib/voronoi/`, with `d3-delaunay` for crisp vector cell edges at small
sizes. KaTeX is optional, for one formula per section at most.

## Phase 6: Nature connections

- **"Where's Voronoi?" gallery:** six photos (honeycomb, dragonfly wing, giraffe skin, leaf
  venation, cracked mud, plant cells). Tapping a photo fades in a Voronoi overlay.
  - The overlay's seeds are hand-annotated once per photo with a dev-only page
    (`/dev/annotate`, click to place seeds, export JSON) and stored in `src/data/nature/*.json`.
    This is more honest than auto-fitting, and the annotation could even be a student activity.
- **Spot-the-pattern game:** four photos per round, one Voronoi-like. Picking one shows a
  one-sentence reason ("Each bee builds outward from its own spot until it meets a neighbour").
  Five rounds, with no score pressure.
- **Assets:** CC-licensed images (Wikimedia Commons) with attribution recorded in
  `src/data/nature/credits.json`, or the group's own photos. Licensing is cleared before the
  freeze.

## Phase 7: Kiosk mode

Opened with `?kiosk` or a `/kiosk` route.

- Fullscreen layout, 48 px+ touch targets, no hover-dependent UI, no file upload or download.
- **Attract loop:** after 30 s idle, cycle sample images with Grow + Breathe and show a
  "Touch to play" prompt.
- **Auto-reset** after 60 s without interaction.
- **Camera snapshot:** `getUserMedia` → a 3-2-1 countdown → the mosaic. Frames are never stored
  or sent anywhere, and an on-screen note says so.
- **Offline-first:** a service worker precaches the app, the sample images, and the SlimSAM
  weights, so a flaky museum network can't break it.

## Phase 8: Hardening and freeze (April 2027)

- Accessibility: keyboard paths through every control, visible focus, AA contrast against the
  UCLA tokens, alt text, and labelled canvases.
- Device testing: the actual kiosk hardware, plus iPad, Android phone, and Safari/Firefox/Chrome.
- Content review of all copy with the advisors, at a kid-friendly reading level.
- Tag `v1.0.0`. After the freeze, `main` takes fixes only.

---

## Schedule

| Window | Phases | Checkpoint |
| --- | --- | --- |
| Nov 2026 | 1, 2 | Advisor demo: shared engine plus Grow and Breathe |
| Dec 2026 – Jan 2027 | 3, 5 (start) | Style presets live; first Learn figure |
| Feb 2027 | 4, 5, 6 | Learn page complete; nature gallery |
| Mar 2027 | 6, 7 | Game plus kiosk mode; test on museum hardware |
| Apr 2027 | 8 | **v1.0.0 freeze** |

## Questions for advisors

These change what gets built, so they're worth settling early:

1. **Kiosk hardware:** a touchscreen? What size? Does it have a GPU? Or will visitors use their own phones?
2. **Camera:** is a selfie mosaic acceptable to the museum, especially with minors present?
3. **Hosting:** the repo is private, so GitHub Pages needs either a paid plan or a public deploy
   repo. Should v1 live under math-code-art.github.io instead?
4. **Language:** should the exhibition copy be bilingual (English/Spanish) for the Oceanside audience?
5. **Nature photos:** use the group's own photos or CC-licensed ones?
6. **About page:** what should it say? (Removed until decided.)
