/* ------------------------------------------------------------------ *
 *  util.js — seeded RNG + small string / math helpers
 *  Everything downstream is deterministic from a single seed so that a
 *  "series" of receipts can be enumerated and reproduced exactly.
 * ------------------------------------------------------------------ */

/** Deterministic 32-bit PRNG (mulberry32). */
function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    /** float in [0,1) */
    next,
    /** float in [min,max) */
    range: (min, max) => min + next() * (max - min),
    /** int in [min,max] inclusive */
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    /** true with probability p */
    chance: (p) => next() < p,
    /** random element of arr */
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    /** n random elements without replacement */
    sample: (arr, n) => {
      const pool = arr.slice();
      const out = [];
      while (out.length < n && pool.length) {
        out.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
      }
      return out;
    },
    /** in-place-ish shuffle, returns a new array */
    shuffle: (arr) => {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}

/** 32-bit hash of a string → usable as a seed (FNV-1a). */
function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/* ---- string helpers ---------------------------------------------- */

/** zero-pad a number to width. */
const pad = (n, width, ch = "0") => String(n).padStart(width, ch);

/** random fixed-length numeric string. */
function digits(rng, len) {
  let s = "";
  for (let i = 0; i < len; i++) s += rng.int(0, 9);
  return s;
}

/** random alphanumeric (uppercase) string. */
function alnum(rng, len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[rng.int(0, chars.length - 1)];
  return s;
}

/** format a number as fixed-2 with thousands grouping off (receipt style). */
const money = (n) => n.toFixed(2);

/** clamp helper. */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** repeat a char to a given width. */
const rep = (ch, n) => (n > 0 ? ch.repeat(n) : "");
