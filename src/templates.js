/* ------------------------------------------------------------------ *
 *  templates.js — the receipt designs
 *
 *  Each template is a pure function (data, rng, art) -> Receipt, where
 *  `art(cols, opts)` returns ASCII-art rows for the chosen motif at a
 *  given column count. Templates only describe layout; render.js draws.
 *
 *  The set spans the reference board:
 *    classic     — dense Russian-thermal metadata + halftone face
 *    brutalist   — knockout banners + barcode dividers (WESH / import-export)
 *    gallery     — minimal whitespace + big repeated display type (Consumerist)
 *    datastream  — maximal numeric dump, engineering read-out
 *    ticket      — event stub, hero title + QR + tear-off
 * ------------------------------------------------------------------ */

/* ---- shared helpers --------------------------------------------- */

// truncate/pad a label so item rows stay tidy
const fit = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// EUR line item price
const eur = (n) => money(n) + " €";

function itemRows(r, data, rng, opts = {}) {
  for (const it of data.items) {
    const line = it.name;
    r.row(fit(line, 30), eur(round2(it.qty * it.price)), { leader: opts.leader ?? " " });
    if (it.qty > 1) {
      r.text(`   ${it.qty} × ${money(it.price)}`, { align: "left" });
    }
    if (opts.sku) r.text(`   SKU ${it.sku}`, { align: "left" });
  }
}

function totalsBlock(r, data, opts = {}) {
  const lead = opts.leader ?? ".";
  r.row("SUBTOTAL HT", eur(data.subtotal), { leader: lead });
  r.row(`TVA ${(data.taxRate * 100).toFixed(0)}%`, eur(data.tax), { leader: lead });
  r.rule("-");
  r.row("TOTAL TTC", eur(data.total), { bold: true, leader: lead, scale: opts.big ? 2 : 1 });
}

/* ================================================================= *
 *  1. CLASSIC — dense thermal metadata + halftone image
 * ================================================================= */
function tClassic(data, rng, art) {
  const r = new Receipt();
  const id = data.ids;

  r.barcode(makeBarcode(rng, 130), { caption: id.barcodeNo, height: 2.0 });
  r.space(0.3);
  r.text(patternRule(rng, COLS, "star"), { align: "center" });
  r.space(0.2);
  r.text(data.brand.org, { align: "center", bold: true });
  r.text(`${data.venue.name}`, { align: "center" });
  r.text(`${data.venue.street}`, { align: "center" });
  r.text(`${data.venue.city}`, { align: "center" });
  r.text(patternRule(rng, COLS, "star"), { align: "center" });
  r.space(0.3);

  r.text(`${data.brand.event} ${data.brand.year}`, { align: "center", bold: true });
  r.text(`${data.brand.city} · ${data.brand.country}`, { align: "center" });
  r.space(0.3);

  r.row(`No ${id.order}`, `#${id.session}`);
  r.row(`${data.date}`, `${data.time}`);
  r.rule("-");
  r.row(`TERM ${id.terminal}`, `CHK ${id.receiptNo}`);
  r.row(`${id.register}`, `SHIFT ${id.shift}`);
  r.row(`CASHIER ${data.cashier}`, `SEAT ${id.seat}`);
  r.rule("-");
  r.space(0.2);

  itemRows(r, data, rng, { leader: " " });
  r.space(0.2);

  // halftone motif floats in the middle like the reference "face"
  r.image(art(34, { ramp: "standard", contrast: 1.15, gamma: 1.0 }), { align: "center" });
  r.space(0.2);

  totalsBlock(r, data, { leader: ".", big: false });
  r.row("REÇU / RENDU", eur(data.change), { leader: "." });
  r.rule("=");

  r.text(patternRule(rng, COLS, "doublestar"), { align: "center" });
  r.row("CARTE", id.cardType);
  r.text(id.card, { align: "left" });
  r.row("AUTH", id.auth);
  r.row("TXN", id.transaction);
  r.row("STATUS", "APPROVED · 00");
  r.text(patternRule(rng, COLS, "doublestar"), { align: "center" });
  r.space(0.4);

  r.qr(makeQR(rng, 25), { align: "center", scale: 1, caption: "SCAN FOR PROGRAMME" });
  r.space(0.4);

  r.text("PRIX INDIQUÉS TTC · TVA INCLUSE", { align: "center" });
  r.row("TVA ID", id.vatId);
  r.space(0.5);
  r.text(data.footer, { align: "center", bold: true });
  r.text(data.brand.eventDomain, { align: "center" });
  return r;
}

/* ================================================================= *
 *  2. BRUTALIST — knockout banners + barcode dividers
 * ================================================================= */
function tBrutalist(data, rng, art) {
  const r = new Receipt();
  const id = data.ids;

  r.text("IMPORT / EXPORT", { align: "center", bold: true, tracking: 1 });
  r.barcode(makeBarcode(rng, 150), { caption: `2026 © ${id.merchant}`, height: 1.4 });
  r.space(0.2);

  r.banner(data.brand.org, { scale: 2, pad: 0.6 });
  r.text("DESIGN + ENGINEERING", { align: "center", tracking: 1 });
  r.space(0.3);
  r.text(`${data.brand.event}`, { align: "center", bold: true, scale: 2 });
  r.text(`${data.brand.city} ${data.brand.country} ${data.brand.year}`, {
    align: "center",
    tracking: 1,
  });
  r.space(0.3);

  r.barcode(makeBarcode(rng, 150), { caption: "", height: 1.0 });
  r.space(0.2);

  // technical spec block, mono, left aligned like a shipping label
  r.row("REF", id.order, { leader: " " });
  r.row("BATCH", `3X U+${digits(rng, 4)}`, { leader: " " });
  r.row("GSM", `${rng.pick([180, 190, 200])} G/M²`, { leader: " " });
  r.row("SIZE", rng.pick(["S", "M", "L", "XL"]), { leader: " " });
  r.row("DATE", data.date, { leader: " " });
  r.space(0.3);

  r.banner("CONTENTS", { scale: 2, pad: 0.4 });
  itemRows(r, data, rng, { leader: ".", sku: true });
  r.space(0.2);
  totalsBlock(r, data, { leader: ".", big: true });
  r.space(0.4);

  r.image(art(30, { ramp: "blocks", contrast: 1.3, gamma: 0.9 }), { align: "center" });
  r.space(0.3);

  r.barcode(makeBarcode(rng, 150), { caption: id.barcodeNo, height: 1.6 });
  r.space(0.2);
  r.banner(`© ${data.brand.year}`, { scale: 2, pad: 0.4 });
  r.text(data.brand.domain.toUpperCase(), { align: "center", tracking: 1 });
  return r;
}

/* ================================================================= *
 *  3. GALLERY — minimal, whitespace, repeated hero type (Consumerist)
 * ================================================================= */
function tGallery(data, rng, art) {
  const r = new Receipt();
  const id = data.ids;

  const heroBlock = () => {
    r.space(1.2);
    r.text(data.venue.name, { align: "center", tracking: 1 });
    r.space(0.8);
    r.text(data.date, { align: "center", bold: true, scale: 2 });
    r.space(0.3);
    r.text(`${data.time.slice(0, 5)} — 21:00`, { align: "center", scale: 2, bold: true });
    r.space(1.0);
    r.barcode(makeBarcode(rng, 90), { caption: "", height: 0.9 });
    r.text(`${data.venue.street}`, { align: "center" });
    r.space(1.4);
    r.text("DARKROOM ENGINEERING ®", { align: "center" });
    r.space(0.6);
    r.text(data.brand.event, { align: "center", bold: true, scale: 2 });
    r.space(1.0);
    r.text("A CONFERENCE IN", { align: "center", bold: true });
    r.text("THE BROWSER", { align: "center", bold: true });
    r.space(1.0);
    r.banner(data.brand.city, { scale: 2, pad: 0.4 });
    r.text(data.brand.country, { align: "center", tracking: 1 });
  };

  heroBlock();
  r.space(1.6);
  r.image(art(24, { ramp: "standard", contrast: 1.1, gamma: 1.05 }), { align: "center" });
  r.space(1.6);
  heroBlock(); // repeat, like the reference double-print
  r.space(1.2);
  r.text(`No ${id.order}`, { align: "center" });
  r.space(2.0);
  return r;
}

/* ================================================================= *
 *  4. DATASTREAM — maximal numeric read-out
 * ================================================================= */
function tDatastream(data, rng, art) {
  const r = new Receipt();
  const id = data.ids;

  r.text(patternRule(rng, COLS, "equals"), { align: "center" });
  r.text(`${data.brand.org} // NODE`, { align: "left", bold: true });
  r.text(`${data.brand.event} ${data.brand.year}`, { align: "left" });
  r.text(patternRule(rng, COLS, "equals"), { align: "center" });

  // small dithered thumbnail top-right feel (centered here)
  r.image(art(22, { ramp: "stipple", contrast: 1.25, gamma: 0.95 }), { align: "center" });
  r.text(patternRule(rng, COLS, "dashdot"), { align: "center" });

  // dump of every id as key/value
  const dump = [
    ["ORDER", id.order],
    ["RECEIPT", id.receiptNo],
    ["TERMINAL", id.terminal],
    ["REGISTER", id.register],
    ["SHIFT", id.shift],
    ["SESSION", id.session],
    ["MERCHANT", id.merchant],
    ["TXN", id.transaction],
    ["AUTH", id.auth],
    ["BADGE", id.badge],
    ["SEAT", id.seat],
    ["VAT ID", id.vatId],
    ["CASHIER", data.cashier],
    ["DATE", data.date],
    ["TIME", data.time],
    ["VENUE", fit(data.venue.name, 24)],
  ];
  for (const [k, v] of dump) r.row(k, String(v), { leader: "." });
  r.text(patternRule(rng, COLS, "dashdot"), { align: "center" });

  r.text("> LINE ITEMS", { bold: true });
  for (const it of data.items) {
    r.row(`${it.sku}`, eur(round2(it.qty * it.price)), { leader: "." });
    r.text(`  ${fit(it.name, 34)}`);
  }
  r.text(patternRule(rng, COLS, "dashdot"), { align: "center" });
  totalsBlock(r, data, { leader: "." });
  r.text(patternRule(rng, COLS, "equals"), { align: "center" });

  r.text("> KEYNOTE", { bold: true });
  r.text(`  ${fit(data.talk, 36)}`);
  r.space(0.3);

  // two small barcodes stacked
  r.barcode(makeBarcode(rng, 110), { caption: id.barcodeNo, height: 1.2 });
  r.barcode(makeBarcode(rng, 110), { caption: digits(rng, 13), height: 1.2 });
  r.space(0.3);
  r.text(`EOF · ${data.brand.eventDomain}`, { align: "center" });
  return r;
}

/* ================================================================= *
 *  5. TICKET — hero event stub with QR + tear-off
 * ================================================================= */
function tTicket(data, rng, art) {
  const r = new Receipt();
  const id = data.ids;

  r.space(0.4);
  r.text("ADMIT ONE", { align: "center", tracking: 2 });
  r.rule("=");
  r.space(0.4);
  r.text(data.brand.event, { align: "center", bold: true, scale: 2 });
  r.text(data.brand.year, { align: "center", bold: true, scale: 3 });
  r.space(0.3);
  r.text(`${data.brand.city} · ${data.brand.country}`, { align: "center", tracking: 1 });
  r.space(0.4);

  r.image(art(28, { ramp: "standard", contrast: 1.1, gamma: 1.0 }), { align: "center" });
  r.space(0.3);

  r.rule("-");
  r.row("DATE", data.date, { leader: " " });
  r.row("DOORS", data.time.slice(0, 5), { leader: " " });
  r.row("VENUE", fit(data.venue.name, 22), { leader: " " });
  r.row("", data.venue.street, { leader: " " });
  r.row("SEAT", id.seat, { leader: " " });
  r.row("BADGE", id.badge, { leader: " " });
  r.rule("-");
  r.space(0.3);

  r.banner("PRESENTED BY", { scale: 1, pad: 0.2 });
  r.text(data.brand.org, { align: "center", bold: true, tracking: 1 });
  r.space(0.5);

  r.qr(makeQR(rng, 29), { align: "center", scale: 1, caption: id.badge });
  r.space(0.4);

  // tear-off stub
  r.text(patternRule(rng, COLS, "dashdot"), { align: "center" });
  r.text("✂ — — — — — TEAR HERE — — — — —", { align: "center" });
  r.text(patternRule(rng, COLS, "dashdot"), { align: "center" });
  r.space(0.3);
  r.row("STUB", id.order);
  r.row("ADMIT", "01");
  r.row("PAID", eur(data.total));
  r.barcode(makeBarcode(rng, 120), { caption: id.barcodeNo, height: 1.6 });
  r.space(0.3);
  r.text(data.footer, { align: "center" });
  return r;
}

/* ---- registry ---------------------------------------------------- */

const TEMPLATES = [
  { id: "classic", name: "CLASSIC THERMAL", build: tClassic, kinds: ["sphere", "rings", "aperture"] },
  { id: "brutalist", name: "IMPORT / EXPORT", build: tBrutalist, kinds: ["globe", "triangle", "burst"] },
  { id: "gallery", name: "GALLERY EDITION", build: tGallery, kinds: ["rings", "burst", "aperture"] },
  { id: "datastream", name: "DATASTREAM", build: tDatastream, kinds: ["burst", "globe", "rings"] },
  { id: "ticket", name: "ADMIT ONE", build: tTicket, kinds: ["triangle", "sphere", "aperture"] },
];
