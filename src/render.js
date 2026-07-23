/* ------------------------------------------------------------------ *
 *  render.js — turn a Receipt (node list) into a p5.Graphics buffer
 *
 *  80mm thermal print area. Printable width is ~72mm / 576 dots; we work
 *  in a fixed logical width and let the sketch scale the buffer to screen.
 *  Height is variable — measured from content, then the buffer is sized.
 *
 *  Two passes: measure() sums node heights, then draw() paints. Both use
 *  the same lineH()/heightOf() helpers so they never disagree.
 * ------------------------------------------------------------------ */

const PAPER_W = 576; // logical dots across 80mm printable area
const MARGIN = 22; // side quiet zone in dots
const FONT_STACK = "'Replica Mono', monospace";

// The canvas draws with the p5.Font object (loaded in preload) when present —
// this is what reliably puts receipt text on Replica Mono. Falls back to the
// CSS family string only if the font file failed to load.
const canvasFont = () => (typeof window !== "undefined" && window.REPLICA_FONT) || FONT_STACK;
const LH = 1.32; // line-height multiplier

// warm thermal paper + slightly warm ink
const PAPER = "#f5f2ea";
const INK = "#141210";

let _fontRatio = null; // textWidth('0') / fontSize for the loaded font

function fontRatio(p) {
  if (_fontRatio) return _fontRatio;
  const g = p.createGraphics(8, 8);
  g.textFont(canvasFont());
  g.textSize(100);
  _fontRatio = g.textWidth("0") / 100;
  g.remove();
  return _fontRatio;
}

/**
 * Build a render context: the constant metrics that layout depends on.
 * These are known BEFORE the receipt is built, so ASCII art can be sized
 * against them.
 */
function makeMetrics(p) {
  const ratio = fontRatio(p);
  const contentW = PAPER_W - MARGIN * 2;
  const charW = contentW / COLS;
  // 0.94 leaves a hair of gutter so wide glyphs (M/W) don't kiss when the
  // fallback font isn't a perfect monospace.
  const fontSize = (scale) => (charW * scale * 0.94) / ratio;
  const lineH = (scale) => fontSize(scale) * LH;
  const cellAspect = charW / lineH(1); // glyph W/H — feed to the halftoner
  return { ratio, contentW, charW, fontSize, lineH, cellAspect, U: lineH(1) };
}

/* ---- measurement ------------------------------------------------- */

function heightOf(node, M) {
  const { lineH, U, contentW } = M;
  switch (node.type) {
    case "text":
      return lineH(node.scale) + (node.gap || 0) * U;
    case "row":
      return lineH(node.scale);
    case "rule":
      return lineH(1);
    case "space":
      return node.units * U;
    case "image": {
      const s = node.scale || 1;
      return node.lines.length * lineH(1) * s + (node.gap || 0) * U;
    }
    case "barcode": {
      const cap = node.caption ? lineH(0.8) : 0;
      return node.height * U + cap + 0.25 * U;
    }
    case "qr": {
      const size = contentW * 0.52 * node.scale;
      const cap = node.caption ? lineH(0.8) : 0;
      return size + cap + 0.4 * U;
    }
    case "banner":
      return node.pad * 2 * U + lineH(bannerScale(node, M));
    default:
      return 0;
  }
}

function measure(receipt, M) {
  let h = M.U * 1.6; // top paper margin
  for (const n of receipt.nodes) h += heightOf(n, M);
  h += M.U * 2.2; // bottom paper margin + tear room
  return Math.ceil(h);
}

/* ---- primitive drawing ------------------------------------------- */

function setFont(g, M, scale, bold) {
  g.textFont(canvasFont());
  g.textSize(M.fontSize(scale));
  g.textStyle(bold ? "bold" : "normal");
  // Centre each glyph inside its grid cell (see drawGlyphs). This makes the
  // grid hold even with a proportional fallback font — essential for ASCII.
  g.textAlign("center", "top");
}

// Banners auto-shrink so the display type never overruns the paper width.
function bannerScale(node, M) {
  const maxFit = M.contentW / (Math.max(1, node.str.length) * M.charW);
  return Math.min(node.scale, maxFit);
}

// Draw a string glyph-by-glyph on the character grid. Each glyph is centred
// in its cell (textAlign center), which guarantees monospace alignment even
// if the loaded font is proportional — the key to crisp ASCII art.
function drawGlyphs(g, M, str, xLeft, yTop, scale, tracking) {
  const adv = M.charW * scale * (1 + (tracking || 0));
  for (let i = 0; i < str.length; i++) {
    g.text(str[i], xLeft + i * adv + adv / 2, yTop);
  }
}

function lineWidth(M, str, scale, tracking) {
  return str.length * M.charW * scale * (1 + (tracking || 0));
}

function alignX(M, str, scale, align, tracking) {
  const w = lineWidth(M, str, scale, tracking);
  if (align === "center") return MARGIN + (M.contentW - w) / 2;
  if (align === "right") return MARGIN + M.contentW - w;
  return MARGIN;
}

/* ---- node renderers ---------------------------------------------- */

function drawText(g, M, node, y) {
  const s = node.scale;
  setFont(g, M, s, node.bold);
  const x = alignX(M, node.str, s, node.align, node.tracking);
  if (node.invert) {
    g.noStroke();
    g.fill(INK);
    g.rect(MARGIN - 4, y - M.U * 0.12, M.contentW + 8, M.lineH(s) * 0.98);
    g.fill(PAPER);
  } else {
    g.fill(INK);
  }
  drawGlyphs(g, M, node.str, x, y, s, node.tracking);
  return y + M.lineH(s) + (node.gap || 0) * M.U;
}

function drawRow(g, M, node, y) {
  const s = node.scale;
  const cells = Math.floor(M.contentW / (M.charW * s));
  let left = node.left;
  let right = node.right;
  let gap = cells - left.length - right.length;
  if (gap < 1) {
    // truncate the label to keep the value flush-right
    left = left.slice(0, Math.max(0, cells - right.length - 1)) + "…";
    gap = cells - left.length - right.length;
  }
  const leader = node.leader === "." ? "." : " ";
  const line = left + rep(leader, Math.max(0, gap)) + right;
  setFont(g, M, s, node.bold);
  g.fill(INK);
  drawGlyphs(g, M, line, MARGIN + node.indent * M.charW, y, s, 0);
  return y + M.lineH(s);
}

function drawRule(g, M, node, y) {
  const cells = Math.floor(M.contentW / M.charW);
  setFont(g, M, 1, false);
  g.fill(INK);
  drawGlyphs(g, M, rep(node.ch, cells), MARGIN, y, 1, 0);
  return y + M.lineH(1);
}

function drawImage(g, M, node, y) {
  const s = node.scale || 1;
  setFont(g, M, s, false);
  g.fill(INK);
  const lh = M.lineH(1) * s;
  for (let i = 0; i < node.lines.length; i++) {
    const line = node.lines[i];
    const x = alignX(M, line, s, node.align, 0);
    drawGlyphs(g, M, line, x, y + i * lh, s, 0);
  }
  return y + node.lines.length * lh + (node.gap || 0) * M.U;
}

function drawBarcode(g, M, node, y) {
  const total = node.widths.reduce((a, b) => a + b, 0);
  const mod = M.contentW / total;
  const h = node.height * M.U;
  let x = MARGIN;
  g.noStroke();
  g.fill(INK);
  let ink = true;
  for (const w of node.widths) {
    if (ink) g.rect(x, y, w * mod, h);
    x += w * mod;
    ink = !ink;
  }
  let yy = y + h;
  if (node.caption) {
    yy += M.U * 0.1;
    setFont(g, M, 0.8, false);
    g.fill(INK);
    // space the digits out like a real barcode caption
    const cap = node.caption.split("").join(" ");
    const cx = alignX(M, cap, 0.8, "center", 0);
    drawGlyphs(g, M, cap, cx, yy, 0.8, 0);
    yy += M.lineH(0.8);
  }
  return yy + M.U * 0.15;
}

function drawQR(g, M, node, y) {
  const n = node.matrix.length;
  const size = M.contentW * 0.52 * node.scale;
  const mod = size / n;
  const x0 = MARGIN + (M.contentW - size) / 2;
  g.noStroke();
  g.fill(INK);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (node.matrix[r][c]) g.rect(x0 + c * mod, y + r * mod, mod + 0.5, mod + 0.5);
    }
  }
  let yy = y + size;
  if (node.caption) {
    setFont(g, M, 0.8, false);
    g.fill(INK);
    const cx = alignX(M, node.caption, 0.8, "center", 0);
    drawGlyphs(g, M, node.caption, cx, yy + M.U * 0.1, 0.8, 0);
    yy += M.lineH(0.8);
  }
  return yy + M.U * 0.3;
}

function drawBanner(g, M, node, y) {
  const s = bannerScale(node, M);
  const h = node.pad * 2 * M.U + M.lineH(s);
  g.noStroke();
  g.fill(INK);
  g.rect(0, y, PAPER_W, h); // full-bleed knockout bar
  setFont(g, M, s, node.bold);
  g.fill(PAPER);
  const x = alignX(M, node.str, s, node.align, 0);
  drawGlyphs(g, M, node.str, x, y + node.pad * M.U, s, 0);
  return y + h;
}

const DRAWERS = {
  text: drawText,
  row: drawRow,
  rule: drawRule,
  image: drawImage,
  barcode: drawBarcode,
  qr: drawQR,
  banner: drawBanner,
};

/* ---- finishing touches ------------------------------------------- */

// jagged torn thermal edge in paper colour, painted over the content edge
function tornEdge(g, M, rng, yBase, dir) {
  g.noStroke();
  g.fill(PAPER);
  g.beginShape();
  g.vertex(0, dir < 0 ? 0 : g.height);
  const step = 14;
  for (let x = 0; x <= PAPER_W; x += step) {
    const jag = rng.range(0, M.U * 0.5);
    g.vertex(x, yBase + dir * jag);
  }
  g.vertex(PAPER_W, dir < 0 ? 0 : g.height);
  g.endShape("close");
}

// faint thermal grain / streaks
function grain(g, rng) {
  g.noStroke();
  for (let i = 0; i < 900; i++) {
    const x = rng.range(0, PAPER_W);
    const y = rng.range(0, g.height);
    g.fill(20, 18, 15, rng.range(4, 14));
    g.rect(x, y, 1, 1);
  }
  // a couple of light horizontal print streaks
  for (let i = 0; i < 3; i++) {
    const y = rng.range(0, g.height);
    g.fill(245, 242, 234, rng.range(20, 50));
    g.rect(0, y, PAPER_W, rng.range(0.5, 1.5));
  }
}

/* ---- public API -------------------------------------------------- */

/**
 * Render a template into a fresh buffer.
 * @returns {{buffer:p5.Graphics, width:number, height:number, meta:object}}
 */
function renderReceipt(p, template, seed) {
  const rng = makeRng(seed);
  const M = makeMetrics(p);
  const data = generateData(rng);

  // Build one procedural source for this receipt; art() re-samples it to
  // whatever column count a template asks for, using the grid's aspect.
  const kind = rng.pick(template.kinds || IMAGE_KINDS);
  const source = makeSource(p, rng, kind, 240);
  const art = (cols, opts = {}) =>
    imageToAscii(p, source, { cols, cellAspect: M.cellAspect, ...opts });

  const receipt = template.build(data, rng, art);

  const totalH = measure(receipt, M);
  const g = p.createGraphics(PAPER_W, totalH);
  g.pixelDensity(2);
  g.background(PAPER);

  // content
  let y = M.U * 1.6;
  for (const node of receipt.nodes) {
    const drawer = DRAWERS[node.type];
    if (drawer) y = drawer(g, M, node, y);
    else y += heightOf(node, M);
  }

  // finishing — reseed a local rng so the texture is stable per receipt
  const frng = makeRng(seed ^ 0x9e3779b9);
  grain(g, frng);
  tornEdge(g, M, frng, M.U * 0.9, -1);
  tornEdge(g, M, frng, totalH - M.U * 0.9, +1);

  source.remove();

  return {
    buffer: g,
    width: PAPER_W,
    height: totalH,
    meta: { seed, template: template.id, name: template.name, kind, data },
  };
}
