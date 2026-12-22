# Image-guided Chances → Points refinement

2026-11-05 · `feat/learn-tutorial` · no commit, push, merge or deployment.

## 1. Why are so many points in the blue sky?

For the previously recorded Selected area / Honeycomb / 300-point sky run, blue is a **positive per-location probability**, not an instruction to avoid an area. Blue occupies 15,568 working pixels, versus 1,625 on the upper half of the display scale. Its 48.14% of full-image area carries **88.4363% of the total chance**. Expected blue count is **265.31**; the actual initial draw contains **265** blue-location centers. Zero-probability area occupies 46.84% of the full image and contains **zero** initial point centers.

Thus the primary explanation is **area combined with substantial blue-location weight**, not a failure excused by randomness. The selected object is the sky; most mountains and their strong edges are excluded from sampling by the mask. A point marker can touch a neighboring gray display pixel while its exact center remains inside a positive-probability pixel; the audit measures centers, not marker footprints.

This is the recorded run `run-mw4cslxs-15`, frame `run-mw4cslxs-15:202`, realization `sites-mw4cslxs-16`, source `image-mw4cse3p-8`, mask `image-mw4cse3p-8:mask:a38c8520`. Input is `sam_sample0.jpg`, original 4460×2973, working 220×147, output 512×342; weights 0.30 darkness / 0.20 edges, 17,193 selected working pixels. The original screenshot/mask was never supplied; sky selection remains the disclosed reproduction assumption from the preceding milestone.

## 2. Does the sampler favor important image areas?

It favors its **numeric darkness/edge weights**, not semantic importance. This sky example has only modest concentration within its selected area. Comparing the masked region to excluded mountains would exaggerate that effect, so the new comparison excludes zero-density locations and uses all available locations, divided into exactly equal area by their actual probabilities.

| Recorded sky run | Higher-chance group | Lower-chance group |
| --- | ---: | ---: |
| Area, working pixels | 8,596.5 | 8,596.5 |
| Probability | 53.9561% | 46.0439% |
| Expected count, N=300 | 161.8684 | 138.1316 |
| Actual initial count | 175 | 125 |
| Expected points per working pixel | 0.0188296 | 0.0160684 |
| Observed points per working pixel | 0.0203571 | 0.0145408 |

Expected density advantage is **1.17184×**, not a dramatic edge concentration. The observed ratio is 1.4× in that one draw; it is not a stronger promise made by the algorithm. The two groups include every positive-density pixel, ordered by probability before inspecting any point counts. They may be scattered and may both include blue pixels. Ties use row-major order. With an odd number of pixels the median pixel is split vertically: left half belongs to the higher group, right half to the lower group; exact recorded x jitter determines membership. This keeps the areas genuinely equal and includes every eligible location, without cherry-picking patches or discarding a median pixel.

Raw weighted density contributions in this selection are **97.5456% darkness and 2.4544% edges**; these are contributions to density, not separate fractions of points. Ranking the same eligible locations by edges instead gives equal-area expected counts **156.73 / 143.27**, observed **167 / 133**. This supports a weak edge preference, not a strong detail-preserving claim. Neither Tutorial nor this report calls the example a demonstrated detail-preservation success.

A separate 60,000-point fixed-seed experiment using the actual recorded CDF gives 32,267 / 27,733 in the probability-ranked halves, versus 32,373.68 / 27,626.32 expected. Both pass a simultaneous Hoeffding fraction tolerance of 0.0112553 at alpha 1e-6. The seed is 59243, using an explicit LCG only for repeatability. This diagnostic is not a proof of RNG quality and none of its sites enters Tutorial. The existing 16 equal-area spatial-bin diagnostic remains available; the preceding actual-run Monte Carlo test gave p≈0.558, rather than evidence of a distribution mismatch.

## 3. Is gold/blue mathematically accurate?

Yes for the stated recorded distribution, with explicit numerical limitations. The map reads **effective inverse-CDF search-interval probabilities**, not raw image features or expected regional counts. Under continuous-uniform thresholds, intervals are successive stored Float32 CDF differences, clipped to [0,1], with the final search pixel receiving any rounding tail below 1. Gold is the maximum of that array; positive values interpolate pale blue through blue to gold. Gray is exactly a zero interval. The unchanged scale divides by one full-frame probability maximum (0.00013172626495361328 in the sky case); it is neither a regional total nor a percentile scale. A small peak can be gold while broad, slightly lower-weight sky remains blue. Crop/ROI changes never renormalize it.

The offline audit reconstructs **luminance, edges, density and every stored CDF value exactly**, using the real source functions and the captured source/mask. Its source/density/CDF/initial/current coordinate fingerprints match the preceding audit. All 300 initial point centers are positive-probability, inside the mask and inside the image. Display-color code, sampling inputs and rendering transforms were not changed in this milestone.

## 4. Are points from the same computation?

For the recorded 300-point case and the separate browser QA case, yes. Chances and Points receive one captured trace. The primary overlay uses `sampledSites.x/y`; it never creates, filters or relocates a sample. Its exact coordinates are transformed from working to output coordinates, then the same integer selected-area crop is copied for both steps. The map uses matching working-cell lookup at full-output pixel centers. Both share run/frame/realization identity.

Final geometry and output use the separate, actual current `sites.x/y` prefix and captured labels/colors/final pixels. Honeycomb has real Lloyd movement, which is shown separately in Settling and the conditional advanced comparison. In the recorded run all 300 paired sites moved through four completed iterations and a pending target set; unweighted Lloyd relaxation does not preserve the initial sampling density. No made-up relaxation or new original coordinates are used to explain that transition.

The current user-browser observation is a different case and must not be conflated with either 300-point case: it initially showed **Adaptive / Stained glass / 350**, run `run-9243ae7e-3d1a-4a62-a188-12a8932b5265`, frame suffix `:197`, weights 0.5/0.5, working 220×220. Its existing DOM diagnostics showed 205.2 expected versus 199 observed in the top-probability quarter. The read-only browser surface exposed DOM provenance, not raw IndexedDB/canvas buffers; those live 350-point arrays were not exported or fully audited. See the recovery limitation below.

## 5. Area, weights, randomness, rendering, masks or bug?

- **Primary cause for sky population:** substantial positive blue probability over a much larger eligible area, with darkness dominating these weights. Expected sky count already explains the observed total.
- **Mask:** whole-photo features are measured first, but a nonempty selected mask restricts positive density. In this example the mask excludes most mountain detail and includes sky. There is no separate uniform/background mixture and no mask-filtering pass after sampling. Empty-mask fallback is uniform over the photo, while rendering still applies no effect.
- **Variation:** affects exact counts, not the main reason the sky has points. Expected/observed numbers are displayed separately. No result is promised to have a higher observed count merely because its expected count is higher.
- **Rendering/stages:** the current primary overlay already uses initial samples; the new task preserves that correction. Later Honeycomb coordinates are another stage, not another draw from the same initial density.
- **Known Lens defects:** `sampleSeeds` searches first CDF≥u, so u=0 can select a zero-CDF prefix. Float32 CDF plateaus can erase positive-density intervals, last-pixel rounding residue can escape the mask, and Float32 coordinates can round onto boundaries. The sky case has no observed zero-chance centers, collapsed positive intervals, or outside-mask mass. A focused fixture does expose a 5.96e-8 last-pixel tail outside positive density; the new evidence accounts for that mass rather than incorrectly forcing the equal-area group masses to sum to 1. These are distinct from the ordinary sky outcome.

## 6. Tutorial changes

The same source, exact map, ROI, recorded initial point array and one photo/map switch are retained. No new chart, point draw, recoloring, contrast enhancement, point relocation or additional toggle was added.

Chances title: **Let the image guide the points**.

> Darker parts and edges in your photo guide point placement. Gold means more chance at one location; blue still has a chance. Gray has none. Your selection limits where the guide applies.

The feature wording follows the actual nonzero weights. The selection sentence appears only for selected-area computations. Empty-mask fallback retains its explicit unchanged-photo explanation.

Points title: **See where the points were placed**.

> Here are the 300 points chosen using your image’s guide. White dots mark their exact locations on the same map.

300 comes from the recorded initial array, not the current active prefix. The image-guidance explanation for unchanged positions is “The guide shapes each choice; it does not fix the spacing.” Actual movement continues to say “These are the points before they move. Settling shows how their positions change.” Partial-prefix counts retain actual Grow/other-snapshot explanations.

Both stages give a measured blue explanation, for the recorded example:

> A lower chance at each place can add up over a large area. Here blue holds 88% of the total chance and received 265 of the 300 points.

Points adds a compact two-row table outside Explore the math, headed **For the same amount of space**. Columns **Locations / Guide / Placed** show the higher/lower groups, rounded expected counts and actual counts. Its description explains equal area, that blue locations can belong to these groups too, and that Guide is an average over possible placements. The outcome reports the actual probability share; if the higher-chance group has no greater observed count, it explicitly says so. Missing original coordinates hide this observed comparison. Actual zero-chance/outside-area/boundary centers trigger a factual exception message instead of an invented justification. Technical formulas, weighted random sampling, interval/rounding caveats and grouping details remain in Explore the math.

## 7. What requires Lens-team changes?

Not implemented:

- More deliberate detail concentration would require evaluating the **effective distributions** of darkness and edge fields, rather than assuming coefficient 0.20 means 20% of points are allocated to edges. Candidate experiments include feature recalibration, an explicitly controlled edge allocation or adaptive/uniform mixture, and weighted stratified sampling. Each changes the actual distribution/artistic outcome and needs Lens-team evaluation.
- Maintaining initial density during later settling would require density-weighted Lloyd or another density-aware optimization. *Done in December 2026: every style except Honeycomb now uses density-weighted Lloyd. See [SYSTEM_CHANGES.md](SYSTEM_CHANGES.md).*
- Correct endpoint conventions, higher-precision CDF accumulation/normalization, mask-safe rounding-tail handling and coordinate-boundary treatment require sampler changes and separate mathematical validation.

No Lens mathematics, presets, parameter mappings, SAM behavior, theme, compositing, motion or final-output logic was changed here.

## 8. Validation, exact files and limits

**Automated:** 132 tests pass in 10 files; production build passes. Eight new tests cover equal area with an odd split pixel, source/run/mask/array provenance, zero-center exceptions, real blue counts and partial prefixes, truthful uniform/contrary-result copy, a separate real-sampler statistical diagnostic, missing-original handling, and database-version compatibility. Existing probability/coordinate/crop/no-RNG/final-byte checks remain passing.

**Browser:** 57 checks pass at **390×844, 768×1024, 1440×900** in an explicitly separate, fresh nonpersistent BrowserContext. Final QA example is run `run-mw4eo0l3-15`, frame `:204`; the source, mask, density and CDF exactly match the recorded sky case, but this is a **new isolated Lens QA computation**, with different actual samples. It observed **155 / 145** in the equal-area groups, expected **161.868 / 138.132**, and **266** points on blue. That visibly modest contrast was kept; no stronger-looking draw was selected to present as its output. Full arrays/evidence and screenshots are in `output/playwright/tutorial-image-guided/isolated-browser.json` and the associated PNGs.

Checks include exact displayed map and overlaid crop bytes, all 300 exact initial coordinates, same run/frame/ROI/scale, equal group area, displayed count accuracy, primary copy without a randomness excuse, no page overflow or nested explanatory scrollboxes, accessible fixed navigation, touch action, conditional advanced controls, zero Tutorial RNG calls, unchanged source/mask/CDF/initial/current/final fingerprints, exact final pixels and refresh restoration. The equal-area comparison is visible with Explore the math closed. All three requested viewport sets were visually inspected. The page uses normal document scrolling for the explanation/table; the fixed navigation remains available. Physical iOS was not available.

Production-preview regressions also exercise persistence/navigation/history/background/refresh, touch/mobile behavior, storage failures, real SAM restoration/editing, 35 shape/viewport layouts, and existing version-2 databases. All pass; results are recorded in `regressions.json`, including exact run/fingerprint preservation after upgrading the disposable databases to version 2. No production deployment was performed.

Existing files changed in this task:

1. `src/components/tutorial/ComputationTutorial.astro` — primary two-row comparison and blue/exception text, using existing visual styles.
2. `src/lib/trace/tutorial-client.js` — binds the evidence from the same captured trace and hides technical comparisons from primary presentation.
3. `src/lib/trace/presentation.js` — measured blue explanation and image-guidance language.
4. `src/lib/trace/steps.js` — image-guidance titles/copy and detailed equal-area definition.
5. `src/lib/trace/checkpoint-store.js` — two database-open calls no longer demand version 1; record/schema validation is retained. This narrow recovery fix was prompted by the live failure below.

Added:

- `src/lib/trace/placement-evidence.js` — read-only full-distribution/group/count/fingerprint evidence; no RNG or engine operations.
- `src/lib/trace/placement-evidence.test.js` — eight focused tests.
- This report and `docs/qa/image-guided/{analyze.mjs,browser.pw.js,isolated-browser.pw.js,isolated-regressions.pw.js}`.
- Evidence and screenshots under `output/playwright/tutorial-image-guided/`.

A pre-task SHA-256 baseline is used to confirm all other existing source and teammate files remain untouched, including every Lens math/style/motion/preset/SAM/theme file. HEAD and main remain unchanged. All existing artifacts from previous milestones are retained.

### Live restoration limitation

The live browser's recovery report contained a **failed clear attempt before this task**, at 02:55:24 UTC, followed by a version mismatch: requesting IndexedDB version 1 when version 2 already existed. Development HMR exposed this failure and the live 350-point Stained glass frame could no longer be restored through the old loader. The presentation error found during development was fixed, but the recovery report confirmed a separate underlying `VersionError`.

The minimal fix opens the existing database version without downgrading it, while retaining record checksum, structure, source digest and schema checks. The user tab visibly recovered a saved **Mosaic** record. It did **not** demonstrably recover the originally observed 350-point Stained glass frame. **I cannot certify that live frame's preservation or its full array correspondence; the exact original 350-point draw was not captured before the development reload.** It was a mistake to proceed with source edits before securing a durable copy of that live computation. No saved data was cleared, substituted or regenerated in the user's Chrome profile by this task. The pre-existing clear/version failure must not be mistaken for verified successful preservation.

The diagnostic download is the existing recovery report, containing events but no image/mask buffers. A compact observation record is saved as `live-browser-observation.json`. All subsequent examples and regression computations use disposable isolated contexts. Automatic approval review rejected one proposed existing-profile reproduction because of overwrite risk; that action did not run. The isolated alternative completed successfully.

The 300-point archived run and isolated QA run have verified mathematical provenance/correspondence as described above. The unavailable historical screenshot state, full original live 350-point state, physical-device behavior and actual visitor comprehension remain unresolved. Accordingly this report does not claim the whole live-session preservation requirement was fulfilled.
