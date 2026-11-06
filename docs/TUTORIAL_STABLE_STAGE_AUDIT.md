# Stable Tutorial stage and mathematical audit

Completed on `feat/learn-tutorial`, preserving the existing uncommitted milestones.
HEAD/main remain `5df887a`; no commit, push, merge or deployment was made.

## Files and layout

Modified in this pass:

- `src/components/tutorial/ComputationTutorial.astro`: result-specific image frame,
  explanation panel with independent scrolling and fixed footer, inspection controls,
  native pixel-inspection dialog, fixed mobile controls with safe-area/padding.
- `src/lib/trace/tutorial-client.js`: sizes the frame on result/viewport changes;
  switches captured views without resizing it; manages internal scrolling, focus,
  dialog pixels, progress, and inspection button states.
- `src/lib/trace/visuals.js`: reads captured sampled/current sites and source/styled
  RGB; uses exact captured Delaunay vertices; ignores sentinel connections. Keeps
  existing output dimensions when drawing another view instead of resetting them.
- `src/lib/trace/steps.js`: artifact references/resolution/inspection metadata and
  audited explanations; only valid recorded triangulations add a Triangles step.
- `src/lib/trace/presentation.js`: current-site color and corrected Lloyd insights,
  inspection labels and valid triangle counts.

New: `src/lib/trace/stage-layout.js` (presentation dimensions),
`src/lib/trace/audit.test.js` (25 additional tests), this report and
`output/playwright/tutorial-stable-stage/` (evidence).

Pre-pass hashes confirm **no change** to Lens pages/components, engine mathematics,
styles/presets, motion, worker/SAM, trace capture/bridge/storage, shared layout/theme,
dependencies or the LAN dev script. Prior uncommitted work remains intact. `/learn`
is still only the existing compatibility redirect; primary navigation is Lens | Tutorial.

### Fixed positions

Previously, Features controls above the image changed its top offset; heading,
caption and explanation lengths changed grid rows and the action position.

The new image frame has explicit dimensions for the current output aspect and
available visual column. A two-row caption slot keeps the figure footprint constant.
No inspection control or varying heading sits above it. Stage button weights are
constant to avoid active-label width changes causing the stepper to rewrap.

Desktop uses two columns. The right panel has an explicit result/viewport-specific
height and `auto minmax(0,1fr) 60px` rows: heading, scrollable explanation/inspection,
Previous/Next. Expanding How it works changes only the middle scroll content. A
visible cue identifies overflow; controls never cover that reading region.

Mobile/tablet below 900 px stacks image first, then the same bounded reading panel.
Previous/Next occupy a constant full-width bottom bar, with 44×120 px buttons and
safe-area inset. Tutorial/footer bottom space lets all content scroll above the bar;
it does not remove any text. Buttons remain fixed while the page scrolls. First/last
states change opacity/disabled state, never geometry. The compact hero and direct
stage strip remain; Back to top is still in the sticky progress row.

Secondary controls now live inside the explanation, rather than above the image:
Features → Luminance/Edges; Seeds → Sampled draw/Rendered sites; Color → Styled/Source
RGB. These are existing captured artifacts, not new filters or computations. Image
has no secondary mode row. Tall frames offer native-resolution pixel inspection in
a scrollable modal, with exact canvas-byte copying and focus restoration on close.

Image dimensions depend on output W/H, available width and viewport, not step ID.
Desktop image height caps at min(480 px, 52% viewport). Mobile normally caps at
min(360 px, 38% viewport); tall frames allow up to 440 px/48%, with the visible space
above the bottom actions also considered. Intrinsic output width bounds upscaling.
The border hugs the actual image. Portrait/tall frames become narrow; square fits
both dimensions; landscape/wide stays shallow. No cover/cropping/stretching is used.
A resize/new output can change the frame; a step or inspection switch cannot.

## Exact algorithm and artifact mapping

Both tabs invoke the same `createMosaic` engine. Browser-decoded images are drawn
onto a white-backed working canvas (long side 220, minimum short side 24). Lens
renders a 512-long-side output. Browser decode/orientation and the existing short-side
clamp remain authoritative. Tutorial reads one immutable capture of the displayed
frame, identified by source ID, resampling run, sampled realization and render revision.
Applied UI metadata is captured after painting; requested/pending state is separate.

| Step/view | Actual function/artifact | Coordinates and effect on the Lens result |
| --- | --- | --- |
| Image | Demo `renderMosaic` background / `trace.original` | Output frame. Adaptive uses upscaled working canvas; SAM uses decoded photo. Natural dimensions and working RGB are recorded separately. |
| Selection | SAM `applyMask`, `rebuildUnion`, `decodedToWorkingMask` / `selection.mask` | Actual working-grid mask, displayed with the renderer's output-centre mapping. Kinds distinguish model union, disc placeholder, empty mask. |
| Luminance | `field.computeLuminance` / `features.luminance` | Actual working Float32 numeric L used in density. sRGB decoded piecewise to linear light, then Rec.709 coefficients. |
| Edges | `field.computeEdges` / `features.edges` | Actual Sobel magnitude on L divided by max(1e-8, image maximum); borders zero. Used directly in density. |
| Density | `field.computeDensity` / `density`, recorded effective weights | Working Float32 density; floor inside eligible mask, zero outside, actual fallback included. |
| Probability | `computeDensity` → `sampling.sampleSeeds` / `cdf` | Actual row-major Float32 CDF used by binary search. View shows its increments, not a relabeled edge/density map. |
| Sampled draw | `sampleSeeds` / `sampledSites` | Exact full stochastic draw before motion, in working coordinates. No Tutorial RNG or equivalent-seed reconstruction. |
| Rendered sites | `partition`, motion / `sites`, active grid size | Exact active prefix/current positions of the displayed frame, including actual movement. |
| Cells | `render.renderMosaic` / `geometry.labels` | Captured during the existing nearest-site loop at output pixel centres. Outlines are raster ownership boundaries, not new analytic polygons. |
| Relaxation | Motion `relax` → `assignLabels`, `centroids`, `snapIntoMask` / actual start, target, completed/current sites | Working coordinates. Integer pixel coordinates are averaged without density weighting. Empty cells stay put; actual mask correction targets are retained. |
| Triangles | Existing `drawTriangles` → installed `d3-delaunay` / triangle indices and points | Captured output-coordinate vertices/connectivity, including Delaunay's tiny collinear perturbation. Sentinel/repeated-index entries are not displayed as triangles. |
| Source RGB | `sampling.sampleSeedColors` / `colors.source` | Read at floored, clamped **current** sites; not a region mean or stale original-draw color. Shown through captured output labels. |
| Styled RGB | `styles.styleColors` / `colors.styled` | Actual saturation, deterministic index jitter or palette RGB; base fill before borders/triangles. |
| Region | Actual SAM layer canvas / `region` | Exact RGBA layer; alpha zero outside mask. |
| Result | Actual displayed Lens canvas / `final` | Exact captured RGBA after region compositing, borders, triangles and visible markers. |

Working map index for output pixel (X,Y) uses floor((X+½)W/outputW) and the equivalent
Y mapping. Sites use x·outputW/W, y·outputH/H. Delaunay vertices are already in output
coordinates. All views then receive the **same** output-to-CSS transform. Captions
separate working-grid/coordinate resolution from display-frame resolution.

### Density, sampling, geometry and color findings

Density is max(1e-6, wb(1−L)+weE) inside eligible pixels. No blur, power transform,
SVD or coarse/fine mixture is present. Density/CDF creation has no new Tutorial path.
If total density is zero, Lens tries uniform-in-mask, then uniform everywhere. An
empty SAM mask therefore produces a uniform sampler yet a fully transparent effect.
The main explanation now states that distinction, including for empty geometry/color.

The probability view uses Pi=CDFi−CDF(i−1), respecting Float32 rounding, and scales
only its display colors to the largest value. The sampler selects the first CDF
value >= its uniform draw, then draws two within-pixel offsets. Tests preserve the
existing threshold-equality edge case: r=0 can select a zero-CDF prefix. Stored
Float32 site coordinates can round onto pixel/image boundaries. Neither convention
was “fixed” by changing a teammate's sampler; actual coordinates remain visible.

Grow reveals a prefix of the same draw; it is not a second distribution. Relaxation
may move those sites, so the new inspection separates initial and current positions.
Lloyd uses integer working coordinates (not output centres), empty-cell retention,
and a bounded square-ring mask correction. Targets can differ from raw centroids.
A pending/interrupted target is labeled separately from a completed iteration.

Low-poly first paints real Voronoi ownership, then fills actual triangles with the
mean of three styled corner colors. Outside the convex hull, base fill survives.
Degenerate Delaunay sentinel entries are not a real triangle. Lines/dots now use
captured post-library vertex coordinates rather than reconstructing vertices.
Color transforms use gamma-coded 0.299R+0.587G+0.114B, distinct from linear feature L.
Feature grayscale encodes numeric map values to 8-bit intensity; it does not claim
to reconstruct a photometrically gamma-encoded grayscale photo.

All five presets share these paths. Mosaic uses base site RGB; Glass adds saturation
and borders; Tiles adds index jitter and grout; Low-poly adds actual Delaunay; Honeycomb
adds palette/borders and its preset introduction requests Breathe. Image uploads,
Resample, slider changes and Grow can produce different executed histories even
under the same style name. **Recorded execution**, not preset name, determines the
Lloyd/Triangles steps. Basic Adaptive has 8 stages, SAM 10, plus valid triangulation
and/or actual computed Lloyd targets when present.

SAM's worker chooses the highest-IoU candidate for each prompt, downsamples to the
working mask, and unions resolved object masks. The exact applied mask gates density
and rendering after global feature analysis. Outside-layer alpha leaves the original
background visible. Prompt rings/optional seed markers are subsequent overlays and
can cross the region boundary; the exact Result includes them. Source/generation
checks reject obsolete worker results; existing upload decode versions and pending
messages are preserved. No trace instrumentation was needed in this pass.

## Verification and evidence

`npm test`: **63 passed** (25 new audit tests plus 38 prior tests).
`npm run build`: **passed**. No repository dependency changes.

Tests cover A–N: exact final/source identity, sRGB/Rec.709/Sobel values, all weight
branches/floor/CDF, sampled/current points, captured ownership, mask identity and
outside compositing, dynamic/absent algorithms, stale source/weight/SAM protections,
read-only navigation, tracing-on/off byte equality and coordinate transforms. New
checks also cover actual source/styled view pixels, feature-map display bytes,
collinear/sentinel geometry, uniform empty-mask behavior and aspect-aware sizing.

Chrome desktop emulation checked **all seven requested viewports** (360×800,
390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080) with portrait, square and
landscape uploads: **21 cases, 588 measured transitions, maximum shift 0 px**.
Each run measured visual container, frame, canvas, panel, Previous and Next through
Image, both Features views, longer Density/Probability/Seeds text, both Seeds/Color
inspections, expanded details, final Result and repeated Previous/Next.
Document coordinates distinguish real layout shifts from intentional page scrolling;
fixed mobile actions are measured in viewport coordinates. No horizontal overflow or
page errors occurred. Final pixels and retained Lens workspace were byte-identical.
Tall/wide sizing has focused tests; a tall upload also passed full-size pixel equality,
modal focus restoration and Back to top. Reading content remains reachable by its
scroll region and, on mobile, by page scrolling above the padded fixed action bar.

All five presets in **both modes** were also exercised with a real completed SAM
mask: expected dynamic counts (8/9 Adaptive, 10/11 SAM), exact source/run/mask identity,
unchanged density/CDF/site arrays and exact final output. Slider updates used new
applied weights. Compiled-build and LAN browser checks passed stable geometry, exact
output, retained Lens DOM and working Back/Forward handlers. The dev toolbar was
hidden only for captures. No physical iPhone Safari test is claimed.

Evidence: [results and QA routines](../output/playwright/tutorial-stable-stage/results.json),
[mobile portrait](../output/playwright/tutorial-stable-stage/stable-stage-390-portrait.png),
[tablet](../output/playwright/tutorial-stable-stage/stable-stage-768-landscape.png),
[desktop](../output/playwright/tutorial-stable-stage/stable-stage-1440-landscape.png),
[12-second actual interaction excerpt](../output/playwright/tutorial-stable-stage/rapid-steps.webm).
The clip records real browser step/inspection clicks; it has no fabricated algorithm
animation. Its format/excerpt was prepared with the browser tool's encoder; no
application runtime dependency was added. Screenshots are retained at every requested
viewport; full-page captures show the mobile bar at its viewport-fixed position.

## LAN and outstanding limits

The existing `npm run dev` script remains `astro dev --host 0.0.0.0`.
Verified listener: IPv4 `*:4321`; active en0: **192.168.10.68**.
Local **http://localhost:4321/** and LAN **http://192.168.10.68:4321/** returned HTTP
200; the LAN browser rendered Lens/Tutorial, selected stages and preserved pixels
and history. Leave the server running and open that LAN URL on an iPhone on the
same Wi-Fi; create the Lens result on that device, then enter Tutorial. Physical
phone access is not available to this agent. Guest-network isolation or host
firewall restrictions can still prevent a different device connecting.

No approved public HTTPS staging workflow is available and no deployment was made.
The tested plain HTTP LAN origin lacks secure UUID support, so the existing optional
saved-trace reload cache remains unavailable there. Normal in-session navigation
passed. A hard reload also ends the full editable Lens workspace; restoring a saved
trace is not a full workspace checkpoint. These inherited limits were not hidden.

All current algorithm/style paths expose the required artifacts; no fake fallback
was added. Remaining algorithm limits are inherited: Float32/sampler boundary
conventions, bounded mask correction, output/working resolution/clamping, and only
the last eight completed Lloyd records (not a full movie). Future work: physical
Safari QA, full editable reload checkpoints if authorized, and a bounded replay of
actual stored Lloyd frames/targets. Do not synthesize a second Tutorial geometry.
