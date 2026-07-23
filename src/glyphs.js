/* ------------------------------------------------------------------ *
 *  glyphs.js — character palettes for halftoning and structure
 *
 *  Ramps run DARK → LIGHT. On a thermal printer "ink" is dark, paper is
 *  light, so index 0 is the densest glyph. The renderer inverts brightness
 *  (bright pixel → light glyph) when sampling an image.
 * ------------------------------------------------------------------ */

const RAMPS = {
  // Classic 10-step ASCII ramp (the "face receipt" look).
  standard: "@%#*+=-:. ".split(""),

  // Longer 70-step ramp for smoother gradients.
  fine: ("$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ")
    .split(""),

  // Unicode shading blocks — reads as a dithered halftone.
  blocks: ["█", "▓", "▒", "░", " "],

  // Punctuation-only stipple, very "data receipt".
  stipple: ["#", "8", "x", "=", "*", ":", ".", " "],

  // Dense typewriter set.
  typewriter: "MWN@#B$%8&Xxr*=+~-:.` ".split(""),
};

// Divider characters used for rules across the receipt.
const DIVIDERS = {
  dash: "-",
  equal: "=",
  dot: ".",
  star: "*",
  tilde: "~",
  under: "_",
  block: "▬",
};

// Half/quarter block glyphs handy for barcode captions and edges.
const EDGE = {
  left: "▌",
  right: "▐",
  full: "█",
};
