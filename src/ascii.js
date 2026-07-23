/* ------------------------------------------------------------------ *
 *  ascii.js — image sources + halftone-to-ASCII conversion
 *
 *  Two responsibilities:
 *    1. makeSource()   — render a procedural, darkroom-themed motif into
 *                        an offscreen grayscale buffer (no assets needed).
 *    2. imageToAscii() — sample any p5 image/graphics onto a character
 *                        grid using one of the RAMPS in glyphs.js.
 *
 *  Everything is deterministic given the rng, so a seed reproduces the
 *  exact same artwork.
 * ------------------------------------------------------------------ */

const IMAGE_KINDS = ["sphere", "globe", "triangle", "rings", "burst", "aperture"];

/**
 * Render a procedural motif to an offscreen p5.Graphics (grayscale).
 * @returns {p5.Graphics}
 */
function makeSource(p, rng, kind, size = 240) {
  const g = p.createGraphics(size, size);
  g.pixelDensity(1);
  g.background(255);
  g.noStroke();
  const c = size / 2;

  switch (kind) {
    case "sphere":
      drawSphere(g, size, rng);
      break;
    case "globe":
      drawGlobe(g, size, rng);
      break;
    case "triangle":
      drawTriangle(g, size, rng);
      break;
    case "rings":
      drawRings(g, size, rng);
      break;
    case "burst":
      drawBurst(g, size, rng);
      break;
    case "aperture":
    default:
      drawAperture(g, size, rng);
      break;
  }
  return g;
}

/* ---- motifs ------------------------------------------------------ */

// Shaded ball with an upper-left highlight — the classic halftone look.
function drawSphere(g, size, rng) {
  const c = size / 2;
  const r = size * 0.42;
  const lx = -0.5,
    ly = -0.55,
    lz = 0.67; // light direction
  g.loadPixels();
  const d = g.pixelDensity();
  const w = size * d;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - c) / r;
      const ny = (y - c) / r;
      const r2 = nx * nx + ny * ny;
      let v = 255;
      if (r2 <= 1) {
        const nz = Math.sqrt(1 - r2);
        let diff = nx * lx + ny * ly + nz * lz;
        diff = Math.max(0, diff);
        const amb = 0.12;
        let lum = amb + diff * 0.95;
        // subtle specular
        lum += Math.pow(diff, 24) * 0.6;
        v = 255 - Math.min(255, lum * 255);
      }
      const idx = 4 * (y * d * w + x * d);
      for (let sy = 0; sy < d; sy++) {
        for (let sx = 0; sx < d; sx++) {
          const i = 4 * ((y * d + sy) * w + (x * d + sx));
          g.pixels[i] = g.pixels[i + 1] = g.pixels[i + 2] = v;
          g.pixels[i + 3] = 255;
        }
      }
    }
  }
  g.updatePixels();
}

// Wireframe lat/long globe (the WESH "www" vibe).
function drawGlobe(g, size, rng) {
  const c = size / 2;
  const r = size * 0.4;
  g.push();
  g.translate(c, c);
  g.noFill();
  g.stroke(0);
  g.strokeWeight(size * 0.012);
  g.circle(0, 0, r * 2);
  // longitudes: nested ellipses whose width narrows toward the poles axis
  const nLong = 4;
  for (let i = 1; i <= nLong; i++) {
    const ew = r * 2 * (i / (nLong + 1));
    g.ellipse(0, 0, ew, r * 2);
  }
  g.line(0, -r, 0, r); // central meridian
  // latitudes (horizontal chords)
  const nLat = 5;
  for (let i = 1; i < nLat; i++) {
    const yy = -r + (i * 2 * r) / nLat;
    const half = Math.sqrt(Math.max(0, r * r - yy * yy));
    g.line(-half, yy, half, yy);
  }
  g.pop();
}

// three.js-style triangle (subdivided).
function drawTriangle(g, size, rng) {
  const c = size / 2;
  const R = size * 0.44;
  const verts = [];
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
    verts.push([c + R * Math.cos(a), c + R * Math.sin(a)]);
  }
  g.stroke(0);
  g.strokeWeight(size * 0.014);
  g.noFill();
  g.triangle(verts[0][0], verts[0][1], verts[1][0], verts[1][1], verts[2][0], verts[2][1]);
  // subdivide with midpoint triangle a couple of times
  let tris = [verts];
  const depth = 2;
  for (let d = 0; d < depth; d++) {
    const nxt = [];
    for (const t of tris) {
      const m01 = mid(t[0], t[1]);
      const m12 = mid(t[1], t[2]);
      const m20 = mid(t[2], t[0]);
      g.triangle(m01[0], m01[1], m12[0], m12[1], m20[0], m20[1]);
      nxt.push([t[0], m01, m20], [m01, t[1], m12], [m20, m12, t[2]]);
    }
    tris = nxt;
  }
}

// Concentric lens / target rings.
function drawRings(g, size, rng) {
  const c = size / 2;
  g.push();
  g.translate(c, c);
  g.noFill();
  g.stroke(0);
  const n = rng.int(7, 11);
  for (let i = n; i >= 1; i--) {
    g.strokeWeight(size * (0.006 + 0.01 * (i / n)));
    g.circle(0, 0, (size * 0.86 * i) / n);
  }
  g.fill(0);
  g.noStroke();
  g.circle(0, 0, size * 0.06);
  g.pop();
}

// Radial line burst / lens flare.
function drawBurst(g, size, rng) {
  const c = size / 2;
  g.push();
  g.translate(c, c);
  g.stroke(0);
  const n = rng.int(28, 44);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const len = size * (0.24 + 0.22 * ((i % 3) / 2));
    g.strokeWeight(size * 0.006);
    g.line(0, 0, Math.cos(a) * len, Math.sin(a) * len);
  }
  g.noStroke();
  g.fill(0);
  g.circle(0, 0, size * 0.14);
  g.pop();
}

// Camera aperture / shutter blades.
function drawAperture(g, size, rng) {
  const c = size / 2;
  const R = size * 0.42;
  const n = rng.pick([6, 7, 8, 9]);
  const open = rng.range(0.34, 0.5); // opening radius fraction
  g.push();
  g.translate(c, c);
  // body ring
  g.noFill();
  g.stroke(0);
  g.strokeWeight(size * 0.02);
  g.circle(0, 0, R * 2);
  // blades via tangent chords to the opening circle
  const rin = R * open;
  g.strokeWeight(size * 0.014);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const a2 = ((i + 1) / n) * Math.PI * 2;
    const p1 = [Math.cos(a) * rin, Math.sin(a) * rin];
    const p2 = [Math.cos(a) * R, Math.sin(a) * R];
    const q2 = [Math.cos(a2) * R, Math.sin(a2) * R];
    g.line(p1[0], p1[1], q2[0], q2[1]); // blade edge (swirl)
    g.line(p2[0], p2[1], p1[0], p1[1]); // radial seam
  }
  g.pop();
}

function mid(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/* ---- halftone conversion ---------------------------------------- */

/**
 * Sample an image/graphics onto a character grid.
 * @param {p5} p
 * @param {p5.Image|p5.Graphics} img
 * @param {object} o { cols, ramp, invert, gamma, contrast, cellAspect }
 * @returns {string[]} rows of equal-length strings
 */
function imageToAscii(p, img, o = {}) {
  const cols = o.cols || 40;
  const ramp = RAMPS[o.ramp] || RAMPS.standard;
  const gamma = o.gamma ?? 1.0;
  const contrast = o.contrast ?? 1.0;
  const invert = o.invert ?? false;
  const cellAspect = o.cellAspect ?? 0.5; // glyph width / height

  const iw = img.width;
  const ih = img.height;
  const rows = Math.max(1, Math.round((cols * cellAspect * ih) / iw));

  // Read pixels once for speed.
  img.loadPixels();
  const d = img.pixelDensity ? img.pixelDensity() : 1;
  const pw = iw * d;
  const px = img.pixels;

  const sampleBox = (gx, gy) => {
    const x0 = Math.floor((gx / cols) * iw);
    const x1 = Math.floor(((gx + 1) / cols) * iw);
    const y0 = Math.floor((gy / rows) * ih);
    const y1 = Math.floor(((gy + 1) / rows) * ih);
    let sum = 0,
      cnt = 0;
    const step = Math.max(1, Math.floor((x1 - x0) / 4));
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const i = 4 * (y * d * pw + x * d);
        // luminance
        sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        cnt++;
      }
    }
    return cnt ? sum / cnt / 255 : 1;
  };

  const out = [];
  for (let gy = 0; gy < rows; gy++) {
    let line = "";
    for (let gx = 0; gx < cols; gx++) {
      let b = sampleBox(gx, gy); // 0 (dark) .. 1 (light)
      // contrast around 0.5, then gamma
      b = clamp((b - 0.5) * contrast + 0.5, 0, 1);
      b = Math.pow(b, gamma);
      if (invert) b = 1 - b;
      // ramp[0] is darkest → map bright pixels to high index (light glyph)
      const idx = clamp(Math.round(b * (ramp.length - 1)), 0, ramp.length - 1);
      line += ramp[idx];
    }
    out.push(line);
  }
  return out;
}
