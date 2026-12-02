# Meeting task list

The running list of what our meetings asked for. Add new items after each meeting, move them
between sections as they progress, and link the PR when one lands. The bigger picture (v1 and v2)
lives in [ROADMAP.md](ROADMAP.md).

Status key: `todo` · `in progress` · `in review` · `done` · `paused`

## Next steps

The plan from the meeting before Thanksgiving (November 2026), in order. Lens items are Winxon's and
Tutorial items are Chenchen's unless the table says otherwise.

**Dates:** last meeting of the year Tuesday 1 December. The 15 December meeting is cancelled. A
co-organizer visits the Oceanside Museum of Art on 30 December and will show them a demo, to work out
what equipment we need (tablet, laptop, projector). Meetings restart every other Tuesday from 19 January
2027.

### Before 1 December (done)

Small, visible fixes to show at the last meeting of the year. All four are on `main`.

| # | Item | Notes |
| --- | --- | --- |
| A1 | **American English everywhere** | Visitor text still has British spellings: "colours", "neighbouring", "centre" (style hints, tour card, More controls). Code comments can stay |
| A2 | **Privacy line on Upload and Download** | Add "Your photo stays on your device. Nothing is uploaded or stored." to the tour cards for Upload and Download. The Lens already says it under Upload |
| A3 | **Show points next to the picture** | Move the Show points switch out of More controls to just under the mosaic, as an on/off toggle |
| A4 | **Make the adaptive effect obvious** | Raise the default weights from 60/40 so the bird and flowers clearly get more, smaller cells than the background. Compare a few settings on the hummingbird and pick one |

### Before the museum visit (30 December)

| # | Item | Notes |
| --- | --- | --- |
| B1 | **Test on real phones** | iPhone and Android, Lens and Tutorial, both themes. Chenchen's phone reloaded the page while SAM was encoding. That wasn't reproduced on a laptop ([TUTORIAL_STABILITY_AND_CLARITY.md](TUTORIAL_STABILITY_AND_CLARITY.md)) |
| B2 | **Lighter SAM on phones** | Encoding is slow even on a laptop and crashes some phones. Options: a smaller encode size on phones, warning before the model downloads, or turning SAM off on low-memory devices with a clear message |
| B3 | **Controls beside the picture** | So visitors see the mosaic change while they move a slider. Desktop: More controls beside or floating over the mosaic. Phone: a bottom sheet, like the Tutorial's floating Previous and Next. Takes in the paused "Screen layouts" item. **In review:** Chenchen's `350f690` puts More controls beside the picture on desktop and below it on phones (not a bottom sheet). The slider-freeze fix is math-code-art/voronoi-app#11 |
| B4 | **Show points on the density map** | A points toggle on the Density map in More controls, so visitors can see that points gather where the map is gold. **In review** on `feature/density-points-scale`: the Show points button now also draws the points on the density map |
| B5 | **Normalized density with a color bar** | Scale the density map so its maximum is 1, and add a 0–1 color bar beside it. The map is already scaled to its own peak, so this is mostly the bar and a label. **In review** on `feature/density-points-scale`: a 0 / 0.5 / 1 color bar under the map, and a shorter caption |
| B6 | **A demo for the visit** | A deployed, stable build with a short script: portal, Lens, one style change, Tutorial. Plus a list of questions for the museum about screens and hardware |

### January 2027 (after 19 January)

| # | Item | Owner | Notes |
| --- | --- | --- | --- |
| C1 | **Fonts and type** | Winxon, Chenchen | The VoroLens title was temporary. Explore display and reading fonts, bold the key words in paragraphs, and give Tutorial headings more presence |
| C2 | **Tutorial progress bar** | Chenchen | Make the line for completed steps slightly thicker |
| C3 | **Shorter Tutorial wording** | Chenchen | Tighten paragraphs, and bold the important words |
| C4 | **Accessibility check with the department prompt** | Winxon, Chenchen | Run the accessibility prompt shared on Slack over the site. Then try it with VoiceOver on a Mac and an iPhone. Chenchen's pass ([ACCESSIBILITY_AND_INTERACTION.md](ACCESSIBILITY_AND_INTERACTION.md)) wasn't tested with a real screen reader |
| C5 | **Color-blind check** | Winxon | Keep UCLA blue and gold. Check every style, map and highlight for red–green pairs, using a color-blindness simulator |
| C6 | **Smoothing slider (optional)** | Winxon | A Gaussian smoothing control for the density map, if the map still looks noisy after A4 |
| C7 | **Advisor math and text review** | Advisors | Once the above lands, the advisors will read through the math and wording in detail |

### Still open from earlier

| # | Area | Item | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Tutorial | **Simplify steps 1–2.** Fewer words, more pictures, larger text. Not discussed at the November meeting, so raise it on 1 December | Chenchen | todo |
| 2 | Team | **Keep this list.** Update it after every meeting | Winxon | ongoing |
| 3 | Tutorial | **"Where's Voronoi?" gallery.** Honeycomb, Giraffe and Leaf in the Tutorial, each with a Voronoi map made by hand | Winxon | to discuss |
| 4 | Tutorial | **Explain the gallery in the Tutorial.** See [TUTORIAL_NATURE_NOTE.md](TUTORIAL_NATURE_NOTE.md) | Chenchen | todo |

## Paused (agreed but not started)

Pick these up in a later meeting. Do not start them without checking with the team first.

- **Explain the styles.** Delaunay for Low-poly; Lloyd relaxation for Honeycomb, possibly with a short animation.
- **Tutorial navigation polish.** Larger arrows, labels and headings; review the progress bar and back-to-top. The progress bar part is now C2.
- **Portrait and landscape images.** Lens layout that adapts to the photo's shape. Tall photos are now limited to 62% of the screen height.
- **Light/dark mode beyond the top bar.** Anything the top-bar toggle doesn't cover (for example, a dedicated dark palette for the mosaic presets).
- **Tour memory.** The tour remembers "already seen" in browser storage. Decide whether a cookie would suit better (for example, one that expires, or a kiosk reset between visitors), and whether either needs a notice for visitors.

## Lower-priority feedback

Small things raised in meetings or testing that nobody needs to do right now.

- Relaxing (Relax, Breathe, Honeycomb) evens out cell sizes, so detailed areas lose their smaller cells. Decided November 2026: keep Relax and Breathe as they are for now; revisit later.
- Rare sampler edge cases noted in `docs/TUTORIAL_IMAGE_GUIDED_PLACEMENT.md` (zero-chance prefix, Float32 plateaus, boundary rounding).
- Two unused components remain in `src/components/learn/` (`LloydIllustration`, `VoronoiProcessExplorer`).
- If the page is reloaded while scrolled down, the tour can open before the page scrolls back, so its first card points at a button hidden under the top bar. Starting the tour from the top works.
- Changes should go to `main` through a pull request (see CONTRIBUTING.md).

## Done

| Item | Meeting | PR |
| --- | --- | --- |
| Background on the Tutorial too, with a light version | November 2026 | 0b1e682 |
| Measurement detail choice (440 px by default, 220 px lighter) for sharper density and edges | November 2026 | 08549fb |
| Accessibility pass: skip link, tab keys, slider labels, SAM keyboard selection, Read Aloud, motion setting (not yet tried with a real screen reader) | November 2026 | 41031c2 |
| Portal, centred Lens, More controls, shared button style, framed mosaic, background | November 2026 | math-code-art/voronoi-app#5, #6 |
| Sharper Tutorial photos (1024 px instead of 220 px) | November 2026 | math-code-art/voronoi-app#6 |
| Tutorial shows the visitor's own Lens points, drawn by the same code as "Show points" | November 2026 | math-code-art/voronoi-app#2 |
| Guided tour of the Lens, with photo tips; starts on the first visit only | November 2026 | math-code-art/voronoi-app#2 |
| Light/dark toggle in the top bar: System → Light → Dark | November 2026 | math-code-art/voronoi-app#2 |
| Shared Voronoi engine, Grow / Relax / Breathe motion | October 2026 | math-code-art/voronoi-app#1 |
| Style presets: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | October 2026 | math-code-art/voronoi-app#1 |
| SAM selects one object by default, with a multi-select toggle | October 2026 | math-code-art/voronoi-app#1 |
| Tutorial explains the visitor's own Lens result (replaces Learn) | October 2026 | pushed to `main` (3f37c27) |
