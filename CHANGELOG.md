# Changelog

What changed in each version of VoroLens, in plain language. The measurements behind these
changes are in [docs/SYSTEM_CHANGES.md](docs/SYSTEM_CHANGES.md).

## 0.1.0 (not released yet, planned for December 27, 2026)

The first public version. It grew out of the demo on the
[Math + Code + Art website](https://math-code-art.github.io/vorolens).

### Making a mosaic

- Turn a photo into a Voronoi mosaic. Use the photo provided or upload your own.
- Detailed areas get more, smaller cells. The starting settings were changed so this is easy to
  see on the default photo.
- Five styles: Mosaic, Stained glass, Tiles, Low-poly and Honeycomb.
- Grow builds the mosaic from a few cells to many. Relax moves each point toward the center of its
  cell once. Breathe keeps going until the cells settle.
- Relaxing follows the picture: detailed areas keep more points. Honeycomb evens out on purpose.
- Sliders for brightness, edges and the number of points. The picture changes while you drag.
- Switch the picture between Mosaic, Original and Density, a map of where points are likely to land. It
  changes while you drag a slider. Show the points on any of them.
- Short explanations of each button.
- Download the mosaic at up to 2048 pixels on its long side. Phones open the share sheet.

### Selecting an object

- The Segment Anything (SAM) tab turns only the object you tap into a mosaic. The rest stays a photo.
- Select one object at a time, or turn on Select multiple.
- Choose a position with the keyboard instead of tapping.
- The first visit to this tab downloads the selection model: about 40 MB on computers with WebGPU,
  or a lighter one of about 21 MB on phones, tablets and other browsers. The code to run it is another 3 to 6 MB.
- On phones, the model downloads only when you first select something. If it probably crashed the last
  time, the site says so and lets you try anyway.

### Learning how it works

- The Tutorial explains the mosaic you just made, step by step, using the same points and cells.
- The math is there for people who want it, and out of the way for people who don't.
- Read Aloud reads each step.

### Arriving and finding your way

- An opening screen with moving Voronoi cells and one Start button.
- A short guided tour on each tab. You can skip it or replay it.
- Light and dark themes, or follow the device.
- Fonts chosen for easy reading that come with the site, so nothing loads from Google.
- A Motion setting for people who prefer less movement.
- Keyboard controls, screen reader labels and a skip link.

### Speed

- Moving pictures are drawn in the background, so buttons and sliders stay quick.
- Drawing one frame is about 1.2 to 4 times faster than in the first version, measured on one
  Apple M4 laptop.

### Privacy

- Photos never leave the device. Nothing is uploaded.
- The last result is saved in the browser so it survives a refresh. Saved data, at the bottom of
  the page, clears it.

### Known limits

- Selecting objects works on an iPhone 13 Pro. Older iPhones and Android phones haven't been tried yet.
- The site hasn't been fully tested on phones, on museum hardware or with a screen reader.
- The first visit needs the internet, and so does the first use of the SAM tab.
