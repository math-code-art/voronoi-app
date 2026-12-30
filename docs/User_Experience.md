# User Experience

How a visitor moves through VoroLens, from scanning the QR code to leaving. For each stage: what brings
them there, what they find, and what leads them onward. Updated in December 2026 for version 0.1.0.

**Visitor:** a museum guest of any age, usually on their own phone, for about 2 minutes.

**Status key:** ✅ built · 🔶 planned · ⚠️ a weak spot in the flow (see [Where the flow breaks](#where-the-flow-breaks))

## The journey at a glance

```mermaid
flowchart TD
  A[Scan the QR code] --> B[Portal: Start]
  B --> C[Lens opens on the hummingbird]
  C --> D[Try photos and styles]
  D --> E[Watch it move]
  D --> F[Upload own photo]
  F --> E
  E --> G[Select one object: SAM tab]
  E --> H[Tutorial: how was this made?]
  G --> H
  H --> I[Back to the Lens]
  I --> D
  E --> J[Download and leave]
  H --> J
```

| Stage | Target time | Status |
| --- | ---: | --- |
| 1. QR code | 10 s | 🔶 |
| 2. Portal | 10 s | ✅ |
| 3. First look at the Lens | 10 s | ⚠️ |
| 4. Playing | 45 s | ✅ |
| 5. Own photo | 15 s | ✅ |
| 6. Selecting one object | optional | ⚠️ |
| 7. Tutorial | 30 s or more | ⚠️ |
| 8. Leaving | 5 s | ⚠️ |

Times are design targets, not measurements.

---

## 1. At the exhibit: the QR code 🔶

**What brings them here:** they're standing at the *Algorithmic Forms* exhibit at the Oceanside
Museum of Art. A placard near the work shows a QR code and a short invitation.

**What they do:** point their phone's camera at it and tap the link. The site opens in their phone's
browser, with nothing to install.

**What leads onward:** the page opening.

*Not yet designed:* the placard, its wording, the final address, and how well the site loads on the
museum's Wi-Fi.

## 2. The portal ✅

**What brings them here:** the QR link. This is the first thing they see.

**What they find:** the whole screen is a slowly moving Voronoi tessellation, with only a hovering
title (VoroLens), one sentence ("Explore the world through a new lens with mathematical wonder."), and a
Start button.

**What leads onward:** Start is the only thing to press.

The portal appears once per arrival. Reloading after pressing Start, or coming back from the Tutorial, doesn't
show it again. Neither does opening the Tutorial's address directly.

## 3. First look at the Lens ⚠️

**What brings them here:** pressing Start. The cells dissolve outward from the button in a wave of gold and
a mosaic of a hummingbird grows in behind them, in the Mosaic style. The first thing they see on the Lens is motion.

**What they find**, top to bottom:

| Element | Purpose | What leads them to it | What it leads to |
| --- | --- | --- | --- |
| Top bar: logo, Lens, Tutorial, theme button | Getting around; System → Light → Dark | Always visible | The Tutorial |
| Adaptive / SAM tabs ⚠️ | Two ways to work | Sit above the tool | The SAM tab (stage 6) |
| Take the tour | Replays the cards | Sits beside the tabs | The guided tour |
| Saved-work notice | Says a past result was restored | Only for returning visitors | Continuing that result |
| The mosaic | The main event | Grows in on arrival | Curiosity about what else it can do |
| Mosaic, Original, Density | Compare the mosaic with the photo, or see where points are likely to land | Right under the picture | Stage 4 |
| Show points | Shows the point behind each cell | Beside the picture switch | The Tutorial's Points step |
| Download | Keep the result | Beside Show points | Stage 8 |
| More controls | Motion buttons and sliders | Closed by default, for the curious. Opens beside the picture on computers and below it on phones | Stage 4 |
| Upload image | Use their own picture | Below the picture, with a privacy line | Stage 5 |
| Style chips and hint line | Change the look | Directly below | Stage 4 |
| Living background | Keeps the portal's world around the tool | Behind the Lens and Tutorial, dark blue with some gold edges in the dark theme, pale blue in the light theme | Nothing. It stays quiet |
| Footer: credits, Saved data | Project details; clear stored results | End of the page | Museum and project links |

**The guided tour** starts by itself the first time they see a tab, once the mosaic has finished growing, and
it remembers once it's been seen.
Each card points at one thing, and any card can be dismissed:

1. **Use your own photo:** start with the default picture, or upload one.
2. **Pick a style:** the same points, a new look.
3. **Your mosaic:** every cell takes the color of its point. Switch to Original or Density to compare.
4. **More controls (optional):** motion and the sliders.
5. **Save it, then see how it works:** Download and the Tutorial.

**What leads onward:** the moving mosaic, and the styles beneath it.

Resting the mouse on a button for a second explains what it does. Touch screens show the same text as a list
in More controls. The picture stays in view while the sliders move, so visitors see the mosaic change.

## 4. Playing ✅

**What brings them here:** the first thing that catches their eye after the mosaic grows in.

| They do | They see | What it invites next |
| --- | --- | --- |
| Tap a style | The look changes and it animates in | Comparing styles |
| Tap Grow | Cells appear from coarse to fine | Relax |
| Tap Original or Density | The photo, or a map of where points are likely to land | Moving a slider while watching the map |
| Tap Relax ×1 | Points glide toward the center of their cells | Tapping it again, then Breathe |
| Tap Breathe | Points keep moving until they settle. Cells stay small where the picture has detail, except in Honeycomb, which evens out | Show points |
| Turn on Show points | The point behind each cell appears | The Tutorial's Points step shows these same dots |
| Tap Resample | A new set of points | Comparing |
| Open More controls | Motion buttons, and sliders for darkness, edges, number of points | Experimenting |

🔶 *Planned:* **Where's Voronoi?**, a small gallery in the Tutorial. Each nature photo will have a Voronoi map made by hand,
to show how that picture relates to Voronoi diagrams. One honest line explains how close the match is:
nature follows the math, but not perfectly.

When the motion stops, a sharp 2048 px copy quietly replaces the 512 px one, ready for downloading.

**What leads onward:** wanting to try their own picture, or wondering how it works.

## 5. Their own photo ✅

**What brings them here:** they've seen what it does to a hummingbird, and want to see it on something of
theirs. The first tour card mentions good photos: one clear subject, good light.

**What they do:** tap Upload image and choose or take a photo. It stays on their device and a note under
the button says so. Their mosaic grows in, at the photo's own shape.

**What leads onward:** every style and motion works on it, and Download is right there.

## 6. Selecting one object (SAM tab) ⚠️

**What brings them here:** the second tab, "Segment Anything (SAM)". Nothing currently suggests when or why
to try it.

**What they find:** three sample photos, and a five-card tour the first time: upload, click an object,
Select multiple, Clear selection, save. The first time, the selection model downloads, with a progress message.
Computers start the download when the tab opens. Phones wait for the first tap, and use a lighter model.

**What they do:** tap an object. "Segmenting…" appears, then only that object turns into a mosaic and the rest
stays a photograph. By default each tap replaces the selection; Select multiple adds to it. If the browser probably ran
out of memory last time, a message says so and offers Try anyway.

**What leads onward:** styles and motion work here too, and the Tutorial gains a step about their selection.

## 7. The Tutorial ⚠️

**What brings them here:** the Tutorial link in the top bar or the last tour card. It's the visitor's own result being explained, so the question "how did it do that?" is
answered with their picture.

**What they find:** "Your image, step by step", with a row of numbered steps, a progress bar, and Previous and Next.

| Step | Appears | What it shows |
| --- | --- | --- |
| Image | Always | The picture behind their result |
| Selection | SAM only | The shape the model selected |
| Light & edges | Always | The two clues the computer reads |
| Chances | Always | Where points are likely to land |
| Points | Always | The same dots as Show points on the Lens |
| Settling | After Relax or Breathe | How a point moved |
| Regions | Always | Every location belongs to its nearest point |
| Color | Always | How each region gets its color |
| Triangles | Low-poly only | The connections between points |
| Keep in selection | SAM only | The mosaic limited to the selection |
| Result | Always | Their finished picture |

Each step has a picture, a short explanation and an optional **Explore the math** section for those who want
more. Read Aloud can read each step. 🔶 *Planned:* simpler steps 1–2, and an explanation for the nature photos.

If they arrive before making anything, a message sends them to the Lens first.

**What leads onward:** Next, step by step, then Return to Lens at the top of the page.

## Back at the Lens ✅

**What brings them here:** Return to Lens or the top bar.

**What they find:** exactly what they left, with any animation resuming where it stopped. There's no portal
and no repeated tour.

**What leads onward:** now that they know how it works, trying something different.

## 8. Leaving ⚠️

**What brings them here:** their two minutes are up.

**What they do:** tap Download to keep the picture (phones open the share sheet), or simply close the tab. Their last result is kept in
that browser, and Saved data in the footer clears it. If they scan the code again, the portal greets them and
their result is waiting behind it.

🔶 *Later (v2):* a postcard-sized export with the exhibition credit.

## In the museum: kiosk 🔶

*Not built yet.* The plan for a shared screen: Upload is hidden, so the Adaptive tab offers only the default photo.
After a period of no touches, the Lens resets and returns to the portal, which doubles as the screen that draws
the next visitor in. *To decide first:* whether visitors need a choice of pictures there.

---

## Where the flow breaks

These are places where today's experience doesn't yet lead naturally to the next step. Each suggestion reuses
something already on the page. Apart from the two marked ✅, none are decided or built.

| # | Where | Problem | Suggested direction |
| --- | --- | --- | --- |
| 1 | Arrival | ✅ *Solved by the portal.* It used to be a static page with a lot to read and no clear first move | Done |
| 2 | Lens top | ✅ *Solved.* The two paragraphs are gone, and a large title in the theme's blue-to-gold gradient leads the page | Done |
| 3 | Lens | Controls are all equally loud; there's no clear order. The tour only partly solves this | One clear first action, planned for 2027 |
| 4 | Lens → Tutorial | The route is now very quiet: only the top-bar link and the last tour card | A link under the mosaic, such as "How this image was made" |
| 5 | Tabs | "Adaptive Sampling" and "Segment Anything (SAM)" are technical names, and nothing says why to switch | Plain names, like "Whole picture" and "Choose an object" |
| 6 | Lens wording | `w_b`, `w_e` and "Saved local workspace restored. Presentation motion is paused" read like developer language | Plain wording |
| 7 | Tutorial's end | On the last step, Next is simply disabled, so the journey stops | Make it "Back to your mosaic" and offer Download |
| 8 | Leaving | Download saves a file, but nothing marks the end of the experience | A short closing moment after Download or at the Tutorial's end |
| 9 | QR code | The placard, address and museum Wi-Fi aren't planned | Plan with the kiosk work |
