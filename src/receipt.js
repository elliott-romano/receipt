/* ------------------------------------------------------------------ *
 *  receipt.js — the document model + builder DSL
 *
 *  A receipt is an ordered list of "nodes". Templates describe layout by
 *  calling builder methods; render.js turns nodes into pixels. Keeping
 *  layout as data (not draw calls) means we can measure, reflow, and
 *  re-render to any width/scale, and swap renderers later (e.g. real
 *  ESC/POS output) without touching the templates.
 *
 *  Grid: the receipt is COLS characters wide at scale 1. Text at scale 2
 *  is double-width/height, so it occupies COLS/2 character cells, etc.
 * ------------------------------------------------------------------ */

const COLS = 42; // 80mm @ Font-B-ish density; classic 80mm is 42–48 cols

class Receipt {
  constructor() {
    this.nodes = [];
  }

  push(node) {
    this.nodes.push(node);
    return this;
  }

  /* ---- primitives ------------------------------------------------ */

  // A line (or block) of text.
  //   opts: { align, bold, scale, invert, tracking, gap }
  text(str, opts = {}) {
    return this.push({
      type: "text",
      str: String(str),
      align: opts.align || "left",
      bold: !!opts.bold,
      scale: opts.scale || 1,
      invert: !!opts.invert,
      tracking: opts.tracking || 0, // extra cells between glyphs
      gap: opts.gap ?? 0, // extra blank px below
    });
  }

  // Two-column row: label on the left, value on the right, optional leader.
  //   opts: { leader:'.'|' '|'', bold, scale, indent }
  row(left, right, opts = {}) {
    return this.push({
      type: "row",
      left: String(left),
      right: String(right),
      leader: opts.leader ?? " ",
      bold: !!opts.bold,
      scale: opts.scale || 1,
      indent: opts.indent || 0,
    });
  }

  // Horizontal rule made of a repeated character across the full width.
  rule(ch = "-") {
    return this.push({ type: "rule", ch });
  }

  // Vertical whitespace, measured in blank text-lines (can be fractional).
  space(units = 1) {
    return this.push({ type: "space", units });
  }

  // ASCII halftone image block (array of equal-length strings).
  image(lines, opts = {}) {
    return this.push({
      type: "image",
      lines,
      align: opts.align || "center",
      scale: opts.scale || 1,
      gap: opts.gap ?? 0.4,
    });
  }

  // 1D barcode strip (decorative). widths = array of bar widths, alternating
  // ink/paper starting with ink.
  barcode(widths, opts = {}) {
    return this.push({
      type: "barcode",
      widths,
      height: opts.height || 1.8, // in text-lines
      caption: opts.caption || "",
      align: opts.align || "center",
    });
  }

  // 2D matrix (QR-like, decorative). matrix = 2D array of 0/1.
  qr(matrix, opts = {}) {
    return this.push({
      type: "qr",
      matrix,
      scale: opts.scale || 1, // module size relative to a text cell
      align: opts.align || "center",
      caption: opts.caption || "",
    });
  }

  // Full-width inverted (knockout) banner of text.
  banner(str, opts = {}) {
    return this.push({
      type: "banner",
      str: String(str),
      scale: opts.scale || 2,
      bold: opts.bold ?? true,
      align: opts.align || "center",
      pad: opts.pad ?? 1, // blank text-lines above/below inside the block
    });
  }
}
