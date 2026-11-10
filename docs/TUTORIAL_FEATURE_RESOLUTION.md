# Tutorial feature-resolution investigation

2026-11-10 · `UI_Update` · development-only experiment, disabled by default

## Decision

**Higher analysis resolution recovers genuine visible detail. Keep the official Lens default at 220 for now.** The 440 experiment is a useful opt-in compromise; 660 reveals still finer structure but costs about nine times the working-grid pixels and has substantial statistics/persistence overhead. This task does not authorize a production algorithm change. No commit, push, merge or deployment was performed.

The experiment is a separate Lens execution, not a high-resolution Tutorial overlay over an old result. Its real source pixels drive the shared engine's luminance, Sobel edges, density, CDF, actual samples, partition, colors, region rendering, final compositing and captured trace. Tutorial reads that same experimental trace. Normal Lens source files/algorithms and its saved work remain unchanged.

## Root cause and exact pipeline audit

The controlled input is the repository's `sam_sample2.jpg`, **1920×1280**. Whole-image and genuine SlimSAM-selected workflows were tested. The existing source preprocessing resizes to a **220×147** grid before any luminance/edge calculation. The original prototype's 1024-pixel display canvas and the preceding crop-first refinement could improve presentation, but neither could recover missing measurements.

| Affected view | Actual numerical source | Remaining bottleneck |
| --- | --- | --- |
| Light | Linear-light Rec.709 luminance of the resized source's sRGB bytes, Float32 at 220×147 | Fine photographic variation was averaged away before luminance calculation. Bounded cubic display interpolation improves reconstruction but adds no measurements. |
| Edges | Normalized 3×3 Sobel magnitude of those luminance samples, Float32 at 220×147 | Both source reduction and the Sobel stencil's coarse image-space support broaden responses. Its built-in perpendicular smoothing is part of the operator and must remain. |
| Chances | Actual Float32 CDF search intervals derived from the recorded weighted density and binary mask, 220×147 | Each cell has a constant search-interval probability. A close-up exposes large cells; smoothing them would blur real probabilities/zero boundaries rather than add analysis detail. |

There is **no separate Gaussian blur** in `field.js`. Sobel uses `[1,2,1]` perpendicular smoothing as part of its horizontal/vertical derivative kernels. It was not removed or replaced. Canvas downsampling and Tutorial display interpolation are separate sources of smoothing.

For the actual SAM selection, the fixed output-frame ROI is **x=232, y=115, width=169, height=151** inside the **512×342** result. It includes the entire applied selection plus the existing padding. The same ROI is used across all resolutions and intermediate stages.

| Analysis target | Actual analysis grid | ROI span in measuring cells | Intersected cells, including partial edge cells |
| --- | --- | --- | --- |
| 220 | 220×147 | 72.62×64.90 | 74×66 |
| 440 | 440×293 | 145.23×129.37 | 146×130 |
| 660 | 660×440 | 217.85×194.27 | 218×196 |

The native photograph contains approximately **634×565 source pixels** in this ROI. At 1440×900/DPR 2, the selected card is approximately **524×468 CSS pixels**, backed by **1048×936** pixels. At 390×844/DPR 2 it is approximately **356×318 CSS pixels**, backed by **712×636** pixels. These display dimensions are unchanged between analysis variants. Interpolation and DPR do not increase the counts in the table.

Original orientation is preserved: a portrait source uses the transposed dimensions. The experimental dimension helper caps its long side at `min(target, native long side)`, rounds the short side, and uses no minimum-short-side stretch. Native images smaller than a target are not enlarged for analysis. This deliberately differs from the official Lens's 24-pixel minimum short side for extremely narrow images; the experiment records and explains that distinction.

## Controlled visual comparisons

The columns below share the same original, canonical binary selection, output frame, ROI and display dimensions. The numerical analysis is recomputed from the original at each resolution. Each column has its own complete Lens run and sampled sites.

![Combined selected-area comparison](qa/feature-resolution/figures/sam-combined.png)

- [Light: original crop and 220/440/660 analyses](qa/feature-resolution/figures/sam-light.png)
- [Edges: original crop and 220/440/660 analyses](qa/feature-resolution/figures/sam-edges.png)
- [Chances: original crop and 220/440/660 analyses](qa/feature-resolution/figures/sam-chances.png)
- [Whole-image comparison](qa/feature-resolution/figures/adaptive-combined.png)
- [Nearest versus bounded-cubic display, using the same measured values in each column](qa/feature-resolution/figures/sam-display-methods.png)

The higher-resolution Light maps resolve feather/shading variation lost at 220. Edges resolve finer beak, feather and flower structures with a smaller image-space stencil footprint. Chances contain corresponding finer variations **inside the existing selection**, because those additional measured values actually feed each run's sampler. The outer segmentation boundary remains coarse; the experiment does not invent finer segmentation.

Light uses a fixed `[0,1]` grayscale scale with no contrast enhancement. Edges use the existing independent per-run peak normalization. Chances use each run's actual search intervals divided by that run's full-grid maximum, as in Tutorial. Thus equal colors between resolution columns mean equal fractions of their respective maxima, not equal absolute gradient magnitudes or per-cell probabilities. Neither crop-specific normalization nor display thresholds were introduced.

The display-method comparison holds each actual field fixed. Nearest display exposes the measuring cells; bounded cubic provides the existing smoother continuous-field reconstruction. The additional structures at 440/660 remain visible with either method. The live pipeline retains bounded cubic for continuous Light/Edges and categorical lookup for masks, ownership/colors and exact chance cells. It does not blindly apply nearest-neighbor to every view.

## Mathematical semantics and scale dependence

All computations call the existing shared `createMosaic()` engine and its unchanged functions.

1. **Source preprocessing:** the original is resized directly to each target grid, never from the old 220-pixel image. The Canvas default sRGB resize behavior and white matte for transparency match the existing preprocessing order. Resampling happens before linearization, as in normal Lens; switching to linear-light resampling would be another algorithm change and was not done.
2. **Luminance:** encoded channels are divided by 255 and linearized using the existing sRGB transfer function. `L = 0.2126 Rₗ + 0.7152 Gₗ + 0.0722 Bₗ`, stored as Float32. There is no brightest-pixel luminance normalization. Different source reduction changes the actual input values and their local averages.
3. **Edges:** the same Sobel X/Y kernels are used. `G = hypot(Gx,Gy)` and `E = G / max(1e-8,max G)`; border responses remain zero. At 220/440/660, the nominal three-cell horizontal support is approximately 26.2/13.1/8.7 native image pixels. Keeping a 3×3 operator preserves its discrete definition, but not a fixed physical smoothing radius. A uniform derivative scale factor would cancel in peak normalization; finer structures, different maxima, smaller support and aspect rounding still prevent exact cross-resolution equivalence. No new edge threshold, Gaussian radius, weight or sharpening parameter was invented.
4. **Density:** the original darkness/edge weights remain applied unchanged. Inside the mask, `d = max(1e-6, wᵦ(1-L)+wₑE)`; outside it, density is zero. Existing empty-mask/zero-density fallbacks remain. More cells change the raw density sum. The original normalization already accounts for a uniform grid; no silent weight multiplier is added.
5. **CDF and Chances:** density is accumulated with the same double-precision accumulator into a Float32 CDF. Tutorial uses effective search intervals, including existing rounding effects and the last-bin tail to 1. Finer grids have smaller per-cell masses and can change Float32 interval rounding. The experimental map is the actual sampler input, not an attractive re-rendering of the old map.
6. **Samples:** the same explicit test PRNG seed, **75319**, supplies the shared sampler at every resolution. This keeps the uniform random stream controlled; it does not force point coordinates to agree when the CDF changes. Replaying `sampleSeeds` with each run's CDF and that stream reproduces the recorded point arrays exactly. A finite sample is not expected to equal the probability map's expected counts.
7. **Selection and coordinates:** the original applied binary mask is reprojected by categorical nearest-cell lookup in normalized image coordinates. Prompts/object masks use the corresponding coordinate transforms. There are no intermediate soft mask categories. Grid rounding can move a discretized boundary by less than one new cell; the canonical selection itself is not recomputed. All variants use the original output frame and fixed presentation ROI.
8. **Rendering/history:** requested point count, applied weights and effective style are read from the saved input. Each variant is a fresh full sample, with no relaxation, Grow prefix or point/prompt decorations. This is stated in the lab. It isolates resolution rather than replaying an old stochastic/motion history. Each actual engine-rendered region is composited over the same original background and captured with its own run/frame identity. It is not claimed to be the original normal Lens result.

### SAM limitation is separate

Normal SAM encoding is capped at 1024 pixels on the long side (1024×683 for this photo). The installed processor post-processes model masks to the encoded image dimensions before the app converts them categorically to its working grid. Only the **applied 220×147 binary selection** is retained in the saved input used by this experiment. The lab preserves that selection instead of rerunning SAM or fabricating finer boundaries. Increasing feature resolution therefore helps interior image analysis, not model accuracy or segmentation detail. The processor's own lower-resolution predictions and postprocessing are a separate limitation.

## Experimental implementation and isolation

The route `/dev/feature-resolution` is injected **only** when the Astro command is `dev` and `VOROLENS_FEATURE_RESOLUTION_EXPERIMENT=1`. It is outside `src/pages`; production builds omit the page and both experimental workers, even when that environment variable is set for a build. Ordinary Lens remains at 220 even on a flagged dev server.

The lab reads a valid normal checkpoint as its controlled input, verifies/reopens the native source, and stops with an explanation if the original cannot be verified. Its preprocessing runs once per requested target, and the full engine run/statistics execute in a worker. Only requested variants are computed. A three-entry target cache retains complete runs for the fixed source/checksum/parameters, so Tutorial navigation and display changes never rerun analysis or sampling. A changed saved input invalidates the experiment's input checksum on reopening.

Experimental persistence uses its own **`vorolens-feature-resolution` IndexedDB database**, no legacy fallback, and its own Tutorial-view key. Normal `vorolens-workspace`/legacy checkpoints are neither replaced nor cleared. Checkpoint hashing, validation and IDB work execute in a separate experiment-only worker. The normal persistence path is unchanged. Returning from bfcache reloads the dev lab and its last successful experimental checkpoint after its workers were released.

The existing trace version 1 / checkpoint schema 2 remains backward-compatible. Experimental traces add **`analysis.version=1`**, kind, target, actual grid, native dimensions, input checksum, seed, canonical mask-grid dimensions, fixed ROI and definition/history notes. Validation checks actual dimensions/native bounds and rejects unsupported/mixed provenance. Cached derived Tutorial statistics carry their own version, grid, run/frame IDs; cached probabilities must exactly equal the current trace's effective CDF intervals. The record checksum covers this data. Normal and experimental namespaces reject each other's trace type.

The Tutorial reuses the worker-prepared statistics instead of sorting large fields again on the UI thread. The stepper receives existing population/evidence rather than recomputing them just to obtain labels. Cached-run reselection recaptures the same frame with a fresh activation timestamp so atomic checkpoint ordering retains the selected variant. No new sampling occurs during this operation.

The crop-first display renderer and its **32 MiB image cache** are preserved. New runs invalidate the active display scope; repeated step/mode views reuse assets. The added analysis cache consists of at most three complete experimental runs, separate from that image-cache budget. UI changes are restricted to the dev lab, necessary experimental provenance wording, and reuse of precomputed data; ordinary Tutorial structure and other stages are not redesigned.

## Performance results

Measurements below are a single controlled Chromium series on the same host, with normal JIT/GPU warm-up differences rather than statistically sampled medians. Mobile results use a 390×844 viewport on that host, not physical-phone CPU throttling or Safari. Source preprocessing, feature extraction, density/CDF, sampling, partition and rendering are measured separately. `Lens core` includes feature extraction through trace capture/compositing. Worker statistics and checkpoint persistence are additional costs. First activation includes the full wait through persistence; it is not a cached step-switch measurement.

| Mode | Grid | Preprocess ms | L+E ms | Density/CDF ms | Sampling ms | Partition ms | Render ms | Lens core ms | Worker statistics ms | First activation ms | Snapshot MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| adaptive | 220×147 | 0.7 | 4.9 | 1.2 | 0.4 | 5.7 | 12.6 | 28.9 | 73.6 | 204.1 | 2.99 |
| adaptive | 440×293 | 14.0 | 13.7 | 1.4 | 0.3 | 13.6 | 12.4 | 46.0 | 201.8 | 506.7 | 5.57 |
| adaptive | 660×440 | 15.4 | 24.3 | 1.1 | 0.2 | 26.3 | 10.8 | 67.2 | 366.2 | 819.5 | 9.88 |
| sam | 220×147 | 0.6 | 5.0 | 1.6 | 0.4 | 1.9 | 40.3 | 53.9 | 55.2 | 349.7 | 3.72 |
| sam | 440×293 | 12.2 | 11.7 | 1.2 | 0.2 | 4.3 | 35.6 | 59.2 | 160.9 | 498.6 | 6.48 |
| sam | 660×440 | 12.2 | 23.1 | 1.2 | 0.2 | 7.3 | 36.9 | 75.3 | 317.7 | 888.3 | 11.10 |

| Mobile-sized mode | Target | Lens core ms | Worker statistics ms | UI presentation ms | Complete activation ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| adaptive | 220 | 27.6 | 49.6 | 12.1 | 361.8 |
| adaptive | 440 | 36.5 | 170.5 | 25.2 | 394.2 |
| adaptive | 660 | 66.7 | 371.8 | 49.5 | 823.0 |
| sam | 220 | 44.8 | 45.2 | 19.9 | 420.9 |
| sam | 440 | 52.4 | 124.4 | 49.7 | 416.2 |
| sam | 660 | 77.0 | 269.9 | 94.7 | 827.4 |

Raw per-stage values: [performance.csv](qa/feature-resolution/performance.csv). Snapshot size counts typed arrays/Blob payloads; it is not an OS/GPU memory measurement. Main canvases, a decoded original, worker heaps, clone/validation temporaries and figure canvases require additional memory. Caching all three runs is roughly 18.4 MiB for whole-image data and 21.3 MiB for selected data in this input, plus the image cache and those other costs. The 64 MiB snapshot limit remains enforced per checkpoint.

Feature extraction grows materially, and derived Tutorial statistics are more expensive than the engine itself at 660. Moving statistics and checkpoint work off-thread protects responsiveness but does not remove their elapsed cost. First-run persistence can take hundreds of milliseconds; 660 selected UI presentation also measured around 95–111 ms. High resolution is therefore an explicit experiment with progress/busy feedback, not a claim of instant mobile computation. Cached step switching reuses the existing trace and image assets. The full matrix stayed within the 32 MiB display-cache limit and completed without browser errors or instability, but this is not proof of safety on low-memory physical phones.

## Validation

- **270 automated tests passed across 20 files**, including all 256 tests present before this task. New tests cover route gating, native/aspect bounds, binary reprojection, corresponding full runs at all targets, replayed CDF sampling, actual engine-region pixels, immutable input, schema/ROI/cache mismatch rejection, normal versus experimental explanatory copy and checkpoint namespace isolation.
- Production build passed **with the experimental environment flag set**. No experiment page or experimental compute/checkpoint worker was emitted. LAN configuration was preserved.
- `git diff --check` passed.
- Main browser matrix: **206 assertions / 180 map observations**, 220/440/660, whole-image and genuine SAM input, Light/Edges/Chances, light/dark themes, at **390×844, 430×932, 768×1024, 1440×900 and 1920×1080**. It checks run/grid identity, layout, compact sticky header, natural page flow, navigation clearance and cache limits. Actual screenshots and comparison downloads were captured.
- Every experimental run recomputed density/CDF from its recorded feature arrays identically; replaying the sampler reproduced its stored points, and the displayed experimental Lens canvas matched its final RGBA bytes.
- Normal Lens checkpoints remained byte-checksum-identical through all experiments and experimental refresh. Returning to normal Lens restored its original 220 grid and exact saved final pixels. Experimental refresh restored its own selected resolution/frame. Tutorial/display navigation used zero Math.random calls.
- Gate checks passed: disabled dev and production routes return 404; flagged dev exposes the route; normal Lens on the flagged server still uses baseline resolution with no experimental provenance.
- The existing ordinary production browser suite passed **64 assertions / 28 views**, including themes, DPR 1 / mobile DPR 3, keyboard/touch controls, math preference and saved-result refresh.
- Pixel-level mobile checks passed **10 assertions / 9 maps**, with **zero differing bytes** between each actual Light/Edges/Chances canvas and its matching recorded field at all three resolutions. Unobscured close-up screenshots and raw results are in the local artifact folder alongside the matrix.

QA used newly created nonpersistent BrowserContexts only. Existing browser profiles and saved user work were not opened or cleared. Viewport emulation is not real-device Safari testing. Performance-observer records from the matrix also include deliberate integrity-check work; they should not be interpreted as isolated user-facing frame latency. The per-stage/activation timers above are the focused measurements.

### Artifacts and reproduction

Curated figures are in `docs/qa/feature-resolution/figures/`. Real browser screenshots, pixel-check output, provenance checks and raw matrices are in the ignored local directory `output/playwright/feature-resolution/` (`after.json`, `pixels.json`, `gates.json`, viewport/theme PNGs). Full screenshot sets are reproducible with:

```sh
VOROLENS_FEATURE_RESOLUTION_EXPERIMENT=1 npm run dev -- --port 4345
python3 docs/qa/feature-resolution/run.py --url=http://localhost:4345
python3 docs/qa/feature-resolution/run.py --check=pixels --url=http://localhost:4345
```

For manual use, first make/save a Lens result at **http://localhost:4345/**, then open **http://localhost:4345/dev/feature-resolution** in the same browser. Browser origins include the port: work saved on another port is intentionally not imported automatically. The lab needs a verified original to compute genuinely new measurements. The flag is process-local, never enabled by default, and never enables a production route.

## Files changed by this task

- `astro.config.mjs`: add the disabled dev-route integration; existing host/build behavior preserved.
- `src/experiments/integration.mjs`, `FeatureResolution.astro`, `lab-client.js`: flag gate, isolated experimental Lens/Tutorial page, controls, cache, provenance and figure generation.
- `src/experiments/compute-run.js`, `feature-resolution.worker.js`: actual shared-engine runs and off-thread derived statistics.
- `src/experiments/checkpoint-client.js`, `checkpoint.worker.js`: off-thread, isolated experiment checkpointing.
- `src/lib/trace/resolution-provenance.js`: dimensions, categorical mask coordinates and versioned resolution/cache validation.
- `src/lib/trace/checkpoint-store.js`: optional database/legacy settings; old defaults preserved.
- `src/lib/trace/session.js`: dev-document store registration, namespace guard and separate experimental view key; normal path preserved.
- `src/lib/trace/recovery-record.js`: validate optional resolution provenance/cached interval data while accepting existing records.
- `src/lib/trace/exhibition-view.js`: fixed experimental ROI across related stages.
- `src/lib/trace/tutorial-client.js`: reuse matching experimental statistics and existing stepper evidence; keep prior image-clarity work.
- `src/lib/trace/education.js`: conditional experimental source/mask wording, with normal Lens explanations unchanged.
- `src/experiments/feature-resolution.test.js`: fourteen new test cases.
- `docs/qa/feature-resolution/`: browser/pixel/gate scripts, curated figures and performance CSV.
- `docs/TUTORIAL_FEATURE_RESOLUTION.md`: this report.

The baseline snapshot confirms no missing pre-existing files and unchanged `HEAD`/`main`. Earlier uncommitted image-clarity work was retained. Normal Lens components, SAM worker, core field/sampling/partition/render/motion algorithms, slider mappings and teammate theme files were not modified.

## Recommendation and remaining limits

**Keep 220 as the official default.** It remains the compatible, lowest-cost path. Keep **440 available in the explicit dev experiment**: it provides clearly useful additional detail at about four times the grid pixels. Keep **660 as an optional diagnostic comparison**, with its larger statistics, persistence and memory costs clearly visible.

A future production change should require separate authorization and physical-phone/Safari testing, a product decision about Sobel's image-space footprint, adaptive native/memory caps, and further profiling of analysis/statistics/persistence costs. The current experiment demonstrates feasibility and genuine detail; it does not establish a universal production/mobile default. It preserves the official output and records the different numerical result honestly.

The final render still uses the existing 512-long-side output frame so other Tutorial images/geometry are not redesigned. Segmentation stays at the canonical saved-mask detail. Missing originals cannot support higher analysis; finer categorical rendering is not finer segmentation; interpolation is not additional measurement. No artificial sharpening, new edge detector, changed density weights, fabricated geometry, or cross-run probability/point mixing was used.
