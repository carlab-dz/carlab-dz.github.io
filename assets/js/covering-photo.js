/* ==========================================================================
   CARLAB — moteur de recoloration des photos de voitures (configurateur covering).
   1) Catalogue : photo d'un modèle + masque de carrosserie préparé (assets/cars/, work/site/build_cars.py).
   2) Photo du client : il touche la carrosserie → la zone de peinture est trouvée (croissance de région
      en couleur Lab). La photo ne quitte jamais le téléphone.
   Dans les deux cas, la carrosserie est repeinte en gardant les reflets et les ombres de la photo.
   ========================================================================== */
const MAX_WORK = window.matchMedia('(max-width: 820px)').matches ? 1100 : 1400; // taille de travail (téléphone : plus léger, plus rapide)
const MAX_SEG = 520;     // taille pour trouver la carrosserie (rapide)

// sRGB ↔ linéaire
const TO_LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; TO_LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const LIN_N = 4096, TO_SRGB = new Uint8ClampedArray(LIN_N + 1);
for (let i = 0; i <= LIN_N; i++) { const c = i / LIN_N; TO_SRGB[i] = Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
const srgb = (v) => TO_SRGB[v <= 0 ? 0 : v >= 1 ? LIN_N : (v * LIN_N) | 0];
const hexLin = (h) => { const n = parseInt(h.slice(1), 16); return [TO_LIN[(n >> 16) & 255], TO_LIN[(n >> 8) & 255], TO_LIN[n & 255]]; };

// rendu du vinyle selon la finition : contraste des ombres, force et seuil des reflets, paillettes
const LOOK = {
  brillant: { contrast: 1.0, spec: 1.0, start: 1.25, lift: 0, sparkle: 0 },
  satine: { contrast: 0.78, spec: 0.42, start: 1.35, lift: 0.02, sparkle: 0 },
  mat: { contrast: 0.55, spec: 0.1, start: 1.5, lift: 0.035, sparkle: 0 },
  metal: { contrast: 1.12, spec: 1.1, start: 1.2, lift: 0, sparkle: 0.09 }
};

export function createPhotoEngine(view) {
  const vctx = view.getContext('2d');
  const work = document.createElement('canvas'), wctx = work.getContext('2d', { willReadFrequently: true });
  const segC = document.createElement('canvas'), sctx = segC.getContext('2d', { willReadFrequently: true });
  const maskS = document.createElement('canvas'), mctx = maskS.getContext('2d');
  const maskB = document.createElement('canvas'), bctx = maskB.getContext('2d', { willReadFrequently: true });
  let W = 0, H = 0, SW = 0, SH = 0, orig = null, out = null, lab = null, grad = null, mask = null, alpha = null, Lm = 0.2;
  let look = { color: '#15254a', fin: 'brillant' }, tol = 16, showOrig = false, fit = { x: 0, y: 0, w: 1, h: 1 };
  let preset = null; // { bbox } quand la photo vient du catalogue (masque déjà prêt)
  // studio : voiture entière détourée (catalogue) → posée sur un sol de studio avec ombre et reflet
  let studio = null, layersDirty = true;
  // catalogue : pixels de peinture (masque > 0) et leur clarté relative, calculés une fois par voiture.
  // Changer de couleur ne recalcule que ces pixels (rapide sur téléphone), pas toute l'image.
  let pIdx = null, pRat = null, carImg = null, refImg = null;
  const carC = document.createElement('canvas'), cctx = carC.getContext('2d');
  const refC = document.createElement('canvas'), rctx = refC.getContext('2d');
  const shC = document.createElement('canvas'), shctx = shC.getContext('2d');

  /* ----- image ----- */
  // chaque chargement a un numéro : si on choisit une autre voiture pendant qu'une image arrive,
  // l'ancienne est ignorée (sinon photo d'une voiture + masque d'une autre)
  let loadTok = 0;
  async function load(src, seg = true) {
    const tok = ++loadTok;
    let bmp;
    if (src instanceof Blob) {
      try { bmp = await createImageBitmap(src, { imageOrientation: 'from-image' }); }
      catch (e) { bmp = await imgFrom(URL.createObjectURL(src)); }
    } else bmp = await imgFrom(src);
    if (tok !== loadTok) return false;
    preset = null; studio = null; pIdx = pRat = carImg = refImg = null;
    setImage(bmp, seg);
    return true;
  }
  function setImage(bmp, seg) {
    const iw = bmp.width, ih = bmp.height, k = Math.min(1, MAX_WORK / Math.max(iw, ih));
    W = Math.round(iw * k); H = Math.round(ih * k);
    work.width = W; work.height = H; wctx.drawImage(bmp, 0, 0, W, H);
    orig = wctx.getImageData(0, 0, W, H); out = new ImageData(new Uint8ClampedArray(orig.data), W, H);
    alpha = null; maskB.width = W; maskB.height = H;
    if (!seg) return;
    const ks = Math.min(1, MAX_SEG / Math.max(W, H));
    SW = Math.max(1, Math.round(W * ks)); SH = Math.max(1, Math.round(H * ks));
    segC.width = SW; segC.height = SH; sctx.drawImage(work, 0, 0, SW, SH);
    const sd = sctx.getImageData(0, 0, SW, SH).data;
    lab = new Float32Array(SW * SH * 3);
    for (let i = 0, p = 0; i < sd.length; i += 4, p += 3) toLab(TO_LIN[sd[i]], TO_LIN[sd[i + 1]], TO_LIN[sd[i + 2]], lab, p);
    grad = edges();
    mask = new Uint8Array(SW * SH);
    maskS.width = SW; maskS.height = SH;
    draw();
  }

  // photo du catalogue : le masque de carrosserie est fourni (niveaux de gris, même cadrage que la photo)
  async function loadPreset(src, maskSrc, bbox, carSrc) {
    const tok = ++loadTok;
    const [img, mimg, cimg] = await Promise.all([imgFrom(src), imgFrom(maskSrc), carSrc ? imgFrom(carSrc).catch(() => null) : null]);
    if (tok !== loadTok) return false; // une autre voiture a été choisie entre-temps
    setImage(img, false);
    preset = { bbox: bbox || [0, 0, 1, 1] }; pIdx = pRat = carImg = refImg = null;
    studio = cimg ? buildStudio(cimg) : null; layersDirty = true;
    bctx.clearRect(0, 0, W, H); bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(mimg, 0, 0, W, H);
    const a = bctx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < a.length; i += 4) a[i + 3] = a[i]; // gris → opacité
    alpha = a;
    // clarté de référence de la peinture d'origine : canal le plus fort (plus fiable sur une peinture vive)
    const o = orig.data, vs = [];
    for (let i = 0; i < a.length; i += 16) if (a[i + 3] > 160) vs.push(Math.max(TO_LIN[o[i]], TO_LIN[o[i + 1]], TO_LIN[o[i + 2]]));
    vs.sort((x, y) => x - y);
    Lm = Math.max(0.01, vs.length ? vs[(vs.length * 0.5) | 0] : 0.3);
    let cnt = 0;
    for (let i = 3; i < a.length; i += 4) if (a[i]) cnt++;
    pIdx = new Int32Array(cnt); pRat = new Float32Array(cnt);
    for (let i = 0, k = 0; i < a.length; i += 4) {
      if (!a[i + 3]) continue;
      const r = TO_LIN[o[i]], g = TO_LIN[o[i + 1]], b = TO_LIN[o[i + 2]];
      pIdx[k] = i; pRat[k] = (r > g ? (r > b ? r : b) : (g > b ? g : b)) / Lm; k++;
    }
    recolor(); draw();
    return true;
  }
  // voiture détourée : opacité, ligne du sol (passe sous les pneus), ombre de contact
  function buildStudio(cimg) {
    bctx.clearRect(0, 0, W, H); bctx.drawImage(cimg, 0, 0, W, H);
    const px = bctx.getImageData(0, 0, W, H).data, A = new Uint8Array(W * H);
    for (let i = 0, p = 0; p < A.length; i += 4, p++) A[p] = px[i];
    const ybot = new Float32Array(W).fill(-1);
    let x0 = W, x1 = -1, top = H;
    for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) if (A[y * W + x] > 128) { ybot[x] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; break; }
    if (x1 < x0) return null;
    for (let y = 0; y < H && top === H; y++) for (let x = x0; x <= x1; x++) if (A[y * W + x] > 128) { top = y; break; }
    let bmax = 0;
    for (let x = x0; x <= x1; x++) { if (ybot[x] < 0) ybot[x] = ybot[x - 1] > 0 ? ybot[x - 1] : 0; if (ybot[x] > bmax) bmax = ybot[x]; }
    // enveloppe basse : maximum glissant (≈ un tiers de la voiture) puis lissage → droite qui touche les pneus
    const n = x1 - x0 + 1, win = Math.max(5, (n * 0.34) | 0), env = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.max(0, i - (win >> 1)); j <= Math.min(n - 1, i + (win >> 1)); j++) if (ybot[x0 + j] > m) m = ybot[x0 + j]; env[i] = m; }
    const box = (arr, r) => { const o = new Float32Array(arr.length); for (let i = 0; i < arr.length; i++) { let s = 0, c = 0; for (let j = i - r; j <= i + r; j++) { const k = j < 0 ? 0 : j >= arr.length ? arr.length - 1 : j; s += arr[k]; c++; } o[i] = s / c; } return o; };
    const floorL = box(box(env, win >> 3), win >> 3);
    const floor = new Float32Array(W); for (let i = 0; i < n; i++) floor[x0 + i] = floorL[i];
    const carh = bmax - top, refl = Math.round(carh * 0.3);
    // ombre : serrée là où la voiture touche le sol (pneus), douce sous toute la voiture
    shC.width = W; shC.height = H + refl;
    const sh = shctx.createImageData(W, H + refl), sd = sh.data;
    const st = carh * 0.022, ss = carh * 0.07, ends = n * 0.06;
    for (let x = x0; x <= x1; x++) {
      const i = x - x0, near = Math.max(0, Math.min(1, 1 - (floor[x] - ybot[x]) / (carh * 0.06)));
      const fade = Math.min(1, Math.min(i, n - 1 - i) / ends);
      const yA = Math.max(0, (floor[x] - ss * 3) | 0), yB = Math.min(H + refl - 1, (floor[x] + ss * 3) | 0);
      for (let y = yA; y <= yB; y++) {
        const d = y - floor[x];
        let a = Math.exp(-0.5 * (d / st) ** 2) * (0.25 + 0.6 * near) + Math.exp(-0.5 * (d / ss) ** 2) * 0.42;
        a = Math.min(0.9, a) * fade;
        sd[(y * W + x) * 4 + 3] = a * 255;
      }
    }
    shctx.putImageData(sh, 0, 0);
    return { A, floor, x0, x1, top, bot: bmax, refl, carh };
  }
  // calques voiture + reflet, refaits à chaque couleur (ou « voir l'original »)
  // 1re fois pour une voiture : toute l'image ; ensuite seuls les pixels de peinture sont recopiés (le reste ne change jamais)
  function buildLayers() {
    const src = (showOrig ? orig : out).data, A = studio.A, refl = studio.refl;
    let cd;
    if (!carImg || !refImg) {
      carC.width = W; carC.height = H; refC.width = W; refC.height = H + refl;
      carImg = cctx.createImageData(W, H); cd = carImg.data;
      cd.set(src);
      for (let p = 0, i = 3; p < A.length; p++, i += 4) cd[i] = A[p];
      refImg = rctx.createImageData(W, H + refl);
    } else {
      cd = carImg.data;
      if (pIdx) for (let k = 0; k < pIdx.length; k++) { const i = pIdx[k]; cd[i] = src[i]; cd[i + 1] = src[i + 1]; cd[i + 2] = src[i + 2]; }
      else for (let i = 0; i < cd.length; i += 4) { cd[i] = src[i]; cd[i + 1] = src[i + 1]; cd[i + 2] = src[i + 2]; }
    }
    cctx.putImageData(carImg, 0, 0);
    // reflet : mêmes positions à chaque couleur, on réécrit seulement les valeurs
    const rd = refImg.data, L = refl * 0.45;
    if (!studio.rw) { studio.rw = new Float32Array(refl + 1); for (let k = 1; k <= refl; k++) studio.rw[k] = 0.2 * Math.exp(-((k / L) ** 2)); }
    const rw = studio.rw;
    for (let x = studio.x0; x <= studio.x1; x++) {
      const f = studio.floor[x];
      for (let k = 1; k <= refl; k++) {
        const yd = Math.round(f + k), ys = Math.round(f - k);
        if (ys < 0 || yd >= H + refl) break;
        const si = (ys * W + x) * 4, di = (yd * W + x) * 4, a = cd[si + 3]; if (!a) continue;
        rd[di] = cd[si] * 0.8; rd[di + 1] = cd[si + 1] * 0.8; rd[di + 2] = cd[si + 2] * 0.8;
        rd[di + 3] = a * rw[k];
      }
    }
    rctx.putImageData(refImg, 0, 0);
    layersDirty = false;
  }
  const imgFrom = (url) => new Promise((ok, ko) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = ko; im.src = url; });

  // contours (Sobel sur la clarté lissée + écart de couleur) : la sélection ne les franchit pas
  function edges() {
    const n = SW * SH, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), Lb = new Float32Array(n), Ab = new Float32Array(n), Bb = new Float32Array(n);
    for (let i = 0; i < n; i++) { L[i] = lab[i * 3]; A[i] = lab[i * 3 + 1]; B[i] = lab[i * 3 + 2]; }
    const blur = (src, dst) => {
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= SH) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= SW) continue; s += src[yy * SW + xx]; c++; } }
        dst[y * SW + x] = s / c;
      }
    };
    blur(L, Lb); blur(A, Ab); blur(B, Bb);
    const G = new Float32Array(n);
    for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) {
      const i = y * SW + x;
      const sob = (M) => {
        const gx = M[i - SW + 1] + 2 * M[i + 1] + M[i + SW + 1] - M[i - SW - 1] - 2 * M[i - 1] - M[i + SW - 1];
        const gy = M[i + SW - 1] + 2 * M[i + SW] + M[i + SW + 1] - M[i - SW - 1] - 2 * M[i - SW] - M[i - SW + 1];
        return Math.hypot(gx, gy) / 8;
      };
      G[i] = sob(Lb) + 0.6 * (sob(Ab) + sob(Bb));
    }
    return G;
  }

  function toLab(r, g, b, arr, p) { // linéaire → CIELab (D65)
    let x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    x = f(x); y = f(y); z = f(z);
    arr[p] = 116 * y - 16; arr[p + 1] = 500 * (x - y); arr[p + 2] = 200 * (y - z);
  }

  /* ----- trouver la carrosserie à partir d'un point touché ----- */
  function grow(sx, sy, remove) {
    const n = SW * SH, seen = new Uint8Array(n), q = new Int32Array(n);
    // couleur de départ : moyenne 5×5 autour du point
    let Ls = 0, as = 0, bs = 0, c = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = Math.min(SW - 1, Math.max(0, sx + dx)), y = Math.min(SH - 1, Math.max(0, sy + dy)), p = (y * SW + x) * 3;
      Ls += lab[p]; as += lab[p + 1]; bs += lab[p + 2]; c++;
    }
    Ls /= c; as /= c; bs /= c;
    const chroma = Math.hypot(as, bs), wL = chroma < 10 ? 0.7 : 0.28; // peinture grise/noire/blanche : la clarté compte plus
    const T = tol, T2 = T * T, Tn = (T * 0.42 + 2) ** 2, Gt = 2.2 + T * 0.16; // seuil de contour (plus la précision est fine, plus il est bas)
    let head = 0, tail = 0;
    const s0 = sy * SW + sx; q[tail++] = s0; seen[s0] = 1;
    const region = [];
    while (head < tail) {
      const i = q[head++]; region.push(i);
      const x = i % SW, y = (i / SW) | 0, pi = i * 3;
      for (let k = 0; k < 8; k++) {
        const nx = x + (k === 0 || k === 3 || k === 5 ? -1 : k === 2 || k === 4 || k === 7 ? 1 : 0);
        const ny = y + (k < 3 ? -1 : k > 4 ? 1 : 0);
        if (nx < 0 || ny < 0 || nx >= SW || ny >= SH) continue;
        const j = ny * SW + nx; if (seen[j]) continue;
        const pj = j * 3;
        const dL = (lab[pj] - Ls) * wL, da = lab[pj + 1] - as, db = lab[pj + 2] - bs;
        if (dL * dL + da * da + db * db > T2) continue;
        const nL = (lab[pj] - lab[pi]) * 0.8, na = lab[pj + 1] - lab[pi + 1], nb = lab[pj + 2] - lab[pi + 2];
        if (nL * nL + na * na + nb * nb > Tn) continue; // bord net (vitre, pneu, phare) : on s'arrête
        if (grad[j] > Gt) continue; // contour de la carrosserie : on ne déborde pas sur le décor
        seen[j] = 1; q[tail++] = j;
      }
    }
    if (region.length < 12) return false;
    for (const i of region) mask[i] = remove ? 0 : 1;
    if (!remove) fillHoles();
    return true;
  }
  // bouche les petits trous (logos, poignées, petits reflets) sans toucher aux vitres
  function fillHoles() {
    const n = SW * SH, lab2 = new Int32Array(n).fill(-1), q = new Int32Array(n), maxHole = n * 0.004;
    for (let s = 0; s < n; s++) {
      if (mask[s] || lab2[s] !== -1) continue;
      let head = 0, tail = 0, border = false; q[tail++] = s; lab2[s] = s;
      while (head < tail) {
        const i = q[head++], x = i % SW, y = (i / SW) | 0;
        if (x === 0 || y === 0 || x === SW - 1 || y === SH - 1) border = true;
        const nb = [i - 1, i + 1, i - SW, i + SW];
        for (let k = 0; k < 4; k++) {
          const j = nb[k]; if (j < 0 || j >= n) continue;
          if ((k === 0 && x === 0) || (k === 1 && x === SW - 1)) continue;
          if (!mask[j] && lab2[j] === -1) { lab2[j] = s; q[tail++] = j; }
        }
      }
      if (!border && tail < maxHole) for (let t = 0; t < tail; t++) mask[q[t]] = 1;
    }
  }

  /* ----- masque doux en grand + clarté moyenne de la peinture d'origine ----- */
  function buildAlpha() {
    const md = mctx.createImageData(SW, SH);
    for (let i = 0; i < mask.length; i++) md.data[i * 4 + 3] = mask[i] ? 255 : 0;
    mctx.putImageData(md, 0, 0);
    bctx.clearRect(0, 0, W, H);
    bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = 'high';
    if ('filter' in bctx) bctx.filter = 'blur(' + Math.max(0.6, W / SW * 0.45).toFixed(2) + 'px)';
    bctx.drawImage(maskS, 0, 0, W, H);
    if ('filter' in bctx) bctx.filter = 'none';
    alpha = bctx.getImageData(0, 0, W, H).data;
    // médiane de la luminance sous le masque
    const sd = sctx.getImageData(0, 0, SW, SH).data, ys = [];
    for (let i = 0; i < mask.length; i++) if (mask[i]) { const p = i * 4; ys.push(0.2126 * TO_LIN[sd[p]] + 0.7152 * TO_LIN[sd[p + 1]] + 0.0722 * TO_LIN[sd[p + 2]]); }
    ys.sort((a, b) => a - b);
    Lm = Math.max(0.006, ys.length ? ys[(ys.length * 0.5) | 0] : 0.2);
  }

  /* ----- repeindre en gardant les reflets ----- */
  function recolor() {
    layersDirty = true;
    if (!orig || !out) return; // couleur choisie avant que la photo soit chargée
    const o = orig.data, d = out.data;
    const fast = !!(preset && pIdx && alpha); // catalogue : seuls les pixels de peinture changent, le reste de « out » reste l'original
    if (!fast) d.set(o);
    if (!alpha) return;
    const L = LOOK[look.fin] || LOOK.satine, [cr, cg, cb] = hexLin(look.color);
    const n = fast ? pIdx.length : d.length >> 2;
    for (let p = 0; p < n; p++) {
      let i, ratio;
      if (fast) { i = pIdx[p]; ratio = pRat[p]; }
      else {
        i = p << 2; if (!alpha[i + 3]) continue;
        const r = TO_LIN[o[i]], g = TO_LIN[o[i + 1]], b = TO_LIN[o[i + 2]];
        ratio = (preset ? (r > g ? (r > b ? r : b) : (g > b ? g : b)) : 0.2126 * r + 0.7152 * g + 0.0722 * b) / Lm;
      }
      const a = alpha[i + 3];
      let shade = 1 + (Math.min(ratio, 1.25) - 1) * L.contrast; if (shade < 0) shade = 0;
      shade += L.lift;
      let spec = ratio > L.start ? (ratio - L.start) * Lm * L.spec : 0;
      if (spec > 0.9) spec = 0.9;
      let m = 1;
      if (L.sparkle) { const h = Math.sin(i * 12.9898) * 43758.5453; m = 1 + (h - Math.floor(h) - 0.5) * L.sparkle; }
      const nr = srgb((cr * shade + spec) * m), ng = srgb((cg * shade + spec) * m), nb = srgb((cb * shade + spec) * m);
      const k = a / 255;
      d[i] = o[i] + (nr - o[i]) * k; d[i + 1] = o[i + 1] + (ng - o[i + 1]) * k; d[i + 2] = o[i + 2] + (nb - o[i + 2]) * k;
    }
  }

  /* ----- affichage ----- */
  function draw() {
    const r = view.getBoundingClientRect(); if (!r.width || !W) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
    if (view.width !== cw || view.height !== ch) { view.width = cw; view.height = ch; }
    if (preset && studio) { drawStudio(cw, ch, dpr); return; }
    if (preset) { drawPreset(cw, ch, dpr); return; }
    const s = Math.min(cw / W, ch / H) * 0.94, w = W * s, h = H * s;
    fit = { x: (cw - w) / 2, y: (ch - h) / 2, w, h, dpr };
    wctx.putImageData(showOrig ? orig : out, 0, 0);
    vctx.clearRect(0, 0, cw, ch);
    vctx.imageSmoothingQuality = 'high';
    vctx.save();
    const rad = 18 * dpr; vctx.beginPath();
    if (vctx.roundRect) vctx.roundRect(fit.x, fit.y, w, h, rad); else vctx.rect(fit.x, fit.y, w, h);
    vctx.clip(); vctx.drawImage(work, fit.x, fit.y, w, h); vctx.restore();
  }

  // catalogue « studio » : la voiture détourée posée sur un sol éclairé, avec ombre de contact et reflet
  function drawStudio(cw, ch, dpr) {
    if (layersDirty) buildLayers();
    const S = studio, small = ch < 420 * dpr, room = studioRoom(ch);
    // haut : sous le titre et la couleur ; bas : les roues au-dessus du bouton « Maintenir » (mesurés dans la page)
    let top = Math.max(small ? 0.2 : 0.21, room[0]), bot = Math.max(small ? 0.12 : 0.18, room[1]);
    if (top + bot > 0.6) { const k = 0.6 / (top + bot); top *= k; bot *= k; }
    const bw = S.x1 - S.x0, bh = S.bot - S.top;
    const s = Math.min(cw * 0.86 / bw, ch * (1 - top - bot) / bh);
    const x = cw / 2 - (S.x0 + bw / 2) * s, floorY = ch * (1 - bot), y = floorY - S.bot * s;
    fit = { x, y, w: W * s, h: H * s, dpr };
    vctx.clearRect(0, 0, cw, ch);
    // sol : lumière douce sous la voiture
    const g = vctx.createRadialGradient(cw / 2, floorY, 0, cw / 2, floorY, bw * s * 0.62);
    g.addColorStop(0, 'rgba(255,255,255,.11)'); g.addColorStop(0.55, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    vctx.save(); vctx.translate(cw / 2, floorY); vctx.scale(1, 0.22); vctx.translate(-cw / 2, -floorY);
    vctx.fillStyle = g; vctx.fillRect(0, floorY - bw * s, cw, bw * s * 2); vctx.restore();
    // ligne d'horizon très discrète
    const hz = vctx.createLinearGradient(0, 0, cw, 0);
    hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(0.5, 'rgba(255,255,255,.05)'); hz.addColorStop(1, 'rgba(255,255,255,0)');
    vctx.fillStyle = hz; vctx.fillRect(0, Math.round(floorY - (S.bot - S.top) * s * 0.42), cw, Math.max(1, dpr));
    vctx.imageSmoothingQuality = 'high';
    vctx.drawImage(refC, x, y, W * s, (H + S.refl) * s);
    vctx.drawImage(shC, x, y, W * s, (H + S.refl) * s);
    vctx.drawImage(carC, x, y, W * s, H * s);
  }

  // place prise par le titre (haut) et le bouton de comparaison (bas) de la scène, en fraction de la hauteur.
  // offsetTop (et pas getBoundingClientRect) : les animations d'apparition ne faussent pas la mesure.
  function studioRoom(ch) {
    const st = view.parentElement; if (!st || !ch) return [0, 0];
    const off = (el) => { let y = 0, e = el; while (e && e !== st) { y += e.offsetTop; e = e.offsetParent; } return e === st ? y : null; };
    const vy = off(view) || 0, vh = view.offsetHeight || ch;
    const t = st.querySelector('.c3d-title'), b = st.querySelector('.c3d-compare');
    let top = 0, bot = 0;
    if (t && t.offsetHeight) { const y = off(t); if (y !== null) top = (y + t.offsetHeight - vy + 10) / vh; }
    if (b && b.offsetHeight && getComputedStyle(b).display !== 'none') { const y = off(b); if (y !== null) bot = (vy + vh - y + 6) / vh; }
    return [Math.min(Math.max(top, 0), 0.45), Math.min(Math.max(bot, 0), 0.35)];
  }

  // catalogue : la photo remplit la scène, cadrée sur la voiture ; les bords qui restent visibles se fondent dans le fond
  function drawPreset(cw, ch, dpr) {
    const [u0, v0, u1, v1] = preset.bbox;
    const bw = (u1 - u0) * W, bh = (v1 - v0) * H * 1.16; // + roues sous la carrosserie
    const cx = (u0 + u1) / 2 * W, cy = ((v0 + v1) / 2 + (v1 - v0) * 0.06) * H;
    const top = ch < 420 * dpr ? 0.15 : 0.11, bot = 0.1; // place pour le titre (haut) et le bouton (bas)
    const sCover = Math.max(cw / W, ch / H), sCar = Math.min(cw * 0.92 / bw, ch * (1 - top - bot) / bh);
    const s = Math.min(sCover, sCar), w = W * s, h = H * s;
    let x = cw / 2 - cx * s, y = ch * (top + (1 - top - bot) / 2) - cy * s;
    x = w >= cw ? Math.min(0, Math.max(cw - w, x)) : Math.max(0, Math.min(cw - w, x));
    y = h >= ch ? Math.min(0, Math.max(ch - h, y)) : Math.max(0, Math.min(ch - h, y));
    fit = { x, y, w, h, dpr };
    wctx.putImageData(showOrig ? orig : out, 0, 0);
    vctx.clearRect(0, 0, cw, ch);
    vctx.imageSmoothingQuality = 'high';
    vctx.drawImage(work, x, y, w, h);
    // fondu des bords visibles (on efface vers la transparence : le fond de la scène apparaît)
    vctx.save(); vctx.globalCompositeOperation = 'destination-out';
    const f = Math.min(w, h) * 0.16;
    const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = vctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      vctx.fillStyle = g; vctx.fillRect(rx, ry, rw, rh);
    };
    // en haut et en bas, le fondu va jusqu'à la voiture (toit / bas des roues) : pas d'effet « bande de photo »
    const carT = y + (cy - bh / 2) * s, carB = y + (cy + bh / 2) * s;
    const ft = Math.max(f, carT - y - h * 0.01), fb = Math.max(f, y + h - carB - h * 0.01);
    if (x > 0.5) edge(x, 0, x + f, 0, x - 1, 0, f + 1, ch);
    if (x + w < cw - 0.5) edge(x + w, 0, x + w - f, 0, x + w - f, 0, f + 1, ch);
    if (y > 0.5) edge(0, y, 0, y + ft, 0, y - 1, cw, ft + 1);
    if (y + h < ch - 0.5) edge(0, y + h, 0, y + h - fb, 0, y + h - fb, cw, fb + 1);
    vctx.restore();
  }

  return {
    load: (src) => load(src),
    loadPreset: (src, maskSrc, bbox, carSrc) => loadPreset(src, maskSrc, bbox, carSrc),
    isPreset: () => !!preset,
    // point touché (coordonnées écran) → carrosserie ; renvoie false si on a touché à côté de la photo
    tap(clientX, clientY, remove) {
      if (preset || !lab) return false;
      const r = view.getBoundingClientRect(), px = (clientX - r.left) * fit.dpr, py = (clientY - r.top) * fit.dpr;
      const u = (px - fit.x) / fit.w, v = (py - fit.y) / fit.h;
      if (u < 0 || v < 0 || u > 1 || v > 1) return false;
      const ok = grow(Math.min(SW - 1, (u * SW) | 0), Math.min(SH - 1, (v * SH) | 0), remove);
      if (ok) { buildAlpha(); recolor(); draw(); }
      return ok;
    },
    // photo du client : trouver la carrosserie tout seul (la couleur la plus présente au centre de la photo),
    // pour que la voiture change de couleur dès le premier choix, sans toucher la photo. false = pas sûr → le client touche.
    auto() {
      if (preset || !lab) return false;
      const cand = [];
      for (let v = 0.36; v <= 0.63; v += 0.03) for (let u = 0.22; u <= 0.78; u += 0.04) {
        const sx = Math.min(SW - 3, Math.max(2, (u * SW) | 0)), sy = Math.min(SH - 3, Math.max(2, (v * SH) | 0));
        let L = 0, a = 0, b = 0, g = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = (sy + dy) * SW + sx + dx, p = i * 3; L += lab[p]; a += lab[p + 1]; b += lab[p + 2]; g += grad[i]; }
        if (g / 25 > 3) continue; // sur un contour (vitre, poignée, phare) : pas un bon point
        cand.push({ sx, sy, L: L / 25, a: a / 25, b: b / 25 });
      }
      if (cand.length < 6) return false;
      // pour chaque point : combien d'autres ont la même teinte ; la carrosserie est souvent le groupe le plus grand
      for (const c of cand) {
        const ch = Math.hypot(c.a, c.b), wL = ch < 10 ? 0.7 : 0.28;
        c.grp = cand.filter((o) => { const dL = (o.L - c.L) * wL, da = o.a - c.a, db = o.b - c.b; return dL * dL + da * da + db * db < 100; });
        c.score = c.grp.length + Math.min(ch, 40) / 20; // à égalité, la plus colorée (pas le pneu ni la vitre)
      }
      cand.sort((x, y) => y.score - x.score);
      const n = SW * SH, keep = mask.slice(), tried = new Set(); let tries = 0;
      // une zone qui touche beaucoup les bords de la photo = le sol, la route, un mur ou le ciel : on l'annule
      const decor = (before) => {
        let top = 0, bot = 0, lef = 0, rig = 0, add = 0, sy = 0;
        for (let i = 0; i < n; i++) {
          if (!mask[i] || before[i]) continue;
          add++; const x = i % SW, y = (i / SW) | 0; sy += y;
          if (y <= 1) top++; if (y >= SH - 2) bot++; if (x <= 1) lef++; if (x >= SW - 2) rig++;
        }
        return add > n * 0.4 || (add && sy / add > SH * 0.7) || top > SW * 0.12 || bot > SW * 0.3 || lef > SH * 0.3 || rig > SH * 0.3;
      };
      for (const best of cand) {
        if (tries >= 3) break;
        if (best.grp.length < 4 || tried.has(best)) continue;
        best.grp.forEach((o) => tried.add(o)); tries++;
        mask.fill(0);
        const step = Math.max(1, Math.floor(best.grp.length / 8));
        const seeds = best.grp.filter((_, k) => k % step === 0).slice(0, 8);
        for (const s of seeds) {
          if (mask[s.sy * SW + s.sx]) continue;
          const before = mask.slice();
          if (grow(s.sx, s.sy, false) && decor(before)) mask.set(before);
        }
        let area = 0;
        for (let i = 0; i < n; i++) if (mask[i]) area++;
        if (area / n >= 0.03 && area / n <= 0.5) { buildAlpha(); recolor(); draw(); return true; }
      }
      mask.set(keep);
      return false;
    },
    seeds(list) { // points de départ connus (photos de démo), coordonnées 0..1
      let any = false;
      list.forEach(([u, v]) => { if (grow(Math.min(SW - 1, (u * SW) | 0), Math.min(SH - 1, (v * SH) | 0), false)) any = true; });
      if (any) { buildAlpha(); recolor(); draw(); }
      return any;
    },
    set(next) { look = Object.assign({}, look, next); recolor(); draw(); },
    tolerance(t) { tol = t; },
    reset() { if (mask) mask.fill(0); alpha = null; recolor(); draw(); },
    compare(on) { showOrig = on; layersDirty = true; draw(); },
    hasMask: () => !!alpha,
    redraw: draw,
    ready: () => !!orig
  };
}
