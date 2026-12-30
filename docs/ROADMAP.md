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

Status as of December 2026: ✅ done · ⚠️ partly done · ⬜ not started.

### Engine
- ✅ **One shared engine** (`src/lib/voronoi/`): density, sampling, nearest-seed, Lloyd. Both Lens tabs import it; Tutorial now consumes the same computation’s process data; see [the trace milestone](TUTORIAL_TRACE.md).
- ✅ **Paint the mosaic in a worker** so sliders and motion never stutter. Moving frames (Grow, Relax, Breathe, slider drags) are painted in a worker at 512 px, with a goal of **at least 24 fps at 512 px**, the projector's refresh rate. Once the image stops changing, the worker paints one sharp 2048 px copy for display and download. The Tutorial still captures the 512 px frame. Re-check speed on the museum's hardware.

### Make the math visible (Winxon + Chenchen)
- ✅ **Animated relaxation.** Seeds glide toward their centroids instead of jumping, so visitors *see* the cells settle. Breathe keeps going until they do.
- ✅ **Relaxation that follows the picture** (added December 2026). Each cell's center is weighted by the density, so cells become regular but stay small where the picture has detail. Honeycomb evens out on purpose. See [the measurements](SYSTEM_CHANGES.md#december-2026-relaxing-follows-the-picture).
- ⚠️ **See the density on the main picture.** Done: switch between Mosaic, Original and Density while moving the sliders. Still to do: a smoothing slider for the density.
- ✅ **Grow mode.** Seeds appear one at a time, so the mosaic builds itself in front of you.
- ✅ **Tutorial connected to Lens outputs.** Explain the visitor’s current image, mode, mask, style, parameters, and intermediate geometry from the same Lens computation. Keep mathematical detail optional; do not generate an unrelated point set. Since November 2026 the points step shows the same points as the Lens's "Show points".

### Nature connections, for younger visitors (from the kickoff meeting)
- ⬜ **"Where's Voronoi?" gallery, moving to the Tutorial.** Photos from nature (honeycomb, giraffe skin and a leaf to start), each with a Voronoi map made by hand to show how that picture relates to Voronoi diagrams. It's no longer on the Lens, which now opens on one default photo. The Tutorial should be honest that nature follows the math, but not perfectly.
- ⬜ **Spot-the-pattern game.** Visitors pick which of 4 photos is "Voronoi-like," then get a one-line explanation of *why* (bees, cells, and cracks all divide space between neighbors).

### ✅ Style presets (more fun than sliders)
Plain-language presets that sit above the raw sliders, which moved into More controls:
- **Stained glass:** dark lead lines between cells
- **Tile mosaic:** grout gaps with slight color jitter
- **Low-poly:** the Delaunay triangulation, Voronoi's dual. It pairs nicely with a Tutorial section.
- **Honeycomb:** heavy relaxation in gold and amber

### Museum-ready
- ⬜ **Kiosk mode** (`?kiosk`): fullscreen, big touch targets, attract loop when idle, auto-reset after 60 s, upload hidden.
- ⬜ **Camera snapshot.** Take a selfie, get a mosaic of yourself. Processing stays on the device, so no images are stored.
- ⚠️ **Accessibility pass** (contrast, keyboard, reduced motion, screen readers, color blindness), plus testing on the actual kiosk hardware. Chenchen's November pass covered keyboard use, labels, a skip link, Read Aloud and a motion setting ([ACCESSIBILITY_AND_INTERACTION.md](ACCESSIBILITY_AND_INTERACTION.md)). Still to do: a real VoiceOver test, the department's accessibility prompt, a color-blind check, and hardware tests.
- ✅ **Guided tour** (added November 2026): dismissible cards that walk first-time visitors through the Lens, including photo tips.
- ✅ **Light/dark toggle** (added November 2026): System → Light → Dark in the top bar.
- ⚠️ **Phones.** Selecting an object works on an iPhone 13 Pro since December 2026, with a lighter model. Older iPhones and Android phones still need testing.

### Arrival
- ✅ **Portal screen** (added November 2026)**.** The first thing a visitor sees when they open the address: a mesmerizing, animated Voronoi tessellation filling the screen, with only a hovering title (VoroLens), a one-sentence summary and one Start button. Start leads into the Lens. See [User_Experience.md](User_Experience.md) for where it fits in the visitor's path.

---

## v2: Play Inside It (stretch for the exhibition, then beyond)

Goal: an installation, not just a page. Pick 1–2 of these for August 2027 depending on what the museum's space allows. The rest come after.

- **WebGL engine (do this first; Live mirror depends on it).** Draw the mosaic on the graphics card instead of the CPU if performance is necessary for Live Mirror, reusing the worker's message setup. **Performance goal: at least 24 fps at 512 px**, which matches the projector's refresh rate, measured on the museum's actual hardware.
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
| Oct – Nov 2026 ✅ | Repo live, shared engine, animated relaxation, style presets, Tutorial connected to the Lens, guided tour, light/dark toggle, mosaic painting in a worker (2048 px), portal, Lens revamp phases 1–3, sharper Tutorial, accessibility pass |
| Nov – Dec 2026 | ✅ Built (see [MEETING_TASKS.md](MEETING_TASKS.md)): American English, privacy line, Show points under the picture, clearer adaptive defaults, controls beside the picture, density color bar, weighted Lloyd, the Mosaic / Original / Density switch, new fonts, SAM on phones. **Still to do:** open the repo and publish version 0.1.0 on GitHub Pages. **30 Dec: museum visit** |
| Jan 2027 | Meetings restart in the week of 19 or 26 Jan. Smoothing slider. Tutorial fonts and wording, more phone tests, accessibility prompt and VoiceOver test, color-blind check; simplify Tutorial steps 1–2; kiosk mode; camera snapshot |
| Feb – Mar 2027 | Cleaner SAM selections; nature gallery + spot-the-pattern game; paused layout items (phone/tablet/desktop) |
| Mar – Apr 2027 | Finish the UI revamp phases. Accessibility review with real assistive technology. **v1 freeze (April).** Test on museum hardware, choose v2 stretch item(s) |
| May – Jul 2027 | v2 stretch build, content proofreading, museum review |
| Aug 2027 | Exhibition |
