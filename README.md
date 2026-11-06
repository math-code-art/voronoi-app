# VoroLens

Interactive Voronoi mosaics for **Algorithmic Forms** (Oceanside Museum of Art, August 2027).
Built by Math + Code + Art, UCLA Mathematics.

VoroLens started as a demo page on the [Math + Code + Art website](https://math-code-art.github.io/vorolens)
(that's **v0**). This repo is where it grows into a standalone exhibition piece.
See [docs/ROADMAP.md](docs/ROADMAP.md) for where v1 and v2 are headed.

## Run it locally

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
```

`npm run dev` also exposes the app on your local network and prints a **Network**
URL. On an iPhone connected to the same Wi-Fi, open that printed URL, make a Lens
result, then choose Tutorial. Keep the development server running; images and
workspace state stay within each device's browser. This is local development, not
a public deployment.

## What's here

| Path | What it is | Owner |
| --- | --- | --- |
| `src/pages/index.astro` | **Lens** page: Adaptive Sampling and SAM tabs | Winxon |
| `src/components/VoronoiMosaicDemo.astro` | Density → sampling → Voronoi → Lloyd pipeline (whole image) | Winxon |
| `src/components/SamMosaicDemo.astro` | Same pipeline restricted to SlimSAM object masks | Winxon |
| `src/components/workers/sam.worker.js` | SlimSAM in a Web Worker (transformers.js, WebGPU→WASM) | Winxon |
| `src/pages/tutorial.astro` | **Tutorial** page: the current Lens execution, real artifacts and optional mathematics | Chenchen |
| `src/styles/global.css` | Design tokens, including the UCLA blue/gold palette | — |

The two pages are **Lens** (`/`) and **Tutorial** (`/tutorial`). Legacy `/learn` URLs
redirect to Tutorial. `src/components/tutorial/` and `src/lib/trace/` display the actual
Lens computation without resampling. The previous `src/components/learn/` sample study
is preserved as historical work. See [the trace implementation report](docs/TUTORIAL_TRACE.md)
for artifact provenance, QA, storage/reload limits and preview status.

Everything runs client-side. Images never leave the browser. The SAM model weights
(~tens of MB) download from the Hugging Face CDN the first time someone opens the SAM tab.

## Colour palette

The palette tokens live at the top of `src/styles/global.css` (`--ucla-*`). They use the
official UCLA brand values for now. **If the hex codes shared in Slack differ, change them
there and nothing else.** Use gold as a fill (active tabs, highlights), not as text on
white, because it fails contrast.

## Working together

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first push. The short version:
**never commit to `main`.** Branch, push, open a PR, and get a review.
