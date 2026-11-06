# Chances → Points correspondence audit

Date: 2026-11-05. Branch: `feat/learn-tutorial`. Focused milestone only; no commit, push, merge or deployment.

## Finding and limits

**Verified: Case A for the recorded initial choices; Case B for the old comparison between stages.** The Chances map reads the actual recorded sampling CDF. The original 300-point draw is statistically consistent with it. The former primary Points view combined the original draw (gray) and current Honeycomb positions (gold). All 300 had moved, so it displayed two sets of locations while saying “300 placed · 300 active.” Those later positions should not be interpreted as another draw from the initial chances.

**No Case C was found.** The original and current coordinates are different stages of the same run and realization, not unrelated samples or stale buffers. The new primary overlay uses only the exact recorded initial choices. The actual current positions remain available in the conditional advanced comparison and in subsequent geometry steps.

**A separate Case D boundary defect is verified in the existing sampler:** at an exact threshold of zero, its `first CDF >= threshold` search can return a masked-out zero prefix. Positive density can also disappear into Float32 CDF plateaus, and Float32 site coordinates can round onto boundaries. These limitations predate this change; Lens mathematics was left untouched. None explains the ordinary sky population in the reproduced run.

The attachment contained no screenshot, original mask, random thresholds or run checkpoint. Therefore an identical historical run cannot be reproduced or certified. This audit uses the existing mountain/sky sample `public/samples/sam_sample0.jpg` (“sample 1”), selecting the sky. The sky selection is an explicit reproduction assumption, not proof of what the original visitor selected. No different photo was silently substituted. Physical-device Safari behavior and visitor comprehension remain unverified.

## Reproduced computation

| Property | Recorded value |
| --- | --- |
| Mode / style | Selected area / Honeycomb |
| Original sample dimensions | 4460 × 2973 |
| Working / output dimensions | 220 × 147 / 512 × 342 |
| Applied weights / count | darkness 0.30, edges 0.20, 300 points |
| Slider mapping | Preset assigns those same values directly; no additional mapping |
| Selection | Actual SAM mask, one object, single-select, generation 3 |
| Working-coordinate prompt | (110.48212338977018, 29.899960143483458) |
| Mask pixels | 17,193 of 32,340 (53.1633%) |
| Source ID | `image-mw4cse3p-8` |
| Mask ID | `image-mw4cse3p-8:mask:a38c8520` |
| Run / realization | `run-mw4cslxs-15` / `sites-mw4cslxs-16` |
| Captured frame | `run-mw4cslxs-15:202` |
| Original / current prefix | 300 / 300; all inside the recorded mask |
| Relaxation | 4 completed iterations plus a pending target set; current positions preserved exactly |
| Movement | 300 paired positions changed; mean 2.9762 working pixels, max 8.8134 |
| Common intermediate rectangle | x=0, y=0, width=512, height=287 |

The reproduction clicks at approximately 50% across and 20% down the visible sample, selects Honeycomb, lets its real Breathe animation run briefly, stops it, and enters Tutorial. It does not seed or replace the actual browser draw. The resulting exact arrays and mask are saved in `output/playwright/tutorial-correspondence/reproduction.json`. The replay script creates a new run and will naturally produce different IDs/points; it cannot recreate the unrecorded original random thresholds.

## Verified source pipeline

1. `SamMosaicDemo.astro` loads and decodes the actual photo, paints its working canvas and sends image/prompt data to SAM. The resolved object mask is combined into the working-grid mask. Features are computed across the full working image, before masking. The decoded photo supplies the full-image background.
2. `voronoi/field.js` linearizes sRGB channels, computes Rec.709 luminance `L = .2126 R + .7152 G + .0722 B`, and computes Sobel magnitude divided by the full-image maximum (floor `1e-8`); border edges are zero.
3. Density is `max(1e-6, wb*(1-L) + we*E)` on eligible pixels and zero outside the nonempty mask. Density is stored as Float32. Empty-mask fallback is uniform over the whole image, while the empty rendering mask still leaves the photograph unchanged. This fallback is not a uniform/adaptive mixture.
4. Density is accumulated into a row-major Float32 CDF. There is a small difference between the double sum of pre-storage density and the stored Float32 density; the audit uses the actual CDF rather than assuming ideal normalized density is exact.
5. `voronoi/sampling.js` samples all N points with replacement from this single CDF. Each uses one random threshold and two independent uniform subpixel jitters. No points are reserved for global uniform coverage; no duplicate-removal or post-sampling mask eligibility/filter pass exists. SAM changes eligible density locations, not the sampling method. Honeycomb sets weights/count/style and starts Breathe; it uses the same sampler.
6. `voronoi/index.js` saves owned copies of the initial coordinates in `trace.sampledSites`. Rendering uses the actual `s.seedX/Y` and first `grid.next.length` entries. Grow activates an array prefix; it is not a mask filtering stage.
7. `motion.js` changes the current coordinates through actual Lloyd targets. `lloyd.js` averages integer working-grid locations assigned to a site **without density weighting**, retaining empty cells and attempting a bounded square-ring correction for targets outside a mask. Relaxation can make spacing more even and does not preserve the initial sampling density. A pending frame can be between start and target; no complete extra iteration or motion path is invented.
8. Rendering uses Euclidean nearest-site ownership at output-pixel centers, current-site source colors, the real Honeycomb palette/borders, and the actual mask. Outside pixels in the effect layer are transparent. The complete captured Lens composition supplies Tutorial’s final bytes. Tutorial does not recompute these operations.

An offline reconstruction of luminance, edges, density **and the complete CDF** using the captured source pixels and mask matched every stored value exactly. This checks the actual weights and mask through the real source functions, not labels alone.

## Meaning of the map and coordinate checks

The map is **per-working-pixel CDF search-interval probability**, not a raw feature, expected count, spatial-bin chart, or density-weight mixture. Under continuous-uniform thresholds its interval length is `clamp(CDF[i],0,1) - previous`; the last binary-search pixel also receives any tail below 1. In the reproduction the intervals sum to 1; outside-mask mass and observed original sites are both zero; no positive density interval collapsed.

Color uses `v = p / maximum(p)` with one full-frame maximum, unchanged by the selected-area crop. It is an independently scaled display of probabilities, not a calibrated count per region. Positive values interpolate pale blue → blue → gold; exact zero is now neutral gray. Gold represents a greater per-location chance; the total chance of a region is the sum over its many locations. The maximum in this run is `0.00013172626495361328`.

Chances and primary Points call the same renderer with the same trace/CDF and palette. Primary Points adds white, dark-outlined dots at `sampledSites.x/y`, never current Lloyd coordinates or a new draw. The single comparison switch changes only the background between that map and the captured photo. Moving from Chances to Points selects the map so the relationship is visible immediately; saved view preferences still restore on refresh.

Both steps use the same full-output frame and then copy the identical integer crop. Working point `(x,y)` maps to `(x*outputWidth/W, y*outputHeight/H)` and then subtracts the crop origin. Map pixels use the matching full-image working-cell lookup at output pixel centers. No rotation, mirroring, crop resampling or crop-specific normalization occurs. First image/selection outline and final result remain complete-frame views. All mask components determine the same padded intermediate ROI; cropping does not enter sampling or rendering mathematics.

## Quantitative evidence

All counts below use the **actual initial 300 coordinates**. “After movement” is separately labeled and is not tested as a fresh sample from the initial map. Color groups are precisely defined relative to the full-frame maximum; they are not handpicked semantic objects.

| Region | Image area | Probability mass | Expected initial count | Observed initial | After movement |
| --- | ---: | ---: | ---: | ---: | ---: |
| Zero probability | 46.8367% | 0% | 0 | 0 | 0 |
| Blue side: `0 < p < 0.5*max` | 48.1385% | 88.4363% | 265.31 | 265 | 269 |
| Higher side: `p >= 0.5*max` | 5.0247% | 11.5637% | 34.69 | 35 | 31 |
| Entire actual mask | 53.1633% | 100% | 300 | 300 | 300 |

The blue side occupies 15,568 working pixels, versus 1,625 on the higher side. Mean per-pixel probability is about 0.00005681 versus 0.00007116. Thus higher-side locations are individually more likely, while the much larger blue area carries most of the total chance. Many blue sky points are expected in **this reproduction**. The brightest small boundary features do not imply that most points should land there. The highest-probability quarter of all pixels carries 51.0413% of the mass: 153.12 expected versus 166 observed.

The 16 full-frame bins are exactly equal area (6.25% each). Probability is integrated over pixel/bin overlap, including uniform subpixel jitter, rather than assigning an odd-sized boundary pixel wholly to one bin. Independent draws with replacement make `E[count] = N * bin mass` valid under the stated continuous-uniform model. Float32 coordinate rounding and finite-RNG endpoints are separately acknowledged boundary approximations.

| Bin, left→right then top→bottom | Probability | Expected | Observed | Mass / area |
| --- | ---: | ---: | ---: | ---: |
| 1 | 11.434% | 34.30 | 34 | 1.829 |
| 2 | 12.130% | 36.39 | 47 | 1.941 |
| 3 | 12.341% | 37.02 | 36 | 1.974 |
| 4 | 12.168% | 36.51 | 32 | 1.947 |
| 5 | 10.449% | 31.35 | 37 | 1.672 |
| 6 | 10.485% | 31.46 | 27 | 1.678 |
| 7 | 10.730% | 32.19 | 22 | 1.717 |
| 8 | 10.930% | 32.79 | 37 | 1.749 |
| 9 | 0.887% | 2.66 | 3 | 0.142 |
| 10 | 2.107% | 6.32 | 6 | 0.337 |
| 11 | 2.463% | 7.39 | 9 | 0.394 |
| 12 | 3.876% | 11.63 | 10 | 0.620 |
| 13–16, each | 0% | 0 | 0 | 0 |

A Monte Carlo Pearson diagnostic handles small expected bin counts without relying on a chi-square approximation: statistic 9.73637; 5,000 separate N=300 draws from the same recorded CDF and real sampler; corrected estimated p-value **0.55789**. It supplies no evidence against this distribution; it is not proof that every possible run is correct.

A separate fixed-seed 60,000-point diagnostic study passed a simultaneous 16-bin Hoeffding tolerance of 0.0120004 at alpha `1e-6`; maximum observed fraction error was 0.00282956. The PRNG is an explicit deterministic LCG for repeatability, not a replacement for Lens randomness or a proof of RNG quality. Both diagnostics are offline only; none of their points enters Tutorial. Exact statistics, separate-study bins and reconstruction results are in `analysis.json`; `analyze.mjs` reruns them using the saved actual-run arrays.

## Visitor experience and exact copy

Both stages remain because they show distinct real operations: likelihood, then the recorded choice. Primary Points no longer mixes two temporal sets of coordinates. Advanced sampled/current controls appear only for genuine coordinate or count differences. Opening the current-position comparison changes its explanation to identify current Lens positions and exact endpoint links.

Chances title: **Where are points more likely?**

> Gold means a higher chance at that location; blue means a lower chance. Gray locations receive no share of the chance. These chances come from your selected shape.

The final sentence appears only for selected-area computations. Empty-mask copy instead says: “Without a selected area, points have an equal chance across the photo. The photo itself stays unchanged.”

> A large blue area can still receive many points: it contains many possible locations.

> Next, see the points chosen using these chances.

Points title: **Where did the points land?**

> Here are the 300 points the computer actually chose using these chances. The white dots mark their exact locations.

300 is read from the actual original array. The one switch says **Show points on photo** / **Show points on chances**. The legend says **Points actually chosen**.

When movement is recorded:

> These are the points before they move. Settling shows how their positions change.

Without movement:

> A random choice will not match the map perfectly.

No “300 placed · 300 active” or “all active” primary status remains. A partial prefix gets a real count and an actual cause: for example, the tested Grow state says “10 of the 500 points are being used while the picture grows.” A partial frame without Grow metadata says “in this saved picture.” Missing original coordinates are explicitly identified, not fabricated. Geometry copy now refers to points in the Lens result rather than incorrectly equating later coordinates to the initial overlay.

Explore the math retains the actual density formula, Float32 CDF/search/jitter details, expected/observed table, measured counts, conditional coordinate comparison, full-image analysis/mask explanation, provenance and boundary caveats. No decorative or hypothetical probability chart was added.

## Validation and preserved state

- `npm test`: **124 tests pass across 9 files**. Five focused new tests cover actual CDF/map correspondence, zero-vs-positive colors, exact initial coordinates after real Honeycomb relaxation, shared frame/projection, mask/count behavior, fixed-seed distribution, no RNG or mutation, final byte equality, and the existing zero-threshold defect. Existing engine, trace, recovery, conditional-control, statistical and ROI tests remain passing. The existing Grow expectation was updated to assert the new real-count explanation.
- `npm run build`: passes. Production preview only; no deployment.
- Real sky run: **66 browser checks**, with screenshots at **390×844, 430×932, 768×1024, 1440×900, 1920×1080**. Checks include exact probability and point crop pixels, all 300 exact initial coordinates, same actual run/frame, identical frame placement/scale/ROI, no page overflow or clipped explanation boxes, no nested explanatory scrolling, accessible fixed Previous/Next, comparison touch action, advanced conditional controls, redundant-count removal, zero RNG calls, exact final bytes, unchanged hashes, and refresh restoration.
- Additional first/final browser checks at 390 and 1440 confirm exact complete-image bytes and an outline only on the original view; screenshots and `framing.json` are saved.
- Production-preview regressions: upload/persistence/navigation/history/background/refresh and editable restoration; touch/mobile emulation; 12 recovery/failure checks; real SAM mask refresh/return/model reload/editing; 35 image-shape/viewport layout combinations. All pass. Physical iPhone/Safari was not available; Chromium touch emulation retained scale 1, 44px navigation targets, ordinary double-tap navigation without reload/reset, and pinch zoom permission.
- LAN dev behavior is preserved: existing IPv4 server listens on `0.0.0.0:4321`; the browser audit used `http://192.168.10.68:4321/`. `package.json` and server configuration were not changed in this milestone. The separate pre-existing IPv6 server was not interrupted.
- Before/after sky-run FNV evidence: source `d83476ff`, mask `a38c8520`, CDF `1a14eb96`, initial X/Y `b4c76db5` / `fee46f19`, current X/Y `b94077c1` / `e769be04`, final `93595d5`. All were identical after interaction and refresh. Source-level SHA-256 comparison with the pre-task baseline confirms all pre-existing files outside the listed six modified files are unchanged; no existing file was removed. All Lens algorithms, presets, sliders, SAM worker, theme and recovery files are unchanged from that baseline.

## Exact changed files and evidence

Modified existing files in this milestone:

- `src/components/tutorial/ComputationTutorial.astro` — one primary comparison switch and chosen-point legend.
- `src/lib/trace/tutorial-client.js` — initial-only primary overlay, shared probability background, conditional current-position wording, meaningful count visibility and same-run preference behavior.
- `src/lib/trace/visuals.js` — shared chance coloring and white initial-choice dots.
- `src/lib/trace/steps.js` — accurate plain-language stage text and detailed map semantics.
- `src/lib/trace/presentation.js` — area/randomness/movement explanations; real partial-count status.
- `src/lib/trace/exhibition.test.js` — updated Grow copy assertion, retaining actual count/cause verification.

Added:

- `src/lib/trace/chance-map.js` — pure full-frame color scale, including separate zero color.
- `src/lib/trace/correspondence.test.js` — five focused correctness tests.
- This report.
- `docs/qa/correspondence/reproduce.pw.js`, `analyze.mjs`, `browser.pw.js`, `framing.pw.js`, `regressions.py` — reproducible audit/QA scripts. Regression runner adapts the existing recovery scripts without modifying them.
- `output/playwright/tutorial-correspondence/` — actual-run arrays, analysis/browser JSON, before/after screenshots, production recovery reports and screenshots.

Useful visual evidence: `probability-1440.png`, `sites-1440.png`, `photo-1440.png`, `probability-390.png`, `sites-390.png`, plus each stage at the other three requested sizes. `before-probability-1440.png` and `before-sites-1440.png` preserve the prior presentation of the **same run**.

## Remaining mathematics work, deliberately not implemented

`voronoi/sampling.js` uses `< r` in its binary search, so `r=0` can select a zero-probability prefix. A suggested teammate-reviewed correction is the inverse-CDF convention “first CDF strictly greater than r,” paired with explicit endpoint handling. A higher-precision cumulative array and consistent stored-density normalization would reduce interval collapse; final normalization should preserve trailing mask zeros rather than assigning rounding residue to an arbitrary outside pixel. Float32 coordinate rounding also needs consideration if exact mask membership at boundaries is required. These are separate Lens-math decisions requiring their own focused validation; this milestone only records and tests the existing behavior.

The original screenshot’s exact selection/random outcome remains unresolved because it was not supplied. Algorithm behavior, this run’s data correspondence and rendering preservation are verified as described above. The explanation of the historical screenshot remains an interpretation consistent with those findings, not an assertion that its unavailable mask was identical.
