/* ------------------------------------------------------------------ *
 *  sketch.js — p5 glue: browse a deterministic SERIES of receipts,
 *  reseed, swap templates, view a gallery contact sheet, save PNG.
 *
 *  The buffers are rendered once and cached; draw() only blits + pans,
 *  so it stays smooth even with long receipts.
 * ------------------------------------------------------------------ */

let index = 0; // position in the series
const overrides = {}; // { [i]: {t?, seed?} } — reseeds / template swaps
const cache = new Map(); // "t:seed" -> render result
let fontsReady = false;
let replicaFont = null; // p5.Font — the canvas draws with this object directly

let mode = "single"; // "single" | "gallery"
let scrollY = 0; // vertical pan (single)
let scrollX = 0; // horizontal pan (gallery)

const SERIES_SEED = "DARKROOM-ENGINEERING/THREEJS-PARIS-2026";
const GALLERY_COUNT = 8;

/* ---- series resolution ------------------------------------------- */

function designFor(i) {
  const o = overrides[i] || {};
  const t = o.t ?? ((i % TEMPLATES.length) + TEMPLATES.length) % TEMPLATES.length;
  const seed = o.seed ?? hashString(`${SERIES_SEED}#${i}`);
  return { t, seed };
}

function getRender(i) {
  const { t, seed } = designFor(i);
  const key = `${t}:${seed}`;
  if (!cache.has(key)) {
    cache.set(key, renderReceipt(window._p, TEMPLATES[t], seed));
  }
  return cache.get(key);
}

/* ---- p5 lifecycle ------------------------------------------------ */

// Load Replica Mono as a p5.Font BEFORE setup so every canvas/graphics draws
// with the font object directly — this is what actually forces the receipt
// canvas onto Replica (a CSS @font-face family string alone is unreliable for
// canvas text() and was silently falling back to a serif).
function preload() {
  replicaFont = loadFont(
    "fonts/ReplicaMonoLL-Regular.otf",
    () => {},
    () => {
      replicaFont = null; // fall back to the CSS stack if the file is missing
    }
  );
  window.REPLICA_FONT = replicaFont;
}

function setup() {
  window._p = this instanceof p5 ? this : window;
  window.REPLICA_FONT = replicaFont;

  // Optional deep-link: ?gallery or ?i=<n> to jump into a design/view.
  const q = new URLSearchParams(window.location.search);
  if (q.has("gallery")) mode = "gallery";
  if (q.has("i")) index = Math.max(0, parseInt(q.get("i"), 10) || 0);

  const c = createCanvas(windowWidth, windowHeight);
  c.style("display", "block");
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));
  imageMode(CORNER);
  noLoop();

  // preload() already loaded Replica Mono, so we can measure + render now.
  // boot() is idempotent (clears the cache), so a re-run is always safe.
  const boot = () => {
    fontsReady = true;
    _fontRatio = null; // force re-measure with the loaded font
    cache.clear();
    updateHud();
    redraw();
  };
  boot();
  // Belt-and-braces: if the CSS-stack fallback is in play, re-render once the
  // document's own fonts settle.
  if (!replicaFont && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  redraw();
}

function draw() {
  background(23, 24, 27);
  if (!fontsReady) {
    fill(120);
    textAlign(CENTER, CENTER);
    textSize(13);
    text("rendering…", width / 2, height / 2);
    return;
  }
  if (mode === "single") drawSingle();
  else drawGallery();
}

/* ---- single view ------------------------------------------------- */

function fitScaleFor(buf) {
  const targetW = constrain(width * 0.34, 360, 520);
  return targetW / buf.width;
}

function drawSingle() {
  const r = getRender(index);
  const buf = r.buffer;
  const s = fitScaleFor(buf);
  const dispW = buf.width * s;
  const dispH = buf.height * s;

  const x = (width - dispW) / 2 + 90; // nudge right of the HUD
  const maxScroll = max(0, dispH - height + 60);
  scrollY = constrain(scrollY, 0, maxScroll);
  const y = dispH <= height - 40 ? (height - dispH) / 2 : 30 - scrollY;

  // soft drop shadow
  drawingContext.save();
  drawingContext.shadowColor = "rgba(0,0,0,0.45)";
  drawingContext.shadowBlur = 40;
  drawingContext.shadowOffsetY = 18;
  image(buf, x, y, dispW, dispH);
  drawingContext.restore();

  // scroll hint when clipped
  if (maxScroll > 0) {
    fill(120);
    textAlign(CENTER, BOTTOM);
    textSize(11);
    const pct = Math.round((scrollY / maxScroll) * 100);
    text(`${pct}%  ·  scroll to pan`, width / 2 + 90, height - 14);
  }
}

/* ---- gallery view ------------------------------------------------ */

function drawGallery() {
  const gap = 26;
  const targetH = height * 0.82;
  let x = 40 - scrollX;
  const y = height * 0.09;
  let totalW = 40;

  for (let k = 0; k < GALLERY_COUNT; k++) {
    const i = index + k;
    const r = getRender(i);
    const buf = r.buffer;
    const s = targetH / buf.height;
    const w = buf.width * s;

    if (x + w > -50 && x < width + 50) {
      // frame + shadow
      drawingContext.save();
      drawingContext.shadowColor = "rgba(0,0,0,0.4)";
      drawingContext.shadowBlur = 24;
      drawingContext.shadowOffsetY = 12;
      image(buf, x, y, w, targetH);
      drawingContext.restore();

      // caption
      noStroke();
      fill(i === index ? "#d8ff3e" : "#7a7e85");
      textAlign(LEFT, TOP);
      textSize(11);
      text(`${String(i).padStart(2, "0")}  ${r.meta.name}`, x, y + targetH + 10);
      textSize(10);
      fill("#5a5e65");
      text(`seed ${r.meta.seed}`, x, y + targetH + 26);
    }

    x += w + gap;
    totalW += w + gap;
  }

  const maxScroll = max(0, totalW - width + 40);
  scrollX = constrain(scrollX, 0, maxScroll);

  fill(120);
  textAlign(CENTER, BOTTOM);
  textSize(11);
  text("gallery · scroll to browse · G to exit", width / 2, height - 14);
}

/* ---- input ------------------------------------------------------- */

function mouseWheel(e) {
  if (mode === "single") scrollY += e.delta;
  else scrollX += e.delta;
  redraw();
  return false; // block page scroll
}

function keyPressed() {
  if (key === "g" || key === "G") {
    mode = mode === "single" ? "gallery" : "single";
    scrollX = 0;
    scrollY = 0;
  } else if (mode === "single" || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) {
    if (keyCode === RIGHT_ARROW) {
      index++;
      scrollY = 0;
    } else if (keyCode === LEFT_ARROW) {
      index = max(0, index - 1);
      scrollY = 0;
    } else if (key === "r" || key === "R") {
      overrides[index] = {
        ...(overrides[index] || {}),
        seed: Math.floor(Math.random() * 2 ** 31),
      };
      scrollY = 0;
    } else if (key === "t" || key === "T") {
      const cur = designFor(index);
      overrides[index] = { ...(overrides[index] || {}), t: (cur.t + 1) % TEMPLATES.length };
      scrollY = 0;
    } else if (key === "s" || key === "S") {
      const r = getRender(index);
      saveCanvas(r.buffer, `receipt-${r.meta.template}-${r.meta.seed}`, "png");
      return false;
    }
  }
  updateHud();
  redraw();
  return false;
}

/* ---- HUD --------------------------------------------------------- */

function updateHud() {
  if (!fontsReady) return;
  const { t, seed } = designFor(index);
  const el = (id) => document.getElementById(id);
  if (el("hud-design")) el("hud-design").textContent = `${index} · ${TEMPLATES[t].name}`;
  if (el("hud-seed")) el("hud-seed").textContent = String(seed);
}
