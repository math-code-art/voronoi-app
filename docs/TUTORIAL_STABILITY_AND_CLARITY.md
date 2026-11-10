# Tutorial reliability and actual measurement clarity

Validated locally on 10 November 2026, on `UI_Update`. No commit, push, merge, deployment, or change to `main`. Earlier uncommitted work is retained. This report supersedes the earlier experiment's recommendation to leave normal computations at 220.

## 1. Root cause: UNVERIFIED on physical mobile Safari

The reported spontaneous phone reload was **not reproduced**. It is not justified to identify either memory pressure or HMR as its cause, or to claim the physical-phone bug is fully fixed.

Verified defects were implemented and tested: unhandled visualization allocation errors; retained hidden Lens workers and large sharp canvases; synchronous derived inspection/raster work; missing stale-request protection; and repeated DOM work during bursts of navigation. These are now addressed. Neither the baseline nor the revised app spontaneously reloaded in the verified local browser sessions.

## 2. Reload, remount, navigation, failure, and HMR evidence

The [baseline stress results](qa/stability/results/before.json) cover 80 stage presses per mode, whole image and real SAM, in both environments: 320 total, using a fresh 390 × 844 touch/DPR-2 context. `performance.timeOrigin`, the same actual root DOM node, and run identity remained stable. This distinguishes document replacement, remount, and result replacement.

The copied baseline checkout was also deliberately changed, without touching the working checkout. A generated QA output write caused no reload. Editing the **active Tutorial page source** produced a Vite `full-reload`, a persisted `dev-full-reload` diagnostic, `pagehide`, a new document identifier/time origin, and navigation type `reload`. See [controlled HMR evidence](qa/stability/results/baseline-hmr.json). Adding an unrelated page alone did not reproduce a reload; that preliminary probe is not treated as proof that HMR cannot reload.

Injecting one `CanvasRenderingContext2D.putImageData` failure into each baseline environment produced an uncaught `InvalidStateError`, with no local error presentation. The revised app catches that error, keeps the Tutorial mounted, and provides a working retry. It never calls `location.reload()` for visualization recovery.

Instrumentation now records document identity/navigation type, supported discard indication, pagehide/pageshow, visibility, Astro route lifecycle, Tutorial mount/unmount, stage changes, image generation/cache counts, error **names**, rejected-promise names, and relevant Vite lifecycle events. The ring is limited to 64 events; lifecycle events flush on pagehide. Detailed render events require development mode or explicit troubleshooting opt-in. No console spam, image pixels, source paths, masks, prompts, or file contents are included in the exported log. UA, viewport, opaque run/frame identifiers, timestamps, and numeric resource estimates are included.

`document.wasDiscarded` is feature-detected and reported as `null` when unsupported. No Safari memory API is presumed. A new boot without a preceding pagehide is an investigative clue, not proof of OS termination. This is plain Astro/client JavaScript, with no React hydration involved. Global errors and route/mount events cover app exceptions and Astro lifecycle changes separately.

## 3. Production-like preview

The final built application was tested separately from Vite dev. The final [normal-workflow suite](qa/stability/results/verified.json) passed **422 assertions and 248 observations**, with no uncaught errors or unexpected HMR events, reloads, remounts, lost results, or stale paints in either environment.

Per environment, both whole image and a genuine small SAM region were tested at 220 and 440. Each of the eight combinations used 64 sequential stage requests plus 100 same-turn requests, feature toggles, Chances revisits, visibility-event suspension/resumption, route return, refresh, and exact checkpoint verification. This exceeds 50 switches per session. The same-turn burst explicitly waits for the final requested Chances image before checking its identity. Visibility events exercise application handlers; they are not a claim of real OS backgrounding.

All five requested viewports—390 × 844, 430 × 932, 768 × 1024, 1440 × 900, 1920 × 1080—were checked in both themes for Light, Edges, and Chances at both resolutions. Checks include fixed canonical SAM ROI, proportions, overflow, fixed navigation, and same run/frame. Separate [desktop startup checks](qa/stability/results/verified-desktop.json) verify the normal 16 MiB desktop cache, disabled experiment, hidden-by-default troubleshooting export, and production experiment-route 404. Representative screenshots were visually inspected.

## 4. Memory and resource findings

These are owned-buffer/backing-store **estimates, not browser-process RSS or total physical memory**. Browser image caches, GPU copies, garbage-collection timing, model/WASM heaps, and sorting object overhead are not directly measured.

| Resource | Baseline / final finding |
| --- | --- |
| DOM canvases, baseline mobile whole image | 15,003,920 bytes (14.31 MiB) |
| DOM canvases, baseline mobile SAM | Up to 26,372,672 bytes (25.15 MiB) |
| DOM canvases, final SAM diagnostic snapshot | 3,954,640 bytes (3.77 MiB) |
| Hidden Lens workers during baseline Tutorial | Two mosaic workers; additionally one SAM/model worker after SAM use |
| Final Tutorial workers | One Tutorial processor plus one storage worker; no hidden mosaic or SAM worker |
| Display cache | Previously 32 MiB; now 8 MiB for a mobile mount, 16 MiB for a desktop mount; 4 MiB after a drawing failure |
| Shared decoded source photos, two Lens modes | Estimated 19,660,800 bytes for two 1920 × 1280 sources; retained deliberately for editing/source reuse |
| Current 440 SAM trace, including Blob estimates | 5,759,413 bytes |
| Derived inspection probability arrays | 1,031,360 bytes |
| Retained processor fields | 2,578,400 bytes |
| Extra retained Lens engine/cached buffers, excluding shared current-trace buffers | 7,752,572 bytes |

At the final retry/export snapshot, counters estimate 30,840,677 owned bytes, plus 7,752,572 other retained Lens buffer bytes and 3,954,640 DOM canvas bytes: about **40.58 MiB of known live resources**. This is a measured snapshot, not a whole-process total. Known resource counters peaked at 36,251,253 bytes during that document; adding unrelated snapshots to that peak would not establish an exact simultaneous peak.

Temporary work also matters: the inspection worker initially clones the coherent trace, then retains only its measurement fields and probabilities. A raster adds up to four bytes per output pixel while transferred; creating its cached canvas briefly needs another backing store. Categorical overlay drawing now uses one in-place RGBA copy rather than an extra layer canvas plus RGBA layer. Source canvas creation aliases an existing `Uint8ClampedArray` instead of cloning it unnecessarily. IndexedDB can temporarily hold cloned new and previous records during checksum validation/atomic replacement, outside the display cache. Sorting boxed indices during inspection has additional unmeasured JS overhead.

The larger navigation input, `sam_sample1.jpg`, is **2974 × 4460**, about 50.6 MiB decoded RGBA before browser overhead. Its measuring grid is still capped at 440. This large input was exercised during result replacement and stale-render testing. Retaining both Lens workspaces/native photos remains a significant cost; a bounded Tutorial cache alone cannot guarantee phone survival.

## 5. Implemented stability changes

- A latest-request queue admits one active and one latest pending visualization per target. Duplicate requests are skipped. Run/frame and request identities prevent obsolete results from painting. Rapid stage/feature DOM updates coalesce into one animation-frame update.
- Pure-array inspection and field rasterization run in a module worker, with compatible main-thread fallback. No OffscreenCanvas requirement. Only requested display views are generated.
- A localized preparing state and drawing-error/retry state occupy the existing frame, so asset completion does not resize the stage. Failed allocations clear/shrink the cache; other stages remain usable.
- Native photo loads can abort; abandoned owned images and temporary URLs/canvases are released. A verified source already decoded by Lens is reused.
- Lens suspension terminates mosaic/model workers, drops pending sharp jobs, clears settle timers, releases sharp canvas backing stores, and clears the SAM encoding canvas. Bitmaps close in `finally`, including stale replies and presentation failures. Active-mode workers resume for editing without resegmenting a complete recorded selection or resampling the saved run.
- Tutorial cleanup terminates its processor, invalidates work, releases cache/scratch/visible/zoom canvases and owned source images, disconnects observers/listeners, and releases counters. Initial Astro page-load no longer remounts an already mounted root. The [navigation check](qa/stability/results/verified-navigation.json) verifies zero retained Tutorial resources after returning to Lens.
- Normal checkpoint preparation, source hashing, validation, and atomic storage run in a storage worker. Existing schema/database/checksums and latest-save ordering remain intact. Unsupported/failed workers use the original store. No checkpoint format migration or experiment/normal namespace mixing.

The [failure/race suite](qa/stability/results/verified-fallback.json) passes 22 assertions: no Worker API, worker constructor failure, worker runtime failure, 55 stage presses per case, refresh restoration, and delayed old work across navigation/new large-image generation. Canvas failure/retry is also checked in both normal dev and preview suites.

## 6. Why normal users previously saw 220

Both normal Lens components hardcoded `WORK_LONG = 220`. The 440/660 path was an explicitly disabled dev-only lab with isolated storage. Increasing display canvas size did not alter normal mathematical measurements. Additionally, an existing 220 checkpoint correctly continued to describe its recorded grid. There was no evidence that the label itself was stale or that the lab was connected to normal computations.

## 7. Enabled computation strategy

**New normal image computations now use target 440 when Worker exists.** The same decoded, white-matted, native-capped source grid enters the unchanged shared Lens engine. Its actual luminance, normalized Sobel edges, density, Float32 CDF, sampled sites, partition, styles, output, and captured trace all belong to that run. Tutorial reads those arrays; it does not generate an independent detailed mathematical explanation for an old run.

The More controls menu offers **Detailed · 440** and **Lighter · 220**. Changing it explicitly creates a fresh genuine Lens run, including new points and final image. Without Worker, new computations select 220 and record `worker-unavailable`. A worker that fails later does not silently change an existing computation: compatible fallback processing or local retry handles that failure. The user can explicitly choose Lighter. 660 stays dev-experimental and is absent from the normal selector/production lab route.

`computationResolution` records version, target, actual grid, native dimensions, and reason. Explicit SAM detail changes additionally record categorical selection-basis dimensions and a fixed viewing ROI. These fields are validated and preserved through save/restore. Older records without this metadata remain accepted. Viewport/DPR/theme changes never select another analysis resolution.

Restoration uses the exact saved source **and output** dimensions. [Genuine pre-change records](qa/stability/results/normal-legacy.json), generated in the copied baseline for whole image and SAM, restore 220 × 147 measurements and 512 × 342 final pixels byte-for-byte in both environments. Even resampling that restored source keeps its existing grid. Uploading a new image uses the chosen new-computation policy; explicit detail changes are the upgrade action.

Necessary coordinated Lens changes are confined to source-grid preparation, the explicit detail action, saved-dimension restoration, metadata capture, and rendering/model resource hooks in the two UI components and bridge/renderer. **No `src/lib/voronoi/` algorithm file changed.** Density formula, floor/fallback rules, sampler, geometry, style behavior and mathematical smoothing remain unchanged.

## 8. Clarity and fidelity

A 1920 × 1280 source now yields **440 × 293** measurements rather than 220 × 147: almost four times the measured cells. Light/Edges display uses bounded cubic reconstruction of those real continuous measurements, with no sharpening. Sobel still measures a 3 × 3 neighborhood and normalizes by that run's maximum; its spatial footprint is smaller at 440. The earlier blur was principally lost source detail at the measuring-grid resize plus enlargement of a small ROI. Display interpolation cannot recreate that lost analysis detail.

Chances uses actual adjacent CDF interval differences, with the existing endpoint convention. It is rendered as exact discrete cells and normalized against that run's global maximum. Zero-probability cells remain gray. No new probability gradient or soft mask is generated. A different grid changes the actual density/CDF normalization and may change sample positions, even with a shared random sequence.

New SAM computations map the model's returned binary mask directly to the chosen grid. Explicit detail changes of a recorded selection use nearest-cell categorical reprojection; they do **not** claim new model boundary detail. The canonical ROI is kept fixed for comparison. A selection reprojected from old cells retains their boundary limitations.

## 9. Genuine before/after comparisons

Both figures use `sam_sample2.jpg` (1920 × 1280), identical style/weights/count, and common test random sequence seed 75319. These are **two separately computed normal Lens runs**, at 220 and the enabled 440 target, not an experimental-only substitute or a Tutorial resampling. “Baseline” in the figures means the real 220 Lens computation reproduced with the unchanged engine; legacy checkpoint compatibility is independently tested against the copied old application.

The SAM case is an actual model selection from the normalized point (0.67, 0.54). Across the two detail runs its recorded binary cells are categorically mapped and its ROI is fixed. Each figure shows Light, Edges and Chances at the same output scale. Points/regions/final pixels can differ as expected between these genuine new runs.

![Whole-image 220 versus enabled 440 measurements](qa/stability/figures/adaptive-normal-comparison.png)

![Genuine small SAM selection, 220 versus enabled 440 measurements](qa/stability/figures/sam-normal-comparison.png)

Additional UI evidence: [mobile Edges](qa/stability/figures/sam-390-features-edges.png), [mobile Chances](qa/stability/figures/sam-390-probability-edges.png), [desktop](qa/stability/figures/desktop-features.png).

## 10. Performance and remaining tradeoffs

The final run recorded no >50 ms main-thread long tasks during its eight sequential stress phases or same-turn bursts. One 99 ms task occurred later during the dev 220 SAM responsive sweep; it is retained in the evidence, not filtered out. The coalesced 100-request bursts settled in about 15–40 ms. Before coalescing, a SAM 440 same-turn burst occupied roughly 0.5 seconds; the additional frame scheduling addresses that verified UI work.

On this machine, explicit detail change through Tutorial readiness/save verification took approximately 421–562 ms at 220 and 634–743 ms at 440. Those are end-to-end automation observations including navigation/protocol waits, not isolated engine benchmarks. A separate fourfold CPU slowdown test completed selected-area Light/Chances/Points/Light paints in **94 / 85 / 154 / 83 ms**. These are useful local responsiveness evidence, not a physical-phone performance promise.

440 is enabled for normal supported new computations based on these bounded-resource and correctness checks. It remains **unverified as universally safe on real mobile Safari**. Its arrays/analysis work are roughly four times 220's; low-resource users have the explicit 220 option. SAM reloads model/embedding resources on return to editing, trading warmup latency for lower Tutorial retention. Native images and both Lens workspaces still consume memory. Main-thread worker fallback can pause briefly for inspection of a large grid. True OS background/foreground, browser process termination, extreme image sizes, arbitrary device memory limits and sustained physical iPhone use remain unverified.

## 11. Automated validation

- `npm test -- --reporter=dot`: **279 tests passed, 21 files**. Focused additions cover deduplication, stale task disposal, local error/retry behavior, cache pressure/eviction/release, buffer accounting, worker cleanup, resolution provenance/native cap, genuine same-run arrays, old record restoration and categorical masks. Existing mathematical/correspondence/storage tests remain intact.
- `npm run build`: passed. Production includes the normal processing/storage workers, excludes the dev lab route/workers, and retains `/learn` → `/tutorial`.
- Final normal browser suite: **422 assertions / 248 observations**, both environments, 220/440, whole/SAM, all five sizes and both themes.
- Legacy checkpoint suite: **15 assertions / 4 restored-workspace observations**, dev and preview, exact old final pixels/dimensions.
- Failure/race suite: **22 assertions / 4 scenarios**.
- Navigation/resource/CPU slowdown suite: **5 assertions / 5 observations**.
- Desktop startup suite: **8 assertions / 6 observations**.

Raw results and executable QA live in [`docs/qa/stability/`](qa/stability/). A browser launcher stall before opening the application and early test harness issues were corrected; they were not classified as app reloads. Browser automation used fresh nonpersistent contexts, never the user's existing profile. Deliberate source edits were limited to the copied baseline checkout.

## 12. Physical iPhone workflow and actual preview URLs

Physical iPhone Safari: **NOT TESTED / UNVERIFIED**. The preview is LAN-only, not a public deployment. `en0` was verified as 10.140.100.213, the server listens on 0.0.0.0:4366, and an HTTP request through that interface returned 200.

- Production-like Local: [http://localhost:4366/](http://localhost:4366/)
- Production-like Network: [http://10.140.100.213:4366/](http://10.140.100.213:4366/)
- Diagnostic phone entry: [http://10.140.100.213:4366/?diagnostics=1](http://10.140.100.213:4366/?diagnostics=1)
- Separate QA dev: [http://localhost:4363/](http://localhost:4363/) / [http://10.140.100.213:4363/](http://10.140.100.213:4363/)

The production-like preview remains running for this handoff. The normal `npm run dev` command remains `astro dev --host 0.0.0.0`; its Network URL behavior is preserved. Ports/IP can change after a restart or network change. Reachability from a second physical device/firewall remains to be checked by that device; this report does not equate a successful host-side LAN request with a completed phone test.

1. Keep the phone and Mac on the same LAN, keep the Mac awake, and open the diagnostic phone entry in Safari. Use preview first; avoid making source edits during a dev comparison.
2. Upload the same source, create a whole-image result, enter Tutorial, and switch all stages at least 50 times, repeatedly toggling Light/Edges and revisiting Chances. Verify the measuring-grid caption.
3. Repeat with the real SAM bird selection, waiting for actual model selection rather than its labeled temporary circle. Repeat with Lighter 220 chosen explicitly, then with Detailed 440 as a new run.
4. Background Safari, foreground it, return to Lens and back, create another image, and finally do one **intentional** refresh. Note the approximate time and distinguish this deliberate refresh from any unexpected reset.
5. Open **Saved data** in the footer and choose **Download troubleshooting log**. The diagnostic opt-in persists for that tab across routes/reloads. It is hidden for ordinary visitors. Open `?diagnostics=0` to disable it.
6. If an unexpected reset happens, export promptly; the bounded ring can overwrite older events. Compare document boot/navigation, HMR event, Astro mount/route events, pagehide/pageshow and error names. If available, use Safari Web Inspector to collect the contemporaneous console/lifecycle and OS termination evidence. Absence of pagehide or an unsupported discard indicator alone does not establish memory pressure.

Logs remain local and contain no photo/mask pixel data. Share only the downloaded diagnostic log and the observed time/steps if further investigation is needed.

## 13. Exact implementation scope

The [scope manifest](qa/stability/results/scope.json) compares SHA-256 file snapshots taken at task start. No pre-existing file was removed; `HEAD` and `main` remain `ad67ef89239698932e8a0e4ed1f751eeaf86bf16`. Prior experiment code, both earlier reports, and their QA assets are unchanged.

Modified in this milestone:

- `src/components/{VoronoiMosaicDemo,SamMosaicDemo,SavedResultsPrivacy}.astro`
- `src/components/tutorial/ComputationTutorial.astro`
- `src/lib/lens-renderer.js`, `src/lib/lens-renderer.test.js`
- `src/lib/trace/{diagnostics,display-assets,display-photo,display-raster,education,engine,exhibition-view,lens-bridge,recovery-controls,recovery-record,restore-workspace,saved-data-privacy,session,tutorial-client}.js`

Added implementation/tests:

- `src/lib/trace/{checkpoint-source,checkpoint-worker-client,checkpoint.worker,latest-task,normal-resolution,resources,stability.test,tutorial-processing,tutorial-processing.worker}.js`

Added documentation/evidence: this report and `docs/qa/stability/` scripts, JSON results and figure PNGs. Existing uncommitted changes outside this list remain from earlier work; the manifest identifies the actual task delta. Nothing was staged or committed.
