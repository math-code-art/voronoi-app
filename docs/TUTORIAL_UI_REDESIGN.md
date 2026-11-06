# Tutorial UI redesign

This focused pass builds on the uncommitted trace milestone on `feat/learn-tutorial`.
The prior Lens/trace changes were present at the start and remain intact. No commit,
push, merge or deployment was performed. `main` and HEAD still point to `5df887a`.

## Changes in this pass

- `src/components/tutorial/ComputationTutorial.astro`: compact hero, direct stage
  strip, sticky progress/Top control, coordinated image/story/actions layout and
  image-driven sizing. Uses existing typography, blue/navy/gold tokens and dot grid.
- `src/lib/trace/tutorial-client.js`: binds actual dynamic steps to direct buttons,
  synchronizes progress/content, supports arrow/Home/End keys, scrolls the active
  stage horizontally into view, and brings mobile content below the sticky bars.
  Previous/Next stay beside or below the lesson; boundaries are disabled. Deeper
  math closes on a step change. Cleanup clears old handlers so remounts and browser
  history remain interactive.
- `src/lib/trace/presentation.js` (new): short labels, one mathematical insight and
  relevant values drawn from recorded metadata. Empty-mask density explicitly
  identifies the existing uniform-sampling fallback. This module changes no data.
- `package.json`: only the dev command changes, to `astro dev --host 0.0.0.0`.
  No duplicate host configuration, dependency changes, build or deployment changes.
- `README.md`: local-network phone instructions. This report and
  `output/playwright/tutorial-redesign/` contain QA evidence.

## Composition and image sizing

Desktop (900 px and wider) pairs visualization with heading, short explanation,
key insight, optional How it works and Previous/Next. The standard ratio is 60/40;
portrait/tall frames receive a narrower visual column. Stage buttons wrap if needed.
Below 900 px, content stacks as title → visualization → explanation/insight → math
→ Previous/Next. The stage strip scrolls horizontally, including tablet widths;
this avoids an orphaned wrapped stage. The active button uses gold and `aria-current`.

The hero measures about 123–154 px across the tested sizes, with no forced title
line break. Body text is 17 px, step titles 22–28 px and interactive targets at least
44 px. Back to top lives in the sticky progress row, appears after 240 px of scroll
and never floats over the image or lesson controls. Reduced motion uses instant
scrolling. No decorative animation was added.

The canvas retains its exact pixel dimensions and renderer. CSS limits its width to
the available column, intrinsic output width and aspect-ratio-derived height cap.
Desktop caps at the smaller of 480 px and 56svh; mobile/tablet uses the smaller of
400 px and 44svh, with tall frames allowed up to 480 px / 54svh. Square images shrink
to the available width; portraits become narrower rather than taller than the cap;
landscape/wide frames stay shallow. No cropping, stretching, synthetic detail or
empty fixed-height image box is introduced. Captions sit directly under the canvas.
All masks/sites/geometry share that one unchanged canvas transform.

## Computation correctness

No Lens file, engine/math source, motion controller, worker, preset, theme,
`steps.js`, trace contract/storage/bridge, or `visuals.js` changed in this pass;
pre-redesign SHA-256 hashes were checked. The existing dynamic step inclusion and
probability visualization (actual stored CDF increments) are untouched. Run/source
identity, site arrays, exact final RGBA and the retained Lens DOM/output were checked
through navigation across all 35 layout cases. No new sampler, density calculation,
mask, geometry or source image is created by the redesigned UI.

The original provenance contract and reload limits are described in
[TUTORIAL_TRACE.md](TUTORIAL_TRACE.md). Its layout measurements describe the prior
milestone; this report supersedes those UI/navigation descriptions.

## Browser verification and visual iteration

`npm test`: **38 passed**. `npm run build`: **passed**. Chrome automation used
actual Lens computations with uploaded aspect-ratio fixtures and repository photos.
No physical iPhone Safari testing is claimed.

| Viewport | Composition | Shapes verified |
| --- | --- | --- |
| 360 × 800 | Stacked, scrolling stage strip | portrait, square, landscape, tall, wide |
| 390 × 844 | Stacked, scrolling stage strip | portrait, square, landscape, tall, wide |
| 430 × 932 | Stacked, scrolling stage strip | portrait, square, landscape, tall, wide |
| 768 × 1024 | Stacked, scrolling stage strip | portrait, square, landscape, tall, wide |
| 1024 × 768 | Two columns | portrait, square, landscape, tall, wide |
| 1440 × 900 | Two columns | portrait, square, landscape, tall, wide |
| 1920 × 1080 | Two columns | portrait, square, landscape, tall, wide |

Each passed no-horizontal-overflow, native aspect ratio, bounded height, no needless
upscaling, minimum 44 px targets, 17 px body type, exact final pixels, same source/run
and unchanged Lens workspace on return. Twenty affected mobile/tablet cases were
rechecked after refinement. Actual screenshots were inspected, not just assertions.
The first visual iteration exposed a remount-handler bug and an isolated wrapped
stage at tablet width; both were corrected before the final pass.

Interaction checks passed direct stages, progress, first/last boundaries, keyboard
navigation, active-stage auto-scroll, feature switching, details reset, sticky Top,
reduced-motion Top, actual Low-poly/Lloyd step changes and remounts. SAM checks
covered 10 actual stages, placeholder labeling, empty-mask/final-source equality,
the correct empty-density insight and a completed real SlimSAM mask. Compiled-build
checks passed stage selection, Next, pixel equality, retained Lens DOM and working
Back/Forward handlers. No page errors were observed; Astro reduced-motion and canvas
readback advisories are informational warnings.

Representative screenshots (the development toolbar was hidden for capture):

- [Mobile / actual portrait photo + Delaunay](../output/playwright/tutorial-redesign/tutorial-redesign-mobile-photo.png)
- [Mobile / completed SAM mask](../output/playwright/tutorial-redesign/tutorial-redesign-sam-mobile.png)
- [Tablet / density](../output/playwright/tutorial-redesign/tutorial-redesign-768-landscape.png)
- [Desktop / completed SAM mask](../output/playwright/tutorial-redesign/tutorial-redesign-sam-desktop.png)
- [1920 desktop / density](../output/playwright/tutorial-redesign/tutorial-redesign-1920-landscape.png)

The same folder includes screenshots at every requested viewport, machine-readable
`results.json` and the CLI `run-code` QA routines. Layout routines use the generated
`/tmp/trace-{portrait,square,landscape,tall,wide}.png` fixtures (300×450, 320×320,
480×320, 200×800 and 800×180). No QA routine is bundled into the application.

## Local-network phone test

The **normal `npm run dev`** command printed:

- Local: **http://localhost:4321/**
- Network: **http://192.168.10.68:4321/**

The active Wi-Fi interface, `en0`, reported `192.168.10.68`. The listener was verified
on IPv4 `*:4321`. Both URLs returned HTTP 200 with the redesigned stage strip. A
browser opened the actual LAN URL, rendered a Lens result and selected Probability
in Tutorial (Step 4 of 8), with zero page errors. This verifies host-to-LAN-address
connectivity; a physical phone connection has not been observed.

1. Keep this Mac and iPhone on the same Wi-Fi/LAN, and leave `npm run dev` running.
2. Open **http://192.168.10.68:4321/** in iPhone Safari.
3. Upload/select an image in Lens on the phone, then tap Tutorial. Test the stage
   strip, image aspect ratio, feature switch, math disclosure and Previous/Next.
4. If Safari cannot connect, check macOS's incoming-connection prompt/firewall and
   whether guest Wi-Fi or network client isolation blocks device-to-device traffic.
   No firewall/router settings were changed here. Use the newly printed Network URL
   if the Mac's DHCP address or the server's port changes later.

Desktop and phone workspaces are independent because computation stays in each
browser. The tested plain HTTP LAN origin is not a secure context and has no
`crypto.randomUUID`; therefore the existing optional saved-trace reload cache is
unavailable there. Normal in-session Lens ↔ Tutorial navigation passed. That existing
trace/storage behavior was preserved per scope. Full reload restoration and physical
Safari QA remain follow-up work. This is a LAN development server, not a public or
production deployment; no production hosting behavior changed.
