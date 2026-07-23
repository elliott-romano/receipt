# DARKROOM ENGINEERING — Thermal Receipt Generator

A p5.js sketch that generates a **series** of ASCII thermal-receipt designs for
the *THREE.JS CONFERENCE — PARIS, FRANCE 2026*. Each receipt is sized for an
**80mm** thermal print area (576-dot printable width, variable length) and mixes
metadata, barcodes, QR blocks, and a halftone ASCII image.

This project is **design-only** — there is no printer/ESC-POS logic yet. The
document model (`src/receipt.js`) is deliberately renderer-agnostic so an
ESC/POS or image-export backend can be added later without touching the designs.

![preview](docs/preview.png)

## Run

It's static — serve the folder and open it:

```bash
python3 -m http.server 8099
# → http://localhost:8099
```

(A server is needed because the sketch measures the web font before drawing;
opening `index.html` via `file://` also works in most browsers.)

## Controls

| Key | Action |
| --- | --- |
| `←` `→` | Browse the series (each index is a template + seed) |
| `R` | Reseed the current design |
| `T` | Cycle to the next template for this slot |
| `G` | Toggle the gallery contact sheet |
| `S` | Save the current receipt as a PNG (full print resolution) |
| scroll | Pan (vertical in single view, horizontal in gallery) |

Deep links: `?gallery` opens the contact sheet, `?i=7` jumps to design 7.

## The designs

Five templates span the reference board (`src/templates.js`):

| id | name | vibe |
| --- | --- | --- |
| `classic` | CLASSIC THERMAL | dense Russian-thermal metadata + halftone image |
| `brutalist` | IMPORT / EXPORT | full-bleed knockout banners + barcode dividers |
| `gallery` | GALLERY EDITION | minimal whitespace + big repeated display type |
| `datastream` | DATASTREAM | maximal numeric read-out, engineering log |
| `ticket` | ADMIT ONE | hero event stub, QR + tear-off |

## How it fits together

```
index.html ─ loads p5 + the src modules in order
src/
  util.js       seeded RNG (mulberry32) + string helpers — everything is
                deterministic from one seed, so a series is reproducible
  glyphs.js     ASCII ramps (dark→light) + divider palettes
  ascii.js      procedural darkroom motifs (sphere/globe/triangle/rings/
                burst/aperture) + halftone image→ASCII sampler
  decor.js      decorative Code128-style barcodes + QR-like matrices
  receipt.js    the document model + builder DSL (COLS-wide char grid)
  data.js       deterministic conference content (items, taxes, IDs…)
  templates.js  the five layouts — pure (data, rng, art) → Receipt
  render.js     measures + paints a Receipt into a p5.Graphics buffer
  sketch.js     p5 glue: series browsing, gallery, reseed, save
```

The receipt is described as a list of typed **nodes** (`text`, `row`, `rule`,
`image`, `barcode`, `qr`, `banner`, `space`). Templates only build that list;
`render.js` measures it, sizes the variable-height buffer, then draws. Each glyph
is centred in a fixed grid cell so the monospace grid holds even when the font
falls back.

## Typography — Replica Mono

**Replica Mono LL** (Lineto) is the sole typeface, self-hosted from `fonts/`
(`ReplicaMonoLL-Regular.otf`, plus a `.woff` for the DOM). Two consumers:

- **HUD** (DOM) uses the CSS `@font-face` family `"Replica Mono"` (`style.css`).
- **Receipt canvas** loads the OTF as a **p5.Font** in `preload()` and draws
  with the font object directly (`canvasFont()` in `src/render.js`). This is
  deliberate — a CSS family-name string alone is unreliable for canvas `text()`
  and silently falls back to a serif, so the font object is used instead.

Only the Regular weight ships in the desktop delivery, so headings lean on size
and knockout bars for emphasis rather than a bold weight.

⚠️ Replica is **commercial** — the font binaries are git-ignored so they don't
get pushed to a shared repo. See `fonts/README.md`.

## Swapping in a real image

The halftone art is procedural so the sketch needs no assets. To use a real
logo instead, load it and hand it to the sampler:

```js
// in sketch.js preload()
window._customSource = loadImage("assets/logo.png");

// in render.js, replace makeSource(...) with:
const source = window._customSource || makeSource(p, rng, kind, 240);
```

`imageToAscii(p, source, { cols, ramp, contrast, gamma, invert })` returns the
ASCII rows; `ramp` is any key from `RAMPS` in `glyphs.js`.

## Notes

- Barcodes and QR blocks are **decorative** — they read as the real thing but
  are not valid Code128 / QR symbols.
- Print width is fixed at 576 dots (`PAPER_W` in `render.js`); height is derived
  from content.
