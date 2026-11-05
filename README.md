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

## What's here

| Path | What it is | Owner |
| --- | --- | --- |
| `src/pages/index.astro` | **Lens** page: Adaptive Sampling and SAM tabs | Winxon |
| `src/components/VoronoiMosaicDemo.astro` | Density → sampling → Voronoi → Lloyd pipeline (whole image) | Winxon |
| `src/components/SamMosaicDemo.astro` | Same pipeline restricted to SlimSAM object masks | Winxon |
| `src/components/workers/sam.worker.js` | SlimSAM in a Web Worker (transformers.js, WebGPU→WASM) | Winxon |
| `src/pages/tutorial.astro` | **Tutorial** page: visual process explorer and mathematical explanations | Chenchen |
| `src/styles/global.css` | Design tokens, including the UCLA blue/gold palette | — |

The two pages are **Lens** (`/`) and **Tutorial** (`/tutorial`). Legacy `/learn` URLs
redirect to Tutorial. The components in `src/components/learn/` are still used by
Tutorial; the directory name is historical.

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
