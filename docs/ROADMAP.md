# VoroLens roadmap

**Target:** Algorithmic Forms, Oceanside Museum of Art, August 2027.
**Audience:** museum visitors of every age, including kids, mostly on a kiosk or their own phone, for about 2 minutes each.

The theme that ties the versions together: **v0 shows a Voronoi mosaic. v1 lets you watch one happen. v2 lets you play inside one.**

---

## v0: Demo (done, this repo's starting point)

Ported from math-code-art.github.io/vorolens.

- Adaptive sampling: luminance + Sobel density → weighted seeds → Voronoi → Lloyd relaxation
- SAM tab: SlimSAM in a Web Worker, so visitors can click an object and mosaic only that object
- Upload / download, sliders for `w_b`, `w_e`, `N`
- UCLA blue/gold palette, original education stubs (since retired in favor of Tutorial)

Limits: the two demos copy the same ~250-line engine, rendering is CPU-only at 512 px, the
UI speaks in parameters (`w_b`) instead of plain language, and it's built for a laptop, not a kiosk.

---

## v1: Living Mosaic (exhibition-ready; feature freeze ~April 2027)

Goal: a polished page that a 10-year-old and a mathematician both enjoy in 2 minutes.

### Engine
- **One shared engine** (`src/lib/voronoi/`): density, sampling, nearest-seed, Lloyd. Both Lens tabs import it; Tutorial now consumes the same computation’s process data; see [the trace milestone](TUTORIAL_TRACE.md).
- **Move compute into a worker** so sliders never stutter, and raise the mosaic to 1024 px or more.

### Make the math visible (Winxon + Chenchen)
- **Animated relaxation.** Seeds glide toward their centroids instead of jumping, so visitors *see* the cells settle. Add a play/pause "breathe" toggle.
- **Grow mode.** Seeds appear one at a time, so the mosaic builds itself in front of you.
- **Tutorial connected to Lens outputs (first milestone implemented).** Explain the visitor’s current image, mode, mask, style, parameters, and intermediate geometry from the same Lens computation. Keep mathematical detail optional; do not generate an unrelated point set.

### Nature connections, for younger visitors (from the kickoff meeting)
- **"Where's Voronoi?" gallery.** Photos of a honeycomb, dragonfly wing, giraffe skin, leaf veins, cracked mud, and plant cells. Tap one to overlay the Voronoi diagram that fits it.
- **Spot-the-pattern game.** Visitors pick which of 4 photos is "Voronoi-like," then get a one-line explanation of *why* (bees, cells, and cracks all divide space between neighbours).

### Style presets (more fun than sliders)
Plain-language presets that sit above the raw sliders, which move to an "Advanced" drawer:
- **Stained glass:** dark lead lines between cells
- **Tile mosaic:** grout gaps with slight colour jitter
- **Low-poly:** the Delaunay triangulation, Voronoi's dual. It pairs nicely with a Tutorial section.
- **Honeycomb:** heavy relaxation in gold and amber

### Museum-ready
- **Kiosk mode** (`?kiosk`): fullscreen, big touch targets, attract loop when idle, auto-reset after 60 s, upload hidden.
- **Camera snapshot.** Take a selfie, get a mosaic of yourself. Processing stays on the device, so no images are stored.
- Accessibility pass (contrast, keyboard, reduced motion), plus testing on the actual kiosk hardware.

---

## v2: Play Inside It (stretch for the exhibition, then beyond)

Goal: an installation, not just a page. Pick 1–2 of these for August 2027 depending on what the museum's space allows. The rest come after.

- **Live mirror.** The webcam becomes a real-time Voronoi mosaic at 30 fps, computed on the GPU with the jump-flood algorithm. Movement pulls seeds toward you, so visitors wave and the cells follow. This is the strongest "wow" for a gallery wall.
- **Shared wall.** A projected mosaic where each visitor scans a QR code and drops a seed from their phone. The wall slowly becomes a portrait of everyone who visited.
- **Different distances.** Toggle Euclidean, taxicab, or Chebyshev distance, or weighted/power diagrams, and watch the cells turn into diamonds and squares. A playful way into "what does *distance* mean?"
- **Living tissue.** Seeds behave like particles with soft repulsion and growth, so the mosaic divides and heals like cells in tissue. It ties directly to the nature theme.
- **3D forms.** Voronoi fracture of a solid. Export an STL for a 3D-printed piece that sits next to the screen. This fits the exhibition title, *Algorithmic Forms*, literally.
- **Take it home.** A postcard-sized export with the exhibition credit, and a QR code that opens the visitor's mosaic on their phone. Later: an offline-capable PWA, the first step toward the downloadable app.

---

## Suggested order

| When | Milestone |
| --- | --- |
| Nov 2026 (next meeting) | Repo live, everyone invited, Chenchen's `feature/math-content` branch open, palette confirmed against Slack hex codes |
| Dec 2026 – Jan 2027 | Shared engine refactor, animated relaxation, Tutorial process explanations |
| Feb – Mar 2027 | Nature gallery + game, style presets, kiosk mode |
| Apr 2027 | **v1 freeze.** Test on museum hardware, choose v2 stretch item(s) |
| May – Jul 2027 | v2 stretch build, content proofreading, museum review |
| Aug 2027 | Exhibition |
