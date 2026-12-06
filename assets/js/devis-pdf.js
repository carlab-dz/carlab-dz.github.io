/* ==========================================================================
   CARLAB — Devis estimatif en PDF, fabriqué dans le navigateur du client.
   Chargé seulement au clic sur « Télécharger mon devis » (avec vendor/pdf-lib.min.js).
   Polices PDF standard (Helvetica) : elles couvrent le français, pas l'arabe → `clean` retire le reste.
   Même mise en page que les devis du CRM Carlab, aux couleurs du site.
   ========================================================================== */
(function () {
  'use strict';

  const W = 595.28, H = 841.89, M = 46;
  const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  const clean = (s) => [...String(s == null ? '' : s).replace(/[   ]/g, ' ').replace(/→/g, '->').replace(/\t/g, ' ')]
    .filter((ch) => { const c = ch.charCodeAt(0); return ch === '\n' || (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_EXTRA.includes(ch); })
    .join('').replace(/ {2,}/g, ' ').trim();
  const da = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DA';
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const longDate = (d) => d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();

  async function build(q) {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const hex = (h) => { const n = parseInt(h.slice(1), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
    const GREEN = hex('#09261F'), GREEN2 = hex('#0F5A45'), GOLD = hex('#C68C2A'), GOLD_L = hex('#E2A845');
    const INK = hex('#14201C'), MUTED = hex('#5B6B65'), FAINT = hex('#97A39E'), LINE = hex('#E3E7E5'), PANEL = hex('#F4F6F5'), CREAM = hex('#FBF4E4'), WHITE = rgb(1, 1, 1);

    const pdf = await PDFDocument.create();
    pdf.setTitle('Devis estimatif ' + q.num + ' · Carlab');
    pdf.setAuthor('Carlab');
    pdf.setCreator('carlab — site web');
    const reg = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ital = await pdf.embedFont(StandardFonts.HelveticaOblique);
    let logo = null;
    try { logo = await pdf.embedPng(await fetch(q.logoUrl).then((r) => r.arrayBuffer())); } catch (e) { logo = null; }

    const page = pdf.addPage([W, H]);
    const text = (s, x, y, size, font, c) => page.drawText(clean(s), { x, y, size, font: font || reg, color: c || INK });
    const width = (s, size, font) => (font || reg).widthOfTextAtSize(clean(s), size);
    const right = (s, xr, y, size, font, c) => text(s, xr - width(s, size, font), y, size, font, c);
    const caps = (s, x, y, size, c, tr) => { let cx = x; for (const ch of clean(s).toUpperCase()) { page.drawText(ch, { x: cx, y, size, font: bold, color: c || FAINT }); cx += bold.widthOfTextAtSize(ch, size) + (tr == null ? 1.2 : tr); } return cx; };
    const capsW = (s, size, tr) => [...clean(s).toUpperCase()].reduce((w, ch) => w + bold.widthOfTextAtSize(ch, size) + (tr == null ? 1.2 : tr), -(tr == null ? 1.2 : tr));
    const rule = (y, c, t, x1, x2) => page.drawLine({ start: { x: x1 == null ? M : x1, y }, end: { x: x2 == null ? W - M : x2, y }, thickness: t || 0.6, color: c || LINE });
    const rr = (x, y, w, h, r, opts) => page.drawSvgPath('M ' + r + ' 0 H ' + (w - r) + ' Q ' + w + ' 0 ' + w + ' ' + r + ' V ' + (h - r) + ' Q ' + w + ' ' + h + ' ' + (w - r) + ' ' + h + ' H ' + r + ' Q 0 ' + h + ' 0 ' + (h - r) + ' V ' + r + ' Q 0 0 ' + r + ' 0 Z', Object.assign({ x, y }, opts));
    const wrap = (s, size, font, maxW) => {
      const out = []; let line = '';
      for (const word of clean(s).split(' ')) {
        const next = line ? line + ' ' + word : word;
        if (width(next, size, font) <= maxW) line = next; else { if (line) out.push(line); line = word; }
      }
      if (line) out.push(line);
      return out;
    };

    // ── Bandeau vert : logo + identité (gauche), titre du document (droite)
    const bandH = 128;
    page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: GREEN });
    page.drawRectangle({ x: 0, y: H - bandH - 3, width: W, height: 3, color: GOLD });
    let ly = H - 46;
    if (logo) {
      const lw = 150, lh = lw * logo.height / logo.width;
      page.drawImage(logo, { x: M, y: H - 30 - lh, width: lw, height: lh });
      ly = H - 30 - lh - 18;
    } else {
      text('CARLAB', M, H - 62, 28, bold, GOLD_L);
      ly = H - 80;
    }
    caps('Centre esthétique auto · Car spa', M, ly, 7, GOLD_L, 1.6);
    text(q.shop.address, M, ly - 15, 8, reg, hex('#C9D6D1'));
    text(q.shop.phone + '   ·   ' + q.shop.email, M, ly - 27, 8, reg, hex('#C9D6D1'));

    right('DEVIS', W - M, H - 62, 30, bold, WHITE);
    const est = 'ESTIMATIF';
    caps(est, W - M - capsW(est, 8, 2.4), H - 78, 8, GOLD_L, 2.4);
    right('N° ' + q.num, W - M, H - 97, 10, bold, WHITE);
    right(longDate(q.date) + '  ·  valable jusqu\'au ' + longDate(q.validUntil), W - M, H - 111, 7.5, reg, hex('#C9D6D1'));

    // ── Client / véhicule
    let y = H - bandH - 30;
    const colW = (W - 2 * M - 14) / 2, panelH = 62;
    const panel = (x, title, l1, l2) => {
      rr(x, y, colW, panelH, 8, { color: PANEL });
      caps(title, x + 14, y - 17, 6.8, FAINT);
      text(l1, x + 14, y - 34, 11.5, bold, INK);
      if (l2) text(l2, x + 14, y - 49, 9, reg, MUTED);
    };
    panel(M, 'Client', q.client.prenom || 'Client', [q.client.telephone, q.client.canal ? 'préfère ' + q.client.canal : ''].filter(Boolean).join('  ·  '));
    panel(M + colW + 14, 'Véhicule', q.vehicle.type || '—', [q.vehicle.modele, q.vehicle.annee].filter(Boolean).join('  ·  '));
    y -= panelH + 30;

    // ── Prestations
    caps('Prestation', M, y, 6.8, FAINT);
    const amtH = 'Montant';
    caps(amtH, W - M - capsW(amtH, 6.8), y, 6.8, FAINT);
    y -= 9;
    rule(y, INK, 0.8);
    y -= 19;
    for (const l of q.lines) {
      const rows = wrap(l.label, 10.5, bold, W - 2 * M - 130);
      rows.forEach((r, i) => text(r, M, y - i * 13, 10.5, bold, INK));
      let dy = y - rows.length * 13;
      if (l.detail) { wrap(l.detail, 8.5, reg, W - 2 * M - 130).forEach((r, i) => text(r, M, dy - i * 11 + 2, 8.5, reg, MUTED)); dy -= wrap(l.detail, 8.5, reg, W - 2 * M - 130).length * 11; }
      if (l.amount) right(typeof l.amount === 'number' ? da(l.amount) : l.amount, W - M, y, 10.5, bold, INK);
      else right('Sur devis', W - M, y, 9.5, ital, MUTED);
      y = dy - 6;
      rule(y);
      y -= 18;
    }

    // ── Total estimatif
    y -= 2;
    const boxW = 250, boxH = q.unpriced ? 62 : 52;
    rr(W - M - boxW, y + 12, boxW, boxH, 10, { color: GREEN });
    caps('Total estimatif', W - M - boxW + 16, y - 6, 7, GOLD_L, 1.6);
    const tot = q.totalText || da(q.total);
    const tSize = Math.min(20, (boxW - 32) / Math.max(width(tot, 1, bold), 1)); // une fourchette longue rétrécit
    right(tot, W - M - 16, y - 32, tSize, bold, WHITE);
    if (q.unpriced) text('+ prestation(s) sur devis', W - M - boxW + 16, y - 44, 7.5, ital, hex('#C9D6D1'));
    text('Prix pour un véhicule « ' + (q.vehicle.type || '') + ' »', M, y - 6, 8.5, reg, MUTED);
    text('Montants en dinars algériens (DA).', M, y - 19, 8.5, reg, MUTED);
    y -= boxH + 18;

    // ── Rendez-vous demandé
    if (q.rdv) {
      rr(M, y, W - 2 * M, 50, 8, { color: CREAM, borderColor: GOLD, borderWidth: 0.8 });
      caps('Rendez-vous demandé', M + 14, y - 17, 6.8, GOLD);
      text(q.rdv, M + 14, y - 35, 11.5, bold, INK);
      right('à confirmer par Carlab', W - M - 14, y - 35, 8.5, ital, MUTED);
      y -= 50 + 22;
    }

    // ── Conditions + réservation
    caps('Conditions', M, y, 6.8, FAINT);
    y -= 14;
    const cond = 'Devis estimatif établi d\'après les informations envoyées sur le site. Le prix définitif est confirmé ' +
      'après inspection du véhicule à l\'atelier (état de la peinture, options, dimensions). Devis valable 15 jours.';
    for (const r of wrap(cond, 8.5, reg, W - 2 * M)) { text(r, M, y, 8.5, reg, MUTED); y -= 12; }
    y -= 10;
    caps('Pour réserver', M, y, 6.8, FAINT);
    y -= 14;
    const book = 'Appelez-nous ou écrivez-nous sur WhatsApp au ' + q.shop.phone + ' en citant le n° ' + q.num + '. ' +
      'Atelier : ' + q.shop.hours + '.';
    for (const r of wrap(book, 8.5, reg, W - 2 * M)) { text(r, M, y, 8.5, reg, MUTED); y -= 12; }

    // ── Pied de page
    rule(52, LINE, 0.6);
    const f1 = 'Carlab · ' + q.shop.address;
    const f2 = q.shop.phone + '  ·  ' + q.shop.email + '  ·  ' + q.shop.instagram + '  ·  ' + q.shop.site;
    text(f1, (W - width(f1, 7)) / 2, 38, 7, reg, FAINT);
    text(f2, (W - width(f2, 7)) / 2, 27, 7, reg, FAINT);
    page.drawRectangle({ x: 0, y: 0, width: W, height: 6, color: GREEN2 });

    return pdf.save();
  }

  window.CarlabDevisPDF = async function (q) {
    const bytes = await build(q);
    return new Blob([bytes], { type: 'application/pdf' });
  };
})();
