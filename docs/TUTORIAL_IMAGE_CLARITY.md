# Tutorial image clarity pipeline

Implemented on `UI_Update`, 2026-11-10. No commit, push, merge or deployment was performed. HEAD/main are unchanged from the initial snapshot. Lens components, workers, computation/capture modules, sliders, persisted record formats, mathematical explanations and theme code were not edited.

## Findings and source audit

Lens computes on a working grid whose long side is 220 px (short side is aspect-dependent, minimum 24), and records a rendered result whose long side is 512 px. The test photo is 1920×1280; its working grid is 220×147 and its captured output is 512×342. These are separate resolutions, not interchangeable sources of information.

Previously, `loadDisplayPhoto()` resized the whole original to a fixed 1024×684 canvas before any crop. `drawTrace()` built most intermediate views in that full-frame canvas. `drawPresentation()` then copied an integer crop from that already-resized bitmap. CSS enlarged the crop again, including on high-DPR screens. Maps were first quantized/colorized at the working-grid resolution and smoothed into that full-frame bitmap; a small crop magnified the blur. Assets were redrawn on every visit, inspection change, resize and math toggle.

The real SAM test selected the hummingbird in `sam_sample2.jpg`. The output-coordinate crop was `(232,115,169,151)`. Its old intermediate bitmap was **338×302**, enlarged to approximately **524×468 CSS px**, requiring about **1048×936 device pixels** at DPR 2. The native photo contains approximately **634×565 source pixels in that crop**, nearly twice the old crop's linear detail. Light/Edges/Chances contain only about 73×65 measuring cells within it; enlarging a bitmap cannot add measurements to those arrays.

| View | Recorded source and native dimensions in test | Previous scaling/interpolation | Current display source and rule |
| --- | --- | --- | --- |
| Original | Uploaded source Blob / same-origin saved source URL, 1920×1280; fallback `t.original` 512×342 | Whole source resized to 1024×684, then full-frame canvas/CSS scaling | Verified native photo → source crop → one high-quality resize to card backing dimensions |
| Selection | Same original; exact `selection.mask`, 220×147 | Photo/map full-frame 1024×684; categorical mask overlay from 512×342; copy 338×302 focus crop; browser enlargement | Native photo cropped first; exact categorical mask sampled directly into 1048×936 display; mask outline rasterized from recorded boundary at display DPR |
| Light / Edges | Recorded `features.luminance` / `features.edges`, Float32 arrays at 220×147 | 8-bit grayscale first, smooth full-frame enlargement to 1024×684, crop, then CSS enlargement | Bounded cubic scalar-field reconstruction directly over the requested global crop into the final backing store; grayscale quantized once at output |
| Chances | Effective recorded CDF search intervals, 220×147, with the full-grid maximum | Colorized working-grid pixels smoothed to full-frame 1024×684, cropped and enlarged, blurring zero/mask boundaries | Exact piecewise-constant cell colors directly at final crop resolution; nearest categorical lookup, no interpolation of probabilities or local renormalization |
| Points / settling | Native source or same recorded chance field; recorded current/initial sites and movement endpoints | Full-frame background plus vector dots/lines at fixed 2× scale, then crop/enlarge | Direct crop background plus recorded vectors rasterized at final DPR; same shared Lens point helper, screen-scaled marker radius and stroke width |
| Regions | Native photo; recorded `geometry.labels`, 512×342 | Raster boundary overlay in fixed full-frame buffer, then crop/enlarge | Native photo crop; vector segments along the exact recorded label transitions; current point overlays at display resolution |
| Colors | Recorded labels, 512×342; recorded source/styled RGB per region | Whole categorical overlay enlarged, copied and enlarged again | Direct categorical lookup into the crop, retaining region colors and hard boundaries |
| Triangle connections | Recorded `t.final`, 512×342; recorded triangle indices/points | Render at output resolution, then crop/enlarge | One resize of the recorded artwork crop plus vector connections from existing indices/points, without triangulation |
| Selected effect | Recorded `t.region` RGBA, 512×342 | Copy output crop and enlarge in CSS | Direct crop with nearest categorical resampling to preserve the recorded transparent boundaries |
| Result | Exact recorded `t.final` RGBA, 512×342 | 512×342 canvas scaled by CSS | One high-quality resize from the recorded final artifact to the required backing store; never recompute or replace the Lens result |

Original and Result remain full-image views. All intermediate stages use the existing `resultView().focus` rectangle for selected-area results and the full rectangle for whole-image/empty-selection cases. Aspect mapping follows the Lens output frame, including its independent horizontal/vertical scale for unusually shaped sources. No crop enters computation or probability normalization.

## Implementation

`display-assets.js` is the new active Tutorial display renderer. It draws the source rectangle directly from the decoded native photo into the final destination canvas, instead of creating a downscaled whole-photo preview and cropping that. Recorded backgrounds remain visible while the native image loads. The native image is decoded only when a photographic step needs it; opening a saved map/result step does not eagerly decode an unused photo.

`loadDisplaySource()` checks that the original reproduces the recorded working-grid RGBA, including Lens's white matte for transparent inputs. A changed, missing or unusable source falls back to the recorded image instead of substituting a different photo. Its asynchronous request guard prevents an earlier decode from replacing a newer result. The legacy display functions remain available to existing audits/tests and for same-trace comparison; the live client now uses the new renderer.

Continuous Light/Edges displays interpolate the **recorded float measurements**, with values clamped to adjacent measurements to prevent ringing or invented extrema. They do not recompute luminance or Sobel edges at a different resolution, because that would change which measurements the explanation describes. Their caption states the recorded measuring-grid dimensions. Chances remain discrete because those stored intervals are the locations actually searched by the sampler; zero intervals stay gray. Mask/region/color lookup uses exact categorical membership. Boundaries, points, settling endpoints and triangle topology come from captured state only.

The existing enlarged-image dialog now requests its own larger crop asset instead of copying the card bitmap. In the selected Edges check it produced **1532×1369**, compared with the card's **1048×936** backing store. The old forced `image-rendering: pixelated` style was removed from the zoom canvas; the renderer already applies the appropriate rule for each layer.

No sampling, feature calculation, geometry calculation or color-style transformation runs when navigating Tutorial or opening an inspection view. Existing navigation, math preference, reading anchoring, selection frame and layout rules remain.

## Cache and performance

- Assets are generated only for the current card or explicitly opened zoom. No full set of steps/inspection variants is generated eagerly; no adjacent preloading is needed for the measured generation cost.
- A **32 MiB LRU canvas cache** keys by result/run/frame/source/selection identity, step, feature, inspection modes, background, crop, backing dimensions/DPR, effective overlay palette and source-decode version.
- Backing stores follow actual card width and DPR, capped at DPR 2, 2048 px on the long edge, and approximately 2 megapixels per asset. Cached byte counts enforce the memory budget independently of rounding.
- Repeated views are reused. A new frame/source invalidates the old scope; an arriving native photo replaces fallback assets. Eviction and route cleanup explicitly release cached canvas backing stores. Main/zoom canvases and one native decoded photo are additional to the cache budget.
- Resize/theme updates are coalesced with `requestAnimationFrame`; there are no fixed layout delays. Theme cache identity follows the effective drawing palette, allowing reuse when image pixels are identical in both themes.

Final full-matrix measurements in Chromium: whole-image fresh asset generation peaked at **37.1 ms**, selected-area generation at **45.9 ms**. A separate proof run peaked at roughly **54 ms**. Ten repeated cached feature-step updates took **1.9–2.8 ms**, with **zero new asset generations** across the repeated cycle. Full-matrix cache occupancy remained below 32 MiB with actual evictions. These are local desktop-browser measurements, not a promise for physical phones; OS image decoding/GPU allocation are outside the synchronous generation timer. Larger original images still require decoding a native source once when needed.

## Validation and evidence

- `npm test -- --reporter=dot`: **256 passed, 19 files**, including the 248 pre-existing tests and 8 new reconstruction/cache tests.
- `npm run build`: passed.
- `git diff --check`: passed.
- Before/after QA: **102 view observations per phase**, whole-image plus genuine SAM selection, at **390×844**, **1440×900** and **1920×1080**, in **light and dark themes**, DPR 2. Each phase passed 107 assertions with no uncaught browser errors.
- Final proof checks: **18 assertions** covering direct native pixels, source mismatch rejection, recorded fallback at DPR 1, exact mask/tint mapping, chance colors, recorded point coordinates, cache reuse/budget/disposal, independent zoom resolution, refresh, new result invalidation, actual settling history and recorded triangle connections.
- Production QA: **64 assertions / 28 view observations** at laptop DPR 1 and mobile DPR 3 (rendering capped at 2), both themes, keyboard/touch navigation, retained math preference and exact checkpoint restoration. No production diagnostic handle or uncaught browser errors.
- All browser app visits/storage mutations used disposable nonpersistent BrowserContexts. Existing browser profiles and saved results were not opened or cleared.

Numerical evidence from the same actual selected trace:

| Check | Result |
| --- | --- |
| Original against one-pass native-photo reference | Every RGBA byte matched |
| Native photo plus recorded mask tint, away from the vector outline | 6,725 samples; maximum difference 1 color level (alpha rounding) |
| Chances against recorded full-grid interval colors | 20,100 samples; **0 mismatches** |
| Same trace through the old smoothed Chances renderer | **4,334 mismatches** among those samples, demonstrating eliminated interpolation across actual chance cells |
| Current point coordinates and marker scaling | All **500** recorded sites matched within 0.01 device pixel; intended DPR-scaled marker radius |
| Exploration and theme changes | **Zero Math.random calls** and unchanged full trace fingerprint |
| Persistence and refresh | Unchanged checkpoint checksum, frame and source identity; native source reopened successfully |
| Leaving Tutorial | Cached canvas byte count became zero |

Pixel/color checks validate faithful display construction; they are not a claim of newly measured image information. Visually inspected comparisons confirm improved photo feather detail in the selected crop, sharper categorical chance/selection boundaries, readable point overlays, and slightly crisper continuous Light/Edges reconstruction. The original low-resolution edge measurement remains broad where the actual Sobel response was broad.

Reproduction (Playwright CLI wrapper must be available):

```sh
python3 docs/qa/clarity/run.py --phase=after --url=http://localhost:4341
python3 docs/qa/clarity/run.py --check=proof --url=http://localhost:4341
python3 docs/qa/clarity/run.py --check=production --url=http://localhost:4351
```

The `before` phase was captured before switching the active renderer. To reproduce the original implementation later, use the baseline revision in a separate checkout; running `--phase=before` against modified code only changes the output label, not the implementation.

Local ignored artifacts are in `output/playwright/tutorial-clarity/`: `before.json`, `after.json`, `proof.json`, `production.json`, `scope.json`, and matched `before-*` / `after-*` screenshots. Useful comparisons include `before-sam-1440-light-mask-luminance.png` vs `after-sam-1440-light-mask-luminance.png`, and `before-sam-390-dark-probability-luminance.png` vs `after-sam-390-dark-probability-luminance.png`.

## Changed files

| File | Purpose |
| --- | --- |
| `src/lib/trace/display-assets.js` | New crop-first, typed-layer renderer and asset cache integration |
| `src/lib/trace/display-raster.js` | New continuous/categorical reconstruction, dimensions and bounded LRU |
| `src/lib/trace/display-photo.js` | Native source decoding and recorded-grid validation; existing legacy export retained |
| `src/lib/trace/tutorial-client.js` | On-demand rendering/loading, independent zoom, resize/theme handling and cleanup |
| `src/components/tutorial/ComputationTutorial.astro` | Remove forced pixelated zoom interpolation; structure unchanged |
| `src/lib/trace/display-assets.test.js` | Eight reconstruction, coordinate, bounds and cache tests |
| `docs/qa/clarity/{run.py,browser.pw.js,proof.pw.js,production.pw.js}` | Reproducible isolated browser QA |
| `docs/TUTORIAL_IMAGE_CLARITY.md` | This audit/report |

## Remaining limits

The full source photo can recover photographic detail that earlier previews discarded. It cannot create additional recorded feature measurements. Light/Edges/Chances therefore remain limited to the real 220-long-side grid; their larger output is a deterministic explanatory display, explicitly labeled, rather than a claim that Lens measured more pixels. Final/selected-effect fills remain limited to the saved 512-long-side artifact. Recomputing a different high-resolution Sobel field, new samples or a different final image would violate this task's fidelity requirement and was deliberately avoided.

No super-resolution, cosmetic sharpening filter, altered CDF, crop-specific maximum, new samples, mask smoothing or invented geometry was used. Old checkpoints without an available/verified original use the recorded fallback and cannot recover missing photographic detail. Very large originals can increase decode memory/time even though display assets are bounded. Physical iOS/Safari/GPU memory pressure were not tested; mobile QA used Chromium emulation.

The current branch is still `UI_Update`; HEAD/main and all Lens/theme/capture/persistence source files remain unchanged. The Astro LAN configuration was preserved. The isolated development preview is at `http://localhost:4341/tutorial`; production QA used a local preview only, with no deployment.
