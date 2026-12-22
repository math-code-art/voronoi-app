# Tutorial mathematical accuracy and useful inspection

Implemented on `feat/learn-tutorial`, 5 November 2026. Existing uncommitted work was preserved. No commit, merge, push or deployment; HEAD and main remain `5df887a884532e65eb21fb194c2b3b0ef78a7b8e`.

## Verified mathematical relation

The previous Density and Probability images used the same color ramp and independently divided each map by its own maximum. Since normalized density and probability are essentially proportional, that display normalization erased their scale difference. Keeping two such heatmaps added little explanatory value.

The actual implementation is `field.js:computeLuminance/computeEdges/computeDensity`, followed by `sampling.js:sampleSeeds`:

- Rec.709 luminance uses linearized sRGB. Sobel magnitudes are divided by the global maximum, bounded below by `1e-8`; border edges are zero. Features are computed globally, including in SAM mode.
- Eligible density is `dᵢ = max(1e-6, wb(1 − Lᵢ) + we Eᵢ)`, zero outside a mask. There is no blur, power transform, coarse/fine split or separate uniform sampling component. Empty-mask fallback eventually uses uniform density everywhere; rendering still clips to the empty mask.
- `dens[i]` stores Float32 density, while the first total sums the pre-storage values. The CDF accumulates stored density divided by that total, then stores each cumulative value in Float32. Thus `ρ/Σρ` describes the ideal relation; the recorded CDF search intervals describe the implemented distribution more accurately.
- Each site consumes three RNG calls: a threshold, x jitter, y jitter. Binary search chooses the first stored CDF value greater than or equal to the threshold. Pixels are sampled **with replacement**, then uniformly jittered within their pixel before coordinates are stored in Float32. There is no deduplication. All original sites use the same distribution. Grow selects an active prefix; Lloyd can subsequently move sites.

`effectiveProbabilities` reads those stored search intervals. For continuous uniform thresholds, interior mass is the difference of adjacent CDF bounds clipped to [0,1]; the last search pixel receives the remaining tail to 1. It does not regenerate or normalize an alternative density. Exact finite-RNG equality events and coordinate rounding are boundary caveats, described below. Original thresholds and selected pixel indices were never recorded, so Tutorial does not invent them.

## Artifact and execution audit

Every row reads one coherent captured source/run/frame/realization. Applied weights, active count, style and mask come from that same trace. `browser.json` records full identities and hashes for the inspected runs. Working dimensions were 220×220 for the built-in sample and 220×147 for the photo; output frames were 512×512 and 512×342 respectively. Resolution remains result-dependent.

| Step | Actual function and input → artifact | Parameters/resolution | Display and relationship to output |
| --- | --- | --- | --- |
| Image | Browser working canvas / source decode → `source.rgba`, `original` | Original decode dimensions, working grid, output frame | Actual recorded background; working RGB feeds features and site colors. Unmasked mosaic does not use the displayed photo as a final compositing layer. |
| Selection, SAM only | Existing decoder or declared placeholder; `applyMask/rebuildUnion` → `selection.mask` | Applied prompts, generation, mask identity; working grid | Actual union overlay; clips density and final effect. Placeholder/empty masks remain explicitly labeled. |
| Features | `computeLuminance`, `computeEdges`: working RGB → two Float32 fields | Global normalization; working grid | Grayscale display of actual values, mapped into the output frame; both feed density. |
| Density | `computeDensity`: L/E, weights, mask → `density` | Applied wb/we, floor and fallback; working grid | Maximum-scaled spatial importance map; feeds the CDF. |
| Probability | `computeDensity` + `sampleSeeds` search bounds → `cdf` | Row-major working pixels, original N | Expected counts in 16 spatial bins plus a separate stored-CDF graph; these derived displays are explanatory, while the CDF itself drives sampling. |
| Seeds | `sampleSeeds` → `sampledSites`; current engine positions → `sites` | Exact Float32 x/y; all sampled versus active count | Same actual coordinates over probability or source. Original sites feed the output directly or through recorded motion. |
| Relaxation, when recorded | `assignLabels`, `centroids`, `snapIntoMask`, motion → actual starts/targets/current positions | Integer working-grid ownership; means weighted by the density, or unweighted for Honeycomb and older saved moves; bounded mask correction | Recorded target vectors and current sites; no assumed iterations. Actual current positions feed rendering. |
| Cells | `renderMosaic/nearestSeed`: current spatial grid → output ownership labels | Active count, mask, output-pixel centers mapped to working coordinates | Boundaries read recorded labels; no new partition. Labels determine real Voronoi fill. |
| Color | `sampleSeedColors`, `styleColors`: floored/clamped current site RGB → source/styled RGB | Actual saturation, palette, deterministic index jitter; active RGB triples | Recorded cell fills before triangles/borders. These same styled values feed rendering. |
| Triangles, when recorded | `drawTriangles` / Delaunay → actual connectivity and vertices | Active sites, output coordinates, mask | Real connections, including recorded perturbations. Final triangles average their three styled corner colors; outside the convex hull retains Voronoi fill. |
| Region, SAM only | `renderMosaic` → actual transparent region layer | Output dimensions and applied mask | Exact layer subsequently composited over the source; markers are added later. |
| Result | Actual Lens canvas capture → `final` | Frame ID and overlays | Exact final pixels, including visible Lens dots/rings. No Tutorial rendering of a substitute result. |

The Tutorial orders conceptual dependencies, rather than individual CPU instructions. Color now precedes Triangles because the triangle fill consumes styled RGB. All other ordering is preserved. Base Mosaic/Glass/Tiles have eight stages; Low-poly adds real Triangles; recorded relaxation adds Lloyd; SAM adds Selection and Region. A style name alone never inserts a Lloyd stage. Stable stage IDs keep a valid active step after conditional changes.

## What changed visually

Probability now answers how sampling happens. Its spatial frame shows **expected counts** `N × bin mass` for a 4×4 equal-area grid, with the source faintly visible for orientation. Bin mass integrates the recorded search intervals and uniform subpixel jitter, including fractional working-pixel overlaps at bin boundaries. Color scaling is declared presentation; exact expected and observed counts are available in an accessible table.

The separate CDF graph uses a row-major pixel-boundary axis, not image coordinates. Straight segments join up to about 256 selected **stored values**; the description gives the displayed count. A dashed diagonal is a labeled uniform reference, not another point set or sampling component. No actual random threshold is claimed. Density keeps its continuous importance map, so the two stages now explain different operations without altering probabilities.

Seeds defaults to the same original recorded sites over their effective probability map; one button switches the background to the source image. Coordinates never change. A summary compares the highest-probability quarter of working pixels with its expected and observed site counts and a 25% uniform reference. Detailed per-bin counts expand in document flow. Rendered-site views explicitly say the distribution counts refer to the **original draw**, before movement.

## Quantitative findings from captured runs

Regions are defined before counting: rank working pixels by effective probability, edge magnitude or darkness; take the highest `ceil(pixelCount/4)`, breaking ties in row-major order. These regions can overlap. They are not handpicked objects or a semantic foreground/background segmentation. Observations use the original recorded coordinates; the table does not assess moved Lloyd sites against the initial distribution.

| Actual Mosaic source, N=500 | High-probability quarter mass | Expected / observed sites there | Edge-ranked quarter mass; observed | Darkness-ranked quarter mass; observed |
| --- | --- | --- | --- | --- |
| Built-in sample | 58.061% | 290.30 / 281 | 25.625%; 124 | 57.322%; 283 |
| `sam_sample2.jpg` | 32.807% | 164.03 / 141 | 27.228%; 143 | 32.438%; 150 |

The remaining 75% of area contains 219 observed sites in the built-in sample and 359 in the photo. Those are **also samples from the same adaptive distribution**, not a uniform component. The photo has a modest density bias: expecting all detailed objects to acquire a sharply concentrated majority of points is not supported by its actual field. In particular, edge weight 0.4 is not “40% of sites on edges.” Large smooth dark areas can retain substantial mass.

All six captured style/source runs passed a simultaneous 16-bin frequency check using the continuous-uniform model: `max |observed/N − expected mass| < sqrt(log(32/0.05)/(2N))`. At N=500 the bound is 0.08038. Actual maximum bin deviations were 0.05044 for the built-in sample and 0.02120 for the photo. This is a conservative concentration check, not proof from one draw or a demand for exact agreement. Some region counts are several standard deviations from their means; the raw expected/observed results are retained rather than retuning the Lens.

A separate, offline fixed-seed experiment uses the real engine with 40,000 sites. Maximum bin-frequency error was **0.0034404**, below the simultaneous diagnostic bound **0.0146975** at alpha `1e-6`. A uniform expectation differs from this fixture by up to 0.0161319. This PRNG diagnostic is never used to replace the active Tutorial realization. See `statistical.json` and `distribution-verification.json`. No ordinary distribution mismatch was detected beyond the precision/endpoint limits below.

## Meaningful controls and actual movement

Controls appear only for a real available distinction:

- Luminance/Edges: retain different arrays, even when differences fall below 8-bit display precision; show their maximum numeric difference. Hide the pair if identical.
- Sampled/Rendered: hide when paired positions and count are identical. Retain real movement or an active-prefix count difference. Show moved count, mean, median and maximum displacement in working and displayed pixels. Rendered view links exact initial/current endpoints without enlarging displacements or claiming motion paths.
- Styled/Source RGB: compare actual bytes and visible labeled cells. Hide identical colors or unused changes behind an empty mask. Retain genuine changes with changed-cell count and maximum channel delta.

For the captured photo runs, Mosaic, Glass, Tiles and Low-poly had **zero** moved sites and their site toggle was hidden. Mosaic and Low-poly also had byte-identical source/styled RGB. Glass changed all 350 triples; Tiles changed 578/600. Their color toggles stayed visible. Honeycomb had actual relaxation: **300/300** sites moved, mean **3.23186**, median **2.95737**, maximum **10.04980 working pixels**. Native output displacements and the current CSS display scale determine the displayed metrics. Its site/color comparisons and Lloyd stage remained available. These measurements describe captured runs, not universal preset guarantees; any style can acquire real movement through Relax.

A flat-black browser fixture confirmed all three redundant pairs disappear, including their empty control container. Tests retain tiny nonzero feature/site differences rather than hiding mathematically different data on a visual threshold.

## Whitespace and responsive behavior

The old gap below the closed recovery disclosure was **164 px mobile / 180 px desktop**: Tutorial bottom padding (84/100 px) plus an 80 px footer margin. Footer bottom padding added a further reserve. The Tutorial now uses 20 px after its content and a scoped 24 px footer margin: **44 px** at all seven tested widths. When a result is present, the footer keeps one bottom clearance for the fixed navigation and safe area; empty states use ordinary footer padding. Its link can scroll completely above the bar. Recovery remains accessible. No global theme/layout file was changed.

Typography, palette, dot grid, direct stepper, stable aspect-correct frame, Back to Top, touch behavior and fixed Previous/Next remain. CDF, tables and long math expand in normal document flow. Only the existing stepper and intentional full-size image inspector scroll independently.

## Tests, evidence and scope

- **103 tests passed**, seven files; 16 new focused checks. Coverage includes actual density/CDF, inverse-search bounds and tail, fractional equal-area bins, original arrays, statistical sampling, exact chart vertices, movement metrics, subtle differences, conditional controls, executed-stage ordering and CDF precision collapse. Existing tests still verify zero Lens operations/RNG on Tutorial navigation, exact final pixels and unchanged observed/unobserved Lens outputs for all styles.
- Build and `git diff --check` passed. Browser instrumentation observed **zero Math.random calls** during step/inspection/background changes and unchanged distribution/site/final hashes. Result pixels matched the saved Lens canvas byte for byte.
- Real Chrome visual QA used the built-in sample, the photo, flat input, all five styles and actual Honeycomb motion. Production regressions also passed real SAM inference/restoration, source Blob recovery, refresh, navigation, rapid mobile taps and blocked/quota/corrupt storage.
- Layout checks cover all 35 combinations of portrait/tall/square/landscape/wide images and 360×800, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080. Checks include stable frame/nav bounds, no page overflow, normal expanded math flow and footer clearance.

Evidence: `output/playwright/tutorial-math/` contains before/after spacing, per-step desktop/mobile screenshots, expanded CDF/table views, real moved-site views, identical-control checks, run hashes, quantitative JSON and production regression results. `docs/qa/math/inspection.pw.js` runs through Playwright CLI against an Astro development origin (it imports the read-only diagnostic module to inspect stored records). `regressions.py` reuses existing recovery scripts against a built preview without overwriting prior milestone evidence. `statistical-diagnostic.mjs` reproduces the offline engine check.

Exact existing files changed in this milestone:

1. `src/components/tutorial/ComputationTutorial.astro` — CDF, sampling table/summary, conditional-control notes and scoped footer spacing.
2. `src/lib/trace/tutorial-client.js` — actual-data analysis, conditional choices, graph/table binding and background preference.
3. `src/lib/trace/steps.js` — accurate sampler copy, artifact-specific options and Color-before-Triangles order.
4. `src/lib/trace/presentation.js` — distinct Probability/Seeds explanations.
5. `src/lib/trace/visuals.js` — CDF-derived spatial bins, probability background, exact displacement links.

Added: `src/lib/trace/sampling-inspection.js`, `sampling-inspection.test.js`, this report, four QA source files under `docs/qa/math/`, and the new evidence directory. All Lens algorithms, presets, sliders, workers, theme files, persistence/session code and previous QA artifacts match the task-start hashes. No dependencies changed.

## Genuine limitations and proposed teammate-owned fixes

**Reproducible, unchanged Lens edge cases:**

1. With a leading zero CDF prefix and exact RNG threshold `u=0`, the existing `>=` search can choose a zero-density/masked-out prefix pixel. The prior endpoint test reproduces it. A teammate could adopt a strict upper-bound search (`CDF > u`) with explicit boundary tests; this changes the sampler's equality convention and was not applied here.
2. A positive epsilon density can have a zero effective interval after Float32 CDF storage. The new white-pixel-on-dark fixture reproduces it. Keeping density positive does not guarantee a nonzero stored sampling interval. Tutorial reports the count when present. Both ordinary Mosaic sources above had zero such collapsed pixels. A proposed fix is a higher-precision CDF with explicit final-bound handling, assessed with memory/output regression tests.
3. Float32 subpixel coordinates can round onto the next pixel or image boundary. The trace preserves them. Original chosen indices and thresholds are unavailable, so internal rounding cannot always be reconstructed. Expectations model continuous jitter before that cast. A teammate could retain selected indices or define an explicit coordinate-clamping convention, with output-impact review.

These do not justify fabricating replacement points or quietly changing the Tutorial distribution. No unrelated algorithm change was made. Statistical checks assume reasonably independent uniform RNG draws; they are not a guarantee for every finite PRNG endpoint.

Physical iPhone Safari was unavailable. Mobile QA used Chrome touch/mobile emulation; real Safari gestures, browser chrome and OS eviction remain unverified. The existing LAN configuration is preserved. Verified current URLs: Local **http://localhost:4321/**; Network **http://192.168.10.68:4321/**; local production preview **http://localhost:4339/**. No production deployment occurred.
