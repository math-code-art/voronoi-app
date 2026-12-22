# Tutorial computation milestone

Implemented on `feat/learn-tutorial`, based on `5df887a` (also the fetched local/remote
main baseline). Work is uncommitted. No merge, commit, push or deployment was made.

## Architecture and ownership

Astro serves Lens (`/`) and Tutorial (`/tutorial`). `/learn` remains only the existing
compatibility redirect. Both Lens tabs use `src/lib/voronoi/`: browser-decoded image
→ working-grid RGB → linear luminance/Sobel → masked weighted density/CDF → random
sites → grid nearest-site assignments → optional Lloyd → rendering/style → canvas.
SAM additionally uses the serialized selection worker (SlimSAM on computers, EdgeTAM on phones), unions its working-grid object
masks, renders a transparent processing layer, and composites it over the original
photo before drawing optional site dots and prompt rings.

The previous Tutorial independently processed a fixed hummingbird with fixed
weights/sites and separate schematic geometry/Lloyd examples. Those components
remain preserved in `src/components/learn/` as historical work, but the active route
imports only `src/components/tutorial/ComputationTutorial.astro`. No sample pipeline
or conceptual fallback is used for the visitor's result. Direct visits without a
result show an empty state and a Lens link.

`src/lib/trace/engine.js` defines the version-1 captured-result DTO. The existing
engine owns all mathematics; `lens-bridge.js` reads a coherent, already-rendered
frame at navigation, after suspending its current motion clock. It copies typed
arrays once per render revision and reads the final canvas after UI overlays.
`session.js` supplies one current result to Tutorial. Step changes, scrolling,
details and return navigation never call engine operations. `steps.js` includes
only recorded operations; `visuals.js` imports no engine, random sampler or geometry
library. Map normalization and colored outlines are presentation of recorded data,
not additional computational artifacts.

Astro ViewTransitions persists the actual Lens DOM, private closures, source image,
controls, motion controller and worker across normal links and browser history.
An empty placeholder on a direct Tutorial visit cannot replace the first real Lens
workspace. Leaving Lens pauses its existing Grow/Relax/Breathe clock; returning
resumes it without resampling. Model work can finish while Tutorial is open; the
adapter publishes the resulting coherent frame, coalesced to 100 ms.

## Artifact provenance

| Shared field | Actual source |
| --- | --- |
| Source/run/realization/frame IDs | Non-sampling UUIDs; source changes, actual resample calls and actual render revisions |
| Image identity/dimensions/RGB | Lens decode callback and `setSource`; working RGBA, natural dimensions and output frame |
| Effective weights/site count | Weights used by `updateDensity`; actual sampled N and active grid prefix |
| Applied preset/style | UI metadata captured at render; exact effective renderer style |
| Luminance/edges | `computeLuminance` and `computeEdges` buffers, unchanged definitions |
| Density/CDF | `computeDensity` buffers, including actual mask and fallback behavior |
| Probability view | Differences of the actual Float32 CDF; rounded stored increments, displayed relative to their maximum |
| Sampled realization | Exact arrays returned by `sampleSeeds`, retained before any relaxation |
| Current positions | Exact arrays used by the displayed render, distinct from the initial random draw |
| Output ownership | Labels written during the existing renderer's nearest-site loop, at output pixel centres |
| Delaunay | Indices/coordinates captured from the existing `new Delaunay(pts)` call only |
| Source/styled RGB | Existing `sampleSeedColors` and `styleColors` outputs |
| Lloyd history | Actual start/target/completed positions from motion; last eight completed iterations plus any pending target set |
| Mask identity/selection | Applied working-grid mask copy and source-scoped content hash, generation, prompts and resolved-object count |
| Region/final output | Exact RGBA readback of the existing SAM layer and final visible canvas, including markers |

The RNG remains `Math.random`; a realization ID associates exact recorded points
with a run, and does **not** claim deterministic seed replay. Working labels used
for centroids and output-pixel ownership have different coordinate conventions;
Tutorial shows the latter, captured in the rendering loop.

## Minimal Lens-owned changes

- Demo components register read-only adapters, record image metadata/pending state,
  and notify after rendering. Upload callbacks reject older decode requests and
  revoke object URLs on success, failure and supersession.
- Engine/index adds the optional trace observer (old no-argument API preserved),
  captures weights/sample coordinates and records render revisions.
- Renderer optionally retains the ownership labels it already computes, styled RGB
  and existing triangulation; style math and triangle rasterization are unchanged.
- Motion records computed targets/completed iterations and adds suspend/resume of
  the existing clock and Breathe timer. Durations, easing, centroid math, Grow
  prefix, convergence test and reduced-motion completion rules remain the same.
- SAM requests/results carry source identity in addition to generation/prompt index.
  Old image encodes, masks and source-specific errors cannot overwrite a new image.
- Layout adds Astro's existing navigation lifecycle and a persistent workspace;
  index adds the matching wrapper and reports the active tab. Shared design tokens,
  existing navigation styles, presets, slider mappings and theme CSS are untouched.

## Dynamic steps and controls

Every run shows original → features (luminance/edges switch) → density → probability
→ original sampled sites → current output ownership → actual styled cell fill →
exact final output. SAM inserts the applied mask second and the actual transparent
region before the final composite. Low-poly inserts actual Delaunay connectivity
when nonempty. A Lloyd step appears only after actual targets have been computed,
including pending/interrupted movement; a Honeycomb label alone does not add it.
Thus basic Adaptive has 8 steps, basic SAM has 10, with Delaunay/Lloyd added from
execution. Low-poly still has a real underlying Voronoi fill outside the convex hull.

All five presets (Mosaic, Stained glass, Tiles, Low-poly, Honeycomb) in both modes
use the same instrumentation. No current preset lacks the trace path. Borders are
shown in the exact final output and explained in color details; there is no separate
captured border-pass frame. There is no full temporal movie of Grow or all 60 Lloyd
iterations, nor model embeddings/logits visualization.

| Lens control | Existing effect, now reflected by Tutorial |
| --- | --- |
| Image/sample | New source identity, feature maps, mask initialization, density, draw and result |
| Mode tab | Chooses that tab's retained workspace/result; no previous-mode fallback if the new one has no result |
| Style | Applies preset weights, N, color/border/triangle settings and Grow/Breathe intro together |
| Brightness / edge weight | Updates density/CDF and resamples; raw source features stay unchanged |
| Points N / Resample | Creates a new actual realization; no independent Tutorial draw |
| Grow | Renders the same sampled prefix at increasing active N |
| Relax / Breathe | Moves the same sites toward the actual centroids, weighted by the density (unweighted in Honeycomb and in results saved before December 2026); retains real targets/history |
| Show points | Changes the final overlay without resampling |
| SAM click / multiple / clear | Uses actual placeholder or predicted mask/union/empty selection, then recomputes the masked result |

The first two steps give one large actual image/feature view (Adaptive) or the
original and actual applied selection (SAM). Short text sits below the image, with
mathematics in a disclosure. A native step selector, generated count/progress,
Previous/Next and an in-flow Back to top button provide navigation. Back to top
appears after scrolling 240 px, never overlays the image and jumps immediately
under reduced motion (overriding the shared smooth-scroll CSS locally).

## Selection and asynchronous consistency

Feature extraction is global; density and mosaic rendering use the actual mask.
The mask view distinguishes `sam`, `placeholder` and `none`. Placeholder is the
real Lens disc, explicitly labeled as such. With no selection, Lens's density falls
back to uniform everywhere, yet the empty applied mask renders no mosaic pixels.
Outside-mask RGBA remains transparent in the processing layer, so the original
photo survives compositing. Subsequent prompt rings/optional site dots can cross
that boundary; the final Tutorial frame deliberately includes those visible marks.

The last rendered UI metadata is captured with its arrays and output. Newly
requested weights or image/model processing are reported separately as pending;
the UI explicitly identifies a last displayed frame while work is pending. A source
change or new sample without its render cannot be captured as the old result under
a new identity. Saved-load completion cannot replace a newly live workspace.

## Storage and limits

Only one snapshot per adapter revision and one current shared result are retained;
there is one Tutorial display canvas, not a cache of every step. Current engine
artifacts reuse output buffers. Iteration history is capped at eight. Images/maps
are limited by the existing 220-pixel working long side and 512-pixel output long
side. The optional IndexedDB cache holds the latest result per tab (last four tabs,
24-hour expiry checked on read and pruned on write). sessionStorage holds only a
small tab ID, never images. No heavy dependencies were added.

**Hard reload limitation:** ordinary Lens ↔ Tutorial links and history preserve the
live uploaded image, controls and worker. A hard reload ends those private closures.
Tutorial can restore the same saved artifact snapshot and labels it “Saved result”;
it cannot restore the live Lens controls, original full-resolution upload or model
embeddings. Returning then starts a new Lens workspace. Storage denial/quota failure
leaves normal in-memory navigation functional; a new tab has no current computation.
This milestone does not silently substitute an example or claim a saved frame is live.
A full editable workspace checkpoint is a separate follow-up.

All views preserve the existing processing frame with a width-100%, height-auto
canvas. Portrait/tall/square/landscape/wide images are displayed in full without
Tutorial cropping or a forced container ratio. Every overlay shares that canvas's
intrinsic coordinate system, so CSS scaling and device pixel ratio cannot separate
it from the image. The Lens engine's existing minimum short-side clamp/rounding can
slightly alter extreme input proportions; Tutorial preserves and explains the actual
Lens frame instead of changing a teammate's resizing behavior.

## Verification

`npm test`: **38 tests passed** (24 trace/motion tests plus 14 existing engine/style
tests). `npm run build`: passed. No new dependencies or test runner changes.

The trace tests compute actual fixtures to verify image/parameter/site identity,
owned snapshots, density/CDF provenance, renderer pixel-centre labels, masks,
transparent outside-region compositing, style-specific step inclusion, absent
unexecuted algorithms, stale-source/generation rejection, stale saved-load rejection,
new-result render guards, no additional RNG draws, five aspect-ratio mappings,
exact final-buffer drawing, actual centroid targets/history and pause/resume without
resampling. Each preset's output is byte-identical with tracing enabled/disabled,
with and without masks. Core feature/sampling/partition/Lloyd source files and preset
values remain unchanged from the baseline.

Chrome automation (desktop browser emulation, **not actual iPhone Safari**) measured:

| Viewport | Uploaded fixture | Output frame | Tutorial image box | Body / minimum Tutorial target |
| --- | --- | --- | --- | --- |
| 360 × 800 | Portrait, 300 × 450 | 342 × 512 | 328 × 490.03 | 17 px / 44 px |
| 390 × 844 | Tall, 200 × 800 | 128 × 512 | 358 × 1426 | 17 px / 44 px |
| 430 × 932 | Square, 320 × 320 | 512 × 512 | 398 × 398 | 17 px / 44 px |
| 768 × 1024 | Landscape, 480 × 320 | 512 × 342 | 720 × 481.59 | 17 px / 44 px |
| 1440 × 900 | Wide, 800 × 180 | 512 × 116 | 832 × 190.05 | 17 px / 44 px |

Each had no horizontal overflow, correct content aspect (excluding the 1 px border),
exact Lens/Tutorial final-byte equality, same run/site realization and unchanged Lens
DOM/output on return. Additional checks covered Low-poly connectivity, absence of
invented Lloyd, actual Honeycomb iterations, slider updates, progress and reduced-motion
Back to top. Real SlimSAM completed: placeholder labeling, empty mask/final-original
equality, model mask, two-object union, worker reuse and **81,738 outside-region pixels**
identical to the original (excluding visible prompt rings). Direct-entry empty state,
first Lens initialization, Back/Forward and saved-only reload were also checked.
Production-build smoke checks are recorded with the evidence.

Screenshots and machine-readable measurements are in `docs/qa/tutorial/`.
Dev-tool overlays were hidden only for development screenshots; the production
build contains no Astro development toolbar. Existing shared Lens control sizes and
the shared site navigation were not redesigned.

## Preview and next milestone

No public HTTPS preview was created or verified for this uncommitted work. The only
repository workflow, `.github/workflows/build.yml`, runs tests/build for PRs and main
pushes; it has no preview deployment. Local dev/preview ports are loopback-only and
are **not phone-accessible links**. Next action requires separate authorization to
commit/push this feature branch and configure/use a team-approved non-production
HTTPS preview host; production main must remain untouched. No URL is invented here.

Next animation milestone: a read-only scrubber through the retained completed Lloyd
positions/actual centroid vectors, clearly separating executed iterations from visual
interpolation. Capture bounded geometry/output keyframes in Lens before promising
an animated cell evolution; do not recompute a second Tutorial partition. Also add
real device Safari QA and an explicit full-workspace reload checkpoint if required.

## File inventory

New source: `src/components/tutorial/ComputationTutorial.astro` and
`src/lib/trace/{engine,session,lens-bridge,steps,visuals,tutorial-client,trace.test}.js`.
Modified source: `src/components/{VoronoiMosaicDemo,SamMosaicDemo}.astro`,
`src/components/workers/sam.worker.js`, `src/lib/voronoi/{index,render,styles}.js`,
`src/lib/motion.js`, `src/layouts/Layout.astro`, `src/pages/{index,tutorial}.astro`.
Documentation: this report, `docs/qa/tutorial/` evidence, `README.md`,
`docs/ROADMAP.md`, and the historical `src/components/learn/INTEGRATION.md` notice.
The theme, dependency manifests/lockfile, redirect configuration, CI workflow and
core field/sampling/partition/Lloyd definitions match their baseline hashes.
