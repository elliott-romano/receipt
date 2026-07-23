/* ------------------------------------------------------------------ *
 *  data.js — deterministic content model for one receipt
 *
 *  Produces the metadata a template arranges: the event, the ticket line
 *  items, taxes, payment, and the pile of ID numbers that make a receipt
 *  feel real. All fixed to the DARKROOM ENGINEERING × THREE.JS CONFERENCE
 *  PARIS 2026 brief.
 * ------------------------------------------------------------------ */

const BRAND = {
  org: "DARKROOM ENGINEERING",
  event: "THREE.JS CONFERENCE",
  year: "2026",
  city: "PARIS",
  country: "FRANCE",
  domain: "darkroom.engineering",
  eventDomain: "threejs.paris",
};

const VENUES = [
  ["LE CENTQUATRE", "5 RUE CURIAL", "75019 PARIS"],
  ["GAÎTÉ LYRIQUE", "3BIS RUE PAPIN", "75003 PARIS"],
  ["STATION F", "5 PARVIS ALAN TURING", "75013 PARIS"],
  ["LA BELLEVILLOISE", "19-21 RUE BOYER", "75020 PARIS"],
  ["GROUND CONTROL", "81 RUE DU CHAROLAIS", "75012 PARIS"],
];

const TICKETS = [
  ["GENERAL ADMISSION", 249.0],
  ["EARLY BIRD PASS", 179.0],
  ["STUDENT PASS", 89.0],
  ["FULL CONFERENCE PASS", 349.0],
  ["TWO-DAY PASS", 429.0],
];

const WORKSHOPS = [
  ["WORKSHOP · WEBGPU SHADERS", 120.0],
  ["WORKSHOP · TSL FUNDAMENTALS", 95.0],
  ["WORKSHOP · POST-PROCESSING", 110.0],
  ["WORKSHOP · GLSL FROM SCRATCH", 130.0],
  ["WORKSHOP · REACT-THREE-FIBER", 140.0],
  ["MASTERCLASS · RENDER PIPELINES", 175.0],
];

const EXTRAS = [
  ["CONFERENCE TOTE", 18.0],
  ["RISO PROGRAMME", 12.0],
  ["ENAMEL PIN SET", 15.0],
  ["AFTERPARTY TICKET", 35.0],
  ["LUNCH · DAY 01", 22.0],
  ["LUNCH · DAY 02", 22.0],
  ["ESPRESSO CART CREDIT", 10.0],
  ["ARCHIVE USB · TALKS", 40.0],
];

const TALKS = [
  "REAL-TIME RAYMARCHING",
  "THE FUTURE OF WEBGPU",
  "COMPUTE IN THE BROWSER",
  "SHADERS AS A LANGUAGE",
  "DESIGNING WITH DEPTH",
  "GAUSSIAN SPLATTING LIVE",
  "PHYSICS ON THE GPU",
  "TYPOGRAPHY IN THREE.JS",
];

const CASHIERS = ["A. LEROY", "M. NAKAMURA", "S. KOWALSKI", "J. DUBOIS", "R. MEHTA", "T. NOVAK"];

const FOOTERS = [
  "MERCI · THANK YOU FOR ATTENDING",
  "KEEP THIS RECEIPT FOR ENTRY",
  "BADGE COLLECTION AT DESK 04",
  "ALL SALES RENDERED IN REAL TIME",
  "SEE YOU IN THE DARKROOM",
  "PRINTED ON RECYCLED THERMAL STOCK",
];

const CARDS = ["VISA", "MASTERCARD", "AMEX", "CB", "APPLE PAY"];

/**
 * Build the full data object for a receipt from an rng.
 */
function generateData(rng) {
  const venue = rng.pick(VENUES);
  const cashier = rng.pick(CASHIERS);

  // date within the conference window (2026-11-12/13/14)
  const day = rng.pick([12, 13, 14]);
  const hour = rng.int(8, 20);
  const minute = rng.int(0, 59);
  const date = `${pad(day, 2)}.11.${BRAND.year}`;
  const time = `${pad(hour, 2)}:${pad(minute, 2)}:${pad(rng.int(0, 59), 2)}`;

  // line items: 1 ticket + 0..3 workshops + 0..4 extras
  const items = [];
  const ticket = rng.pick(TICKETS);
  items.push({ name: ticket[0], qty: 1, price: ticket[1], sku: skuFor(rng) });

  const nWork = rng.int(0, 3);
  for (const w of rng.sample(WORKSHOPS, nWork))
    items.push({ name: w[0], qty: 1, price: w[1], sku: skuFor(rng) });

  const nExtra = rng.int(1, 4);
  for (const e of rng.sample(EXTRAS, nExtra)) {
    const qty = rng.chance(0.25) ? rng.int(2, 3) : 1;
    items.push({ name: e[0], qty, price: e[1], sku: skuFor(rng) });
  }

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const taxRate = 0.2; // TVA
  const tax = round2(subtotal * taxRate);
  const total = round2(subtotal + tax);
  const tendered = rng.chance(0.5)
    ? round2(total + rng.pick([0, 0, 0.55, 4.99, 9.35, 0.11]))
    : total;
  const change = round2(tendered - total);

  const card = rng.pick(CARDS);

  return {
    brand: BRAND,
    venue: { name: venue[0], street: venue[1], city: venue[2] },
    cashier,
    date,
    time,
    day,
    items,
    subtotal: round2(subtotal),
    taxRate,
    tax,
    total,
    tendered,
    change,
    talk: rng.pick(TALKS),
    footer: rng.pick(FOOTERS),

    // the pile of numbers
    ids: {
      order: digits(rng, 8),
      receiptNo: `${pad(rng.int(1, 12), 2)}/${digits(rng, 9)}`,
      terminal: digits(rng, 8),
      register: `KASSA ${pad(rng.int(1, 24), 4)}`,
      shift: pad(rng.int(1, 40), 4),
      session: digits(rng, 6),
      transaction: digits(rng, 12),
      auth: digits(rng, 6),
      merchant: digits(rng, 10),
      badge: `DRK-${alnum(rng, 4)}-${digits(rng, 4)}`,
      card: `${card} ${"*".repeat(12)}${digits(rng, 4)}`,
      cardType: card,
      seat: `${rng.pick(["A", "B", "C", "D"])}${rng.int(1, 42)}`,
      barcodeNo: digits(rng, 13),
      vatId: `FR${digits(rng, 11)}`,
    },

    qrPayload: `https://${BRAND.eventDomain}/t/${alnum(rng, 10)}`,
  };
}

/* ---- helpers ----------------------------------------------------- */

const round2 = (n) => Math.round(n * 100) / 100;
const skuFor = (rng) => `${digits(rng, 5)}·${alnum(rng, 3)}`;
