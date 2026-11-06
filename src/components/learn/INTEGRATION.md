# Historical sample Tutorial notes

The live Tutorial now consumes actual Lens execution data. See
[the implemented trace contract](../../../docs/TUTORIAL_TRACE.md).
The sample components in this directory are preserved historical work and are no
longer imported by the active Tutorial route. `/learn` remains a redirect only.

The following notes describe the previous sample study and its original limitations.

## Current dependencies and the future Lens data flow

The existing Tutorial is an explicitly labeled sample study, not a trace of the
visitor's current Lens result. It does not depend on data or styles from the
removed page. Its current inputs and limitations are:

- `VoronoiProcessExplorer.astro` loads the fixed hummingbird image at
  `public/samples/sam_sample2.jpg`, also available to Lens. Keep this shared asset.
- `tutorial-pipeline.ts` independently computes sample luminance, Sobel edges,
  density, points, cells and colors. Its fixed weights are brightness **0.6** and
  edges **0.4**, with **320** sites and PRNG seed **1731**. The five views share
  that one sample point set; it is not the point set used by a visitor's Lens.
- Sample geometry uses clipped polygons; Lens uses its existing shared engine.
  Static stage captions describe the basic mosaic rule, not every style preset.
- `LloydIllustration.astro` uses a separate ten-site educational before/after
  example unless actual movement data is supplied. The mode diagrams in
  `tutorial.astro` are illustrative masks, not SAM predictions.
- `tutorial-state.ts` is an optional same-document consumer for supplied source,
  density, sites, labels, mosaic, weights, point count and mask information. No
  current Lens publisher is installed. Its legacy contract has no selected
  style/filter identifier and no cross-page handoff. Navigating to Tutorial
  currently loads the sample study; it does not transfer Lens state.

Future work must capture a consistent snapshot from the **actual Lens computation**:

1. The visitor's image and source identity, active Adaptive/SAM mode, selected
   objects, and actual mask. Distinguish model masks, temporary placeholders and
   no selection; never imply SAM was used in Adaptive mode.
2. Selected style/filter and preset, actual brightness/edge/point settings, and
   any resolved rendering parameters. Do not substitute the sample's defaults.
3. Actual luminance/edges/density, sampled sites, nearest-site ownership and
   geometric intermediates for the same revision. Reuse them instead of drawing
   another random point set and attributing it to Lens.
4. Actual before/after site movement and the active seed count during animations,
   plus the final rendered output including style and mask compositing. Confirm
   labels belong to the displayed partition; mark unavailable stages honestly.
5. A deliberate cross-page handoff and revision lifecycle. A `window` event alone
   cannot survive navigation. Do not persist large image buffers unnecessarily.

Current main stores engine data in the private `mosaic.s` object from
`createMosaic()` (`rgba`, `W`, `H`, `lum`, `edge`, `dens`, `seedX`, `seedY`, `n`,
`label`, `mask`, `wb`, `we`, `style`, `grid` and `acc`) and animates it through
`createMotion()`. Image identity, selected preset and SAM prompt/model status also
live in the UI closures. The selected style ID cannot be recovered reliably from
style output alone. Exposing these consistently and adapting the consumer contract
are a future milestone; this cleanup implements none of that system.

## Historical publisher draft (not current integration instructions)

The proposal below predates the extracted engine and uses the old UI variable
names from Tutorial commit `bbe49fb`. It is retained as reference, not as code to
paste into current main. The current engine and animation lifecycle above must be
considered before implementing any publisher. No Lens algorithms, controls, or rendering have been
changed for this cleanup.

## Current status

`/tutorial` is a complete, independent sample study. It does **not** follow an image
uploaded on `/`, and it says so on the page. The existing demo variables live in
private script closures. No state publisher, homepage mounting point, or cross-page
state store exists. None of the protected demo files has been changed.

`VoronoiProcessExplorer.astro` now accepts a same-document event contract. In live
mode it only paints supplied outputs: it never samples seeds, finds nearest sites,
loads SAM, or adds sliders. Its standalone sample computation is skipped entirely.
The sample-only `tutorial-pipeline.ts` remains available for the independent Tutorial
page and the explicitly illustrative geometry.

## Pre-engine data names (historical)

| Tutorial input | Existing Adaptive / SAM variable | Currently public? |
| --- | --- | --- |
| Working source image | `src`, `srcData`, `W`, `H` | Adaptive has an original canvas in the DOM; internal source remains private |
| Actual weights and point count | `wb`, `we`, `N` | Input values are in the DOM; internal values remain private |
| Density | `dens` | Private; Adaptive also has its rendered density canvas |
| Seeds | `seedX`, `seedY` | Private in both modes |
| Pixel ownership | `label` | Private in both modes; SAM labels outside the mask are not meaningful |
| Final rendered output | `mosCanvas` | Public canvas in both modes |
| Lloyd movement | Existing sites before/after `relax()` | Private; no cumulative iteration counter exists |
| Selection | SAM `mask`, `prompts`, `samMask`, `hasObjectMask()` | Private; actual mask can be a model result, placeholder, or empty |

Reading public canvases and sliders alone cannot reconstruct the actual sampled
points or ownership. The consumer deliberately does not reverse-engineer them or
rerun a second mosaic pipeline.

## Pre-engine publisher example (historical)

This is proposed source, **not an installed hook**. Add the helper inside each
demo's existing script closure, after its state variables are initialized and
before its initial render. It borrows the current arrays/canvases for the duration
of synchronous event delivery; consumers never mutate them. No image encoding,
model call, or additional mathematical computation is needed.

Adaptive producer:

```js
let tutorialRevision = 0;
function publishTutorial(reason, changed) {
  window.dispatchEvent(new CustomEvent('mca:voronoi-state-updated', {
    detail: {
      version: 1,
      mode: 'adaptive',
      revision: ++tutorialRevision,
      reason,
      changed,
      width: W, height: H,
      source: src,
      mosaic: mosCanvas,
      density: dens,
      sites: { x: seedX, y: seedY },
      labels: label,
      settings: {
        brightnessWeight: wb,
        edgeWeight: we,
        seedCount: N,
      },
    },
  }));
}
window.addEventListener('mca:voronoi-state-request', event => {
  if (!['any', 'adaptive'].includes(event.detail?.mode)) return;
  if (srcData && grid) {
    publishTutorial('replay', ['image', 'density', 'sites', 'regions', 'mosaic']);
  }
});
```

For SAM, use the same helper with `mode: 'sam'`, the request filter `'sam'`, and
include this additional field in `detail`:

```js
selection: {
  kind: prompts.length === 0 ? 'none'
    : (useSam && samMask && hasObjectMask()) ? 'sam' : 'placeholder',
  mask,
},
```

Publish **after** the completed mosaic render, while all arrays describe that same
render. All payload fields are supplied every time, even when only one output
changed. `changed` identifies which previews require repainting:

| Action / existing call site | `reason` | `changed` |
| --- | --- | --- |
| Initial render, sample change, or completed upload | `image` | `['image', 'density', 'sites', 'regions', 'mosaic']` |
| Weight / point-count change, after `fullUpdate()` finishes | `parameters` | `['density', 'sites', 'regions', 'mosaic']` |
| Resample handler, after `renderMosaic()` | `resample` | `['sites', 'regions', 'mosaic']` |
| Lloyd handler, after `computeSeedColors(); assign(); renderMosaic()` | `relax` | `['sites', 'regions', 'mosaic']` |
| Show-points handler, after `renderMosaic()` | `display` | `['mosaic']` |
| SAM click, clear, or returned mask, after `fullUpdate()` | `selection` | `['density', 'sites', 'regions', 'mosaic']` |

One small way to avoid duplicate publications is to let `fullUpdate` accept an
optional metadata-only reason, defaulting to `'parameters'`, and publish once at
its end. Source-load calls pass `'image'`; SAM mask/selection calls pass
`'selection'`. Resample, Lloyd, and show-points handlers publish at their own ends.
The body and order of the mathematical operations remain unchanged.

Increment `revision` for every publication, including replay. On image changes,
always include `'image'`, even when the dimensions are unchanged. SAM clear events
must carry the zero mask and `kind: 'none'`. Mask changes include `'regions'` so
stale labels outside a selection are never drawn.

The consumer validates dimensions and array lengths, ignores stale/malformed
states, and copies outputs into its own preview canvases synchronously. History
retains only a small copy of the preceding sites, labels, mask and settings. A
`reason: 'relax'` publication uses that history to show **actual** before/after
movement, without recomputing centroids or cell ownership. The history requires
uninterrupted publications for each action; no cumulative Lloyd count is invented.
A different subsequent action clears the old movement comparison.

## Earlier same-page mounting proposal (historical)

Import this in `src/pages/index.astro`:

```astro
import VoronoiProcessExplorer from '../components/learn/VoronoiProcessExplorer.astro';
```

Inside the existing Adaptive panel, directly after `<VoronoiMosaicDemo />`:

```astro
<VoronoiProcessExplorer id="adaptive-process" mode="adaptive" compact />
```

Inside the existing SAM panel, directly after `<SamMosaicDemo />`:

```astro
<VoronoiProcessExplorer id="sam-process" mode="sam" compact />
```

Each instance filters its own mode, uses unique IDs, requests a current-state
replay, and waits for real demo data. It does not generate an unrelated fallback
study in these live-only mounts. Neither mount changes the existing tab behavior.
The current Tutorial page uses the same component without `mode`, so it can remain
an independent sample study.

## Page navigation

A `window` event cannot survive navigating from `/` to `/tutorial`, or reach another
tab. This implementation intentionally uses no localStorage/sessionStorage, image
buffers in URLs, BroadcastChannel, or polling. Mounting beside the demo provides
the simplest reliable live experience once the owner adds the hook. Cross-page
continuity would need a separately approved shared-lifecycle or explicit transfer
feature. It is **not implemented** and is not claimed by the Tutorial page.

## Verification scope

The independent sample, interactions and responsive layouts are checked directly.
The consumer can be tested with explicitly synthetic protocol fixtures for image,
weight, point-count, Lloyd and mask changes. Such fixtures validate the consumer,
not synchronization with the unmodified private demos. End-to-end live demo
synchronization remains pending the publisher and mounts above.
