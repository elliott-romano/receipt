/* ------------------------------------------------------------------ *
 *  decor.js — barcodes & QR matrices (decorative only)
 *
 *  These are NOT valid Code128 / QR symbols — they only need to read as
 *  the real thing on a thermal receipt. Deterministic from the rng.
 * ------------------------------------------------------------------ */

/**
 * Generate a Code128-flavoured bar-width sequence.
 * @returns {number[]} alternating ink/paper widths (starts on ink), in
 *          "modules"; the renderer scales modules to fit the width.
 */
function makeBarcode(rng, modules = 120) {
  const widths = [];
  let total = 0;
  // quiet zone (paper) is handled by the renderer; start with ink.
  let ink = true;
  // start guard
  widths.push(2, 1, 1);
  total += 4;
  while (total < modules - 8) {
    const w = rng.pick([1, 1, 1, 2, 2, 3, 4]);
    widths.push(w);
    total += w;
    ink = !ink;
  }
  // stop guard
  widths.push(2, 3, 3, 1, 1, 2);
  return widths;
}

/**
 * Human-readable number line often printed under a barcode.
 */
function barcodeCaption(rng, len = 13) {
  return digits(rng, len);
}

/**
 * Generate a QR-like square matrix with finder patterns in three corners.
 * @param {number} n modules per side (use 21, 25, 29 for a QR feel)
 * @returns {number[][]} 0/1 grid
 */
function makeQR(rng, n = 25) {
  const m = Array.from({ length: n }, () => new Array(n).fill(0));

  // random data field
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) m[y][x] = rng.chance(0.5) ? 1 : 0;

  const finder = (ox, oy) => {
    for (let y = -1; y <= 7; y++) {
      for (let x = -1; x <= 7; x++) {
        const px = ox + x,
          py = oy + y;
        if (px < 0 || py < 0 || px >= n || py >= n) continue;
        let v = 0;
        if (x >= 0 && x <= 6 && y >= 0 && y <= 6) {
          const ring = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          v = ring || core ? 1 : 0;
        } else {
          v = 0; // separator (quiet ring)
        }
        m[py][px] = v;
      }
    }
  };

  finder(0, 0);
  finder(n - 7, 0);
  finder(0, n - 7);

  // timing patterns
  for (let i = 8; i < n - 8; i++) {
    m[6][i] = i % 2 === 0 ? 1 : 0;
    m[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // a lone alignment block bottom-right
  const a = n - 9;
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const ring = Math.abs(x) === 2 || Math.abs(y) === 2;
      const center = x === 0 && y === 0;
      if (a + y >= 0 && a + x >= 0 && a + y < n && a + x < n)
        m[a + y][a + x] = ring || center ? 1 : 0;
    }

  return m;
}

/**
 * A repeating dashed / asterisk / mixed divider pattern string of given
 * width — handy for the "* * *" and "-.-.-" separators seen on receipts.
 */
function patternRule(rng, width, kind) {
  const patterns = {
    dashdot: "-.",
    star: " * ",
    doublestar: "* ",
    equals: "=",
    ticks: "'",
    plus: "+-",
    braille: "⠉⠒",
    wave: "~",
  };
  const p = patterns[kind] || "-";
  let s = "";
  while (s.length < width) s += p;
  return s.slice(0, width);
}
