# Design note for Chenchen: explaining "Where's Voronoi?" in the Tutorial

**Owner:** Chenchen. **From:** Winxon. **Status:** not started; needs the nature points described below.

> **Update, November 2026:** Winxon has taken the gallery off the Lens. The Adaptive tab now opens on one default photo. The current thinking is that the gallery belongs in the Tutorial, where a Voronoi map made by hand shows how each picture from nature relates to Voronoi diagrams. The details below were written for the earlier Lens version, and need revisiting with that in mind.

## The feature

The Lens's Adaptive tab now opens on three photos from nature: **Honeycomb, Giraffe and Leaf**, under
the label "Where's Voronoi?". They replace the old Original and Density panels and the drawn sample.

Today, tapping a photo runs the normal Lens, so the computer places the points. The next step gives
each photo a hand-marked set of points, one for each real cell. The mosaic then grows from nature's
own centres, and a style called **Nature's cells** draws the Voronoi outlines over the photo so a
visitor can compare them with the real walls.

## The message

> **Nature follows the math, but not perfectly. There are always discrepancies.**

This is the main idea to get across, and the differences are part of the lesson. We should never say
that a honeycomb "is" a Voronoi diagram. A visitor should leave thinking: the math gets surprisingly
close, and the places where it doesn't are interesting too.

## What the Tutorial could do

The Tutorial already adds and removes steps depending on the run (Selection, Settling, Triangles). A
nature run could follow the same pattern:

| Step | For a run using nature's points |
| --- | --- |
| Image | Shown, with the photo's name |
| Light & edges, Chances | Skipped, because they didn't place these points |
| Points | These points mark the centres of the real cells in this photo |
| Regions | **The key step.** Each wall sits halfway between two neighbouring points. Compare it with the real wall: where do they agree, and where don't they? |
| Color | Only if the visitor chose a colour style |
| Result | As now |

If the visitor presses Resample or moves a slider, the computer places the points again, so it
becomes an ordinary run with all the usual steps.

"Explore the math" could add a short section on why things that grow outward from centres until they
meet end up with Voronoi-like walls.

## Discrepancies to look at

These come from looking at our three photos, and are starting points only. **Please check each
biological claim against a source before it ships.**

| Photo | What fits | Where it differs |
| --- | --- | --- |
| Honeycomb | Six-sided cells with shared walls | Cells are slightly uneven. The photo is taken at an angle, so perspective bends the fit. Walls have real thickness, while Voronoi walls are lines |
| Giraffe | Patches meeting neighbours along shared borders | Borders are wide and wobbly, and the patches follow a curved body, not a flat plane |
| Leaf | The smallest veins enclose cell-like areas | Large veins run straight across the leaf and don't sit halfway between anything. This is the loosest of the three |

## Questions for you

1. Should the per-photo sentence on the Lens and the Tutorial wording share one source of text, so they can't disagree?
2. Is a side-by-side or an overlay clearer for comparing real walls and Voronoi walls in the Regions step?
3. Is a single sentence per photo enough, or should "Explore the math" go into each one?

## Constraints

- Keep it short: one sentence per step, with the deeper material in "Explore the math".
- It should explain the visitor's own run, as the rest of the Tutorial does. Every picture comes from
  that Lens result.
- No new page or tab.
- The content-accuracy tests will need updating along with the wording.
- This overlaps with the "Simplify steps 1–2" work, so the two can be planned together.
