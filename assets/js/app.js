/* ==========================================================================
   CARLAB — comportement de la page
   Réglages (téléphone, WhatsApp, pixels, Google Sheets…) : config.js
   ========================================================================== */
(() => {
  'use strict';

  const C = window.CARLAB || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const params = new URLSearchParams(location.search);
  const body = document.body;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const onView = (el, cb, opts) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver((en) => en.forEach((e) => cb(e.isIntersecting, e)), opts || {}).observe(el);
  };

  /* ---------- 1. D'où vient le visiteur (pub, Instagram…) ---------- */
  const ATTR_KEY = 'carlab_attr';
  const ATTR_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'];
  let attr = {};
  try { attr = JSON.parse(sessionStorage.getItem(ATTR_KEY) || '{}') || {}; } catch (e) { attr = {}; }
  if (ATTR_FIELDS.some((k) => params.get(k))) {
    attr = {};
    ATTR_FIELDS.forEach((k) => { if (params.get(k)) attr[k] = params.get(k); });
    attr.referrer = document.referrer || '';
    attr.landing = location.pathname + location.search;
  } else if (!attr.landing) {
    attr.referrer = document.referrer || '';
    attr.landing = location.pathname + location.search;
  }
  try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr)); } catch (e) { /* navigation privée */ }
  function sourceLabel() {
    if (attr.utm_source) return attr.utm_source + (attr.utm_medium ? ' / ' + attr.utm_medium : '');
    if (attr.fbclid) return 'Meta (pub)';
    if (attr.gclid) return 'Google (pub)';
    if (attr.ttclid) return 'TikTok (pub)';
    if (attr.referrer) { try { return new URL(attr.referrer).hostname.replace(/^www\./, ''); } catch (e) { /* */ } }
    return 'Direct';
  }

  /* ---------- 2. Liens remplis depuis config.js ---------- */
  const WA_NUMBER = String(C.whatsapp || '213670418413').replace(/\D/g, '');
  const waLink = (msg) => 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  const mapsQ = encodeURIComponent(C.mapsQuery || 'Carlab Baba Hassen Alger');
  $$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa || 'Bonjour Carlab'); a.target = '_blank'; a.rel = 'noopener'; });
  if (C.phoneIntl) $$('[data-tel]').forEach((a) => { a.href = 'tel:' + C.phoneIntl; });
  if (C.phoneDisplay) $$('[data-phone]').forEach((s) => { s.textContent = C.phoneDisplay; });
  if (C.email) $$('[data-email]').forEach((a) => { a.href = 'mailto:' + C.email; a.textContent = C.email; });
  if (C.instagram) $$('[data-ig]').forEach((a) => { a.href = C.instagram; });
  if (C.instagramHandle) $$('[data-ig-handle]').forEach((s) => { s.textContent = C.instagramHandle; });
  if (C.address) $$('[data-address]').forEach((s) => { s.textContent = C.address; });
  if (C.hours) $$('[data-hours]').forEach((s) => { s.textContent = C.hours; });
  $$('[data-maps]').forEach((a) => { a.href = 'https://www.google.com/maps/dir/?api=1&destination=' + mapsQ; });
  $$('[data-waze]').forEach((a) => { a.href = 'https://waze.com/ul?q=' + mapsQ + '&navigate=yes'; });
  $$('[data-reviews]').forEach((a) => { a.href = C.googleReviewsUrl || ('https://www.google.com/maps/search/?api=1&query=' + mapsQ); });
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 3. Pixels pub & statistiques (seulement si renseignés) ---------- */
  if (C.metaPixelId) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', C.metaPixelId);
    window.fbq('track', 'PageView');
  }
  if (C.ga4Id) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', C.ga4Id);
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga4Id);
    document.head.appendChild(s);
  }
  if (C.tiktokPixelId) {
    /* eslint-disable */
    !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=r+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(C.tiktokPixelId);ttq.page();}(window,document,'ttq');
    /* eslint-enable */
  }
  function track(ev, data) {
    data = data || {};
    try {
      if (window.fbq) {
        if (ev === 'lead') window.fbq('track', 'Lead', data);
        else if (ev === 'contact') window.fbq('track', 'Contact', data);
      }
      if (window.gtag && C.ga4Id) window.gtag('event', ev === 'lead' ? 'generate_lead' : ev, data);
      if (window.ttq && window.ttq.track) {
        if (ev === 'lead') window.ttq.track('SubmitForm');
        else if (ev === 'contact') window.ttq.track('Contact');
      }
    } catch (e) { /* un bloqueur de pub ne doit jamais casser la page */ }
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]');
    if (a) track('contact', { method: a.dataset.track });
  });

  /* ---------- 4. Titre adapté à la pub (?s=ppf, ?s=fume…) ---------- */
  const vKey = (params.get('s') || params.get('service') || '').toLowerCase();
  const variant = C.variants && C.variants[vKey];
  if (variant) {
    $$('[data-v]').forEach((el) => { const k = el.dataset.v; if (variant[k]) el.textContent = variant[k]; });
    document.title = (variant.tab || variant.title) + ' · Carlab';
  }

  /* ---------- 5. En-tête, barre de progression, menus ---------- */
  const header = $('#header');
  const prog = $('#progress');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 30);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')';
    updateRail();
    updateDeck();
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  const burger = $('.burger'), mnav = $('#mnav');
  const setMenu = (open) => {
    body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    mnav.setAttribute('aria-hidden', String(!open));
    body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('nav-open')));
  $$('a', mnav).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  const megaBtn = $('.nav-btn'), mega = $('#mega'), megaItem = $('.has-mega');
  let megaTimer;
  const setMega = (open) => { mega.classList.toggle('is-open', open); megaBtn.setAttribute('aria-expanded', String(open)); };
  if (megaBtn) {
    megaBtn.addEventListener('click', () => setMega(!mega.classList.contains('is-open')));
    if (finePointer) {
      megaItem.addEventListener('pointerenter', () => { clearTimeout(megaTimer); setMega(true); });
      megaItem.addEventListener('pointerleave', () => { megaTimer = setTimeout(() => setMega(false), 180); });
    }
    $$('a', mega).forEach((a) => a.addEventListener('click', () => setMega(false)));
    document.addEventListener('click', (e) => { if (!megaItem.contains(e.target)) setMega(false); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (body.classList.contains('nav-open')) setMenu(false);
    if (mega && mega.classList.contains('is-open')) { setMega(false); megaBtn.focus(); }
  });

  /* ---------- 6. Dégradé animé (hero + CTA final) ---------- */
  function aurora(canvas, blobs, base) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 192, H = 120;
    canvas.width = W; canvas.height = H;
    const still = window.matchMedia('(max-width: 820px)').matches; // téléphone : fond fixe, plus fluide
    let run = false, last = 0;
    const t0 = performance.now() - Math.random() * 20000;
    const draw = (now) => {
      if (run && !reduce && !still) requestAnimationFrame(draw);
      if (now - last < 33) return; // ~30 i/s suffisent
      last = now;
      const t = (now - t0) / 1000;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
      blobs.forEach((b) => {
        const x = (b.x + Math.sin(t * b.s + b.p) * b.a) * W;
        const y = (b.y + Math.cos(t * b.s * 0.8 + b.p * 1.7) * b.a) * H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.r * W);
        g.addColorStop(0, b.c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
    };
    draw(performance.now() + 100);
    onView(canvas, (vis) => { const was = run; run = vis; if (vis && !was) requestAnimationFrame(draw); });
  }
  aurora($('#heroCanvas'), [
    { c: 'rgba(15,90,69,.95)', x: .18, y: .25, r: .55, a: .14, s: .23, p: 0 },
    { c: 'rgba(27,122,93,.6)', x: .55, y: .85, r: .5, a: .16, s: .19, p: 2 },
    { c: 'rgba(20,105,80,.5)', x: .78, y: .28, r: .42, a: .12, s: .27, p: 4 },
    { c: 'rgba(120,190,165,.12)', x: .7, y: .62, r: .3, a: .18, s: .31, p: 1 },
    { c: 'rgba(5,40,32,.9)', x: .4, y: .45, r: .45, a: .2, s: .17, p: 3 }
  ], '#03100C');
  aurora($('#finalCanvas'), [
    { c: 'rgba(15,90,69,.9)', x: .25, y: .4, r: .5, a: .15, s: .21, p: 1 },
    { c: 'rgba(198,140,42,.5)', x: .72, y: .55, r: .45, a: .14, s: .25, p: 3 },
    { c: 'rgba(27,122,93,.55)', x: .5, y: .2, r: .4, a: .18, s: .18, p: 5 }
  ], '#020B08');

  /* ---------- 7. Titre du hero : mots qui montent ---------- */
  let wi = 0;
  $$('[data-split]').forEach((el) => {
    const words = el.textContent.trim().split(/[ \t\n\r]+/); // l'espace insécable ( ) garde deux mots ensemble
    el.innerHTML = words.map((w) => '<span class="w" style="transition-delay:' + (0.12 + (wi++) * 0.07).toFixed(2) + 's">' + esc(w) + '</span>').join(' ');
  });
  ['.hero-news', '.hero .eyebrow', '.hero-sub', '.hero-ctas', '.trust', '.hero-deck'].forEach((s, i) => {
    const el = $(s);
    if (el) { el.setAttribute('data-reveal', ''); el.style.setProperty('--d', (0.05 + i * 0.09).toFixed(2) + 's'); }
  });
  const heroTitle = $('.hero-title');
  requestAnimationFrame(() => requestAnimationFrame(() => heroTitle && heroTitle.classList.add('is-split-in')));
  setTimeout(() => heroTitle && heroTitle.classList.add('is-split-in'), 500); // secours : le titre ne reste jamais invisible

  /* Titres de section : les mots montent un par un quand le titre arrive à l'écran */
  if (!reduce) $$('section h2').forEach((h) => {
    if (h.closest('.hero')) return;
    let i = 0;
    $$('.h-title, .h-accent', h).forEach((part) => {
      if (part.children.length) return;
      const words = part.textContent.trim().split(/[ \t\n\r]+/);
      part.innerHTML = words.map((w) => '<span class="w" style="transition-delay:' + (0.1 + (i++) * 0.07).toFixed(2) + 's">' + esc(w) + '</span>').join(' ');
    });
    if (!h.closest('[data-reveal]')) h.setAttribute('data-reveal', '');
  });

  /* ---------- 8. Apparition au défilement ---------- */
  $$('.bento, .p-steps, .gallery').forEach((g) => {
    $$('[data-reveal]', g).forEach((el, i) => { if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', ((i % 3) * 0.08).toFixed(2) + 's'); });
  });
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    $$('[data-reveal]').forEach((el) => io.observe(el));
  } else {
    $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 9. Profondeur : hero 3D, halo des cartes, inclinaison, boutons aimantés ---------- */
  const stage = $('#heroStage');
  // l'éventail de cartes s'ouvre quand on descend
  function updateDeck() {
    if (!stage || reduce) return;
    const p = clamp(window.scrollY / (window.innerHeight * 0.7), 0, 1);
    stage.style.setProperty('--open', p.toFixed(3));
  }
  if (stage && finePointer && !reduce) {
    const cards = $$('.deck-card', stage);
    const floats = $$('.float', stage);
    const hero = $('#accueil');
    let raf = 0, nx = 0, ny = 0;
    const apply = () => {
      raf = 0;
      cards.forEach((c) => {
        const d = parseFloat(c.dataset.depth) || 1;
        c.style.setProperty('--px', (nx * d * 16).toFixed(1) + 'px');
        c.style.setProperty('--py', (ny * d * 10).toFixed(1) + 'px');
      });
      floats.forEach((f) => {
        const d = parseFloat(f.dataset.depth) || 1;
        f.style.transform = 'translate3d(' + (nx * d * 9).toFixed(1) + 'px,' + (ny * d * 7).toFixed(1) + 'px,0)';
      });
    };
    hero.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      nx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
      ny = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1);
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', () => { nx = 0; ny = 0; if (!raf) raf = requestAnimationFrame(apply); });
  }
  if (finePointer) {
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest && e.target.closest('.spot');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    if (!reduce) {
      $$('[data-tilt]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = 'perspective(900px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg) scale(1.02)';
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });
      $$('.magnetic').forEach((b) => {
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
          b.style.transform = 'translate(' + (x * 0.12).toFixed(1) + 'px,' + (y * 0.22 - 2).toFixed(1) + 'px)';
        });
        b.addEventListener('pointerleave', () => { b.style.transform = ''; });
      });
    }
  }

  /* ---------- 10. Note Google 0.0 → 5.0 + étoiles ---------- */
  const score = $('.score');
  if (score) {
    const num = $('[data-count]', score);
    const stars = $$('.score-stars .i', score);
    const target = parseFloat(num.dataset.count) || 5;
    let played = false;
    onView(score, (vis) => {
      if (!vis || played) return;
      played = true;
      if (reduce) { num.textContent = target.toFixed(1).replace('.', ','); stars.forEach((s) => s.classList.add('on')); return; }
      const t0 = performance.now(), dur = 1500;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        num.textContent = (target * e).toFixed(1).replace('.', ',');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      stars.forEach((s, i) => setTimeout(() => s.classList.add('on'), 300 + i * 200));
    }, { threshold: 0.4 });
  }
  /* Avis : « il y a … » recalculé chaque jour comme sur Google ; « Nouveau » pendant 30 jours */
  const ago = (iso) => {
    const d = Math.max(0, (Date.now() - new Date(iso + 'T12:00:00').getTime()) / 864e5);
    if (d < 1) return 'aujourd\'hui';
    if (d < 7) { const n = Math.floor(d); return n === 1 ? 'il y a un jour' : 'il y a ' + n + ' jours'; }
    if (d < 30) { const n = Math.floor(d / 7); return n === 1 ? 'il y a une semaine' : 'il y a ' + n + ' semaines'; }
    if (d < 365) { const n = Math.max(1, Math.floor(d / 30.44)); return n === 1 ? 'il y a un mois' : 'il y a ' + n + ' mois'; }
    const n = Math.floor(d / 365.25); return n === 1 ? 'il y a un an' : 'il y a ' + n + ' ans';
  };
  $$('time[data-ago]').forEach((t) => { t.textContent = ago(t.dataset.ago); });
  $$('.gcard').forEach((c) => {
    const t = $('.gc-meta time', c), n = $('.gc-new', c);
    if (t && n) n.hidden = (Date.now() - new Date(t.dataset.ago + 'T12:00:00').getTime()) / 864e5 > 30;
  });
  // « Plus » seulement quand l'avis est coupé (comme sur Google)
  const checkMore = () => $$('.gcard').forEach((c) => {
    const t = $('.gc-text', c), m = $('.gc-more', c);
    if (t && m) m.hidden = t.scrollHeight <= t.clientHeight + 2;
  });
  window.addEventListener('load', checkMore);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkMore);
  let moreT = 0; window.addEventListener('resize', () => { clearTimeout(moreT); moreT = setTimeout(checkMore, 200); });
  $$('.rv-track, .k-track').forEach((t) => {
    Array.from(t.children).forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); if (k.matches('a')) k.tabIndex = -1; t.appendChild(k); });
  });

  /* Bandeau or : les chiffres comptent */
  $$('.stats [data-to]').forEach((el) => {
    const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0;
    const fmt = (v) => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('fr-FR').replace(/[  ]/g, ' ');
    let played = false;
    onView(el, (vis) => {
      if (!vis || played) return;
      played = true;
      if (reduce) { el.textContent = fmt(to); return; }
      const t0 = performance.now(), dur = 1600;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(to * e);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.5 });
  });

  /* ---------- 11. Étapes : étape active + rail ---------- */
  const pSteps = $$('.p-step');
  const rail = $('#pRail'), processSec = $('#process');
  pSteps.forEach((s) => onView(s, (vis) => {
    if (vis) { pSteps.forEach((o) => o.classList.toggle('is-active', o === s)); }
  }, { rootMargin: '-42% 0px -42% 0px' }));
  if (pSteps[0]) pSteps[0].classList.add('is-active');
  function updateRail() {
    if (!rail || !processSec) return;
    const r = processSec.getBoundingClientRect();
    const p = clamp((window.innerHeight * 0.5 - r.top) / r.height, 0, 1);
    rail.style.transform = 'scaleY(' + p.toFixed(3) + ')';
  }
  onScroll();

  /* ---------- 12. Démo PPF : vraie photo (Audi Q3 de l'atelier) + vrais éclats ----------
     Gauche = vernis nu : chaque gravillon laisse un éclat (apprêt clair, métal au fond).
     Droite = film PPF : le gravillon rebondit, le film absorbe, la petite marque s'efface (auto-cicatrisant).
     Zones de peinture = work/site/build_demo_car.py (coordonnées 0..1 de demo-car.webp). */
  (function ppfDemo() {
    const panel = $('#demoPanel'), cv = $('#demoCanvas');
    if (!panel || !cv) return;
    const ctx = cv.getContext('2d');
    const dmg = document.createElement('canvas'), dctx = dmg.getContext('2d');
    const base = document.createElement('canvas'), bctx = base.getContext('2d');
    const photoL = document.createElement('canvas'), pctx = photoL.getContext('2d'); // photo + film + séparation, dessinés une seule fois
    const small = window.matchMedia('(max-width: 820px)').matches;
    const outL = $('#chipsL'), outR = $('#chipsR'), outB = $('#blockR'), ghost = $('#demoTap');
    const ZONES = [
      [[0.2, 0.3647], [0.24, 0.2971], [0.33, 0.2576], [0.5, 0.243], [0.67, 0.2576], [0.76, 0.2971], [0.8, 0.3535], [0.72, 0.4], [0.64, 0.455], [0.5, 0.475], [0.36, 0.455], [0.28, 0.4]],
      [[0.155, 0.4662], [0.2, 0.4493], [0.235, 0.5], [0.24, 0.6127], [0.22, 0.7255], [0.175, 0.748], [0.15, 0.6127]],
      [[0.75, 0.5], [0.785, 0.4493], [0.835, 0.4662], [0.845, 0.6127], [0.82, 0.748], [0.775, 0.7255], [0.755, 0.6127]]
    ];
    const FX = 0.49, FY = 0.5, CAR_W = 0.74; // centre gardé (milieu de la voiture) ; la voiture occupe ~74 % de la largeur de la photo
    const photo = new Image(); photo.decoding = 'async'; photo.src = 'assets/img/demo-car.webp';
    let W = 0, H = 0, dpr = 1, Z = [], rocks = [], fx = [], marks = [], loupe = null;
    let chips = 0, blocked = 0, running = false, visible = false, user = false, ghostTimer = 0, ghostN = 0, autoTimer = 0;

    /* ----- géométrie ----- */
    function fitPhoto() {
      const iw = photo.naturalWidth || 1512, ih = photo.naturalHeight || 1109;
      const s = Math.max(W / iw, H / ih, W / (iw * CAR_W)), dw = iw * s, dh = ih * s; // zoom : la voiture remplit le cadre
      const ox = clamp(W / 2 - FX * dw, W - dw, 0), oy = clamp(H / 2 - FY * dh, H - dh, 0);
      Z = ZONES.map((z) => z.map(([x, y]) => [ox + x * dw, oy + y * dh]));
      return { ox, oy, dw, dh };
    }
    const inPoly = (p, x, y) => {
      let c = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const onPaint = (x, y) => Z.some((p) => inPoly(p, x, y));
    function snap(x, y) { // un doigt à côté de la carrosserie → point de peinture le plus proche, du même côté
      if (onPaint(x, y)) return [x, y];
      let best = [x, y], bd = Infinity;
      Z.forEach((p) => {
        const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length;
        for (let i = 0; i < p.length; i++) {
          const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay;
          const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          const qx = ax + dx * t + (cx - ax - dx * t) * 0.1, qy = ay + dy * t + (cy - ay - dy * t) * 0.1;
          const d = (qx - x) * (qx - x) + (qy - y) * (qy - y);
          if (d < bd) { bd = d; best = [qx, qy]; }
        }
      });
      if ((x < W / 2) !== (best[0] < W / 2)) best[0] = x < W / 2 ? W / 2 - 8 : W / 2 + 8;
      return best;
    }
    function paintPoint(left) {
      for (let k = 0; k < 60; k++) {
        const r = Math.random(), p = r < 0.7 ? Z[0] : Z[left ? 1 : 2];
        const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
        let x = Math.min(...xs) + Math.random() * (Math.max(...xs) - Math.min(...xs));
        let y = Math.min(...ys) + Math.random() * (Math.max(...ys) - Math.min(...ys));
        if (!inPoly(p, x, y)) continue;
        const cx = xs.reduce((a, v) => a + v, 0) / xs.length, cy = ys.reduce((a, v) => a + v, 0) / ys.length;
        x = cx + (x - cx) * 0.8; y = cy + (y - cy) * 0.8; // loin des bords de la tôle
        if ((x < W / 2 - 10) === left && (left || x > W / 2 + 10)) return [x, y];
      }
      return [left ? W * 0.36 : W * 0.64, H * 0.4];
    }

    /* ----- fond : photo + film + éclats + séparation ----- */
    function renderPhoto() {
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.fillStyle = '#050807'; pctx.fillRect(0, 0, W, H);
      if (photo.complete && photo.naturalWidth) {
        const f = fitPhoto();
        pctx.drawImage(photo, f.ox, f.oy, f.dw, f.dh);
      }
      // côté droit : le film PPF (invisible à l'œil, juste un brillant un peu plus profond)
      const g = pctx.createLinearGradient(W / 2, 0, W, H);
      g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.04)');
      pctx.fillStyle = g; pctx.fillRect(W / 2, 0, W / 2, H);
      // bord du film + séparation dorée
      pctx.fillStyle = 'rgba(255,255,255,.35)'; pctx.fillRect(W / 2 + 3, 0, 1, H);
      pctx.save(); pctx.shadowColor = 'rgba(226,168,69,.9)'; pctx.shadowBlur = 12;
      pctx.fillStyle = '#E2A845'; pctx.fillRect(W / 2 - 1, 0, 2, H); pctx.restore();
    }
    function compose() { // 2 copies 1:1, rien à recalculer
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.drawImage(photoL, 0, 0);
      bctx.drawImage(dmg, 0, 0);
    }

    function resize() {
      const r = panel.getBoundingClientRect();
      if (!r.width) return;
      dpr = Math.min(small ? 1.5 : 2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      [cv, dmg, base, photoL].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderPhoto(); compose();
      chips = 0; blocked = 0; outL.textContent = '0'; if (outB) outB.textContent = '0';
      draw();
    }

    /* ----- un éclat réaliste : vernis cassé, apprêt clair, métal au fond ----- */
    function chip(x, y, big) {
      const s = (small ? 1.7 : 2) * (0.75 + Math.random() * Math.random() * 2.1) * (big ? 1.35 : 1);
      const rot = Math.random() * 6.283;
      const poly = (r, n, j) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + rot, rr = r * (1 - j / 2 + Math.random() * j); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.86]; });
      const path = (p) => { dctx.beginPath(); p.forEach((q, i) => dctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); dctx.closePath(); };
      // vernis fissuré autour : accroche la lumière
      const halo = dctx.createRadialGradient(x, y, s * 0.5, x, y, s * 2.3);
      halo.addColorStop(0, 'rgba(255,255,255,.09)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
      dctx.fillStyle = halo; path(poly(s * 2.3, 10, 0.6)); dctx.fill();
      // cratère (apprêt) avec ombre interne
      const outer = poly(s, 9 + (Math.random() * 4 | 0), 0.75);
      path(outer); dctx.fillStyle = '#c9c4b9'; dctx.fill();
      dctx.save(); path(outer); dctx.clip();
      const sh = dctx.createLinearGradient(x, y - s, x, y + s);
      sh.addColorStop(0, 'rgba(28,26,22,.75)'); sh.addColorStop(0.5, 'rgba(28,26,22,0)'); sh.addColorStop(1, 'rgba(255,255,255,.3)');
      dctx.fillStyle = sh; dctx.fillRect(x - s * 2, y - s * 2, s * 4, s * 4);
      dctx.restore();
      if (s > 2.3) { path(poly(s * 0.52, 7, 0.6)); dctx.fillStyle = '#ece8df'; dctx.fill(); }
      if (s > 3.1) { path(poly(s * 0.24, 6, 0.6)); dctx.fillStyle = '#7d8185'; dctx.fill(); }
      path(outer); dctx.strokeStyle = 'rgba(255,255,255,.6)'; dctx.lineWidth = 0.6; dctx.stroke();
      // micro-éclats autour
      for (let i = 0, n = 1 + (Math.random() * 4 | 0); i < n; i++) {
        const a = Math.random() * 6.283, d = s * (1.5 + Math.random() * 2.4);
        dctx.fillStyle = 'rgba(226,222,212,.9)'; dctx.beginPath(); dctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.35 + Math.random() * 0.6, 0, 6.283); dctx.fill();
      }
    }

    /* ----- lancer ----- */
    function launch(tx, ty, mode) { // mode : 'tap' (doigt), 'ghost' (main de démo), 'auto' (rafale)
      [tx, ty] = snap(tx, ty);
      const x0 = tx + (Math.random() - 0.5) * W * 0.5, y0 = H + 40 + Math.random() * 60;
      rocks.push({
        x0, y0, tx, ty, t: 0, mode, rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 0.03,
        d: mode === 'tap' ? 95 + Math.random() * 30 : (mode === 'ghost' ? 220 : 300 + Math.random() * 120), // au doigt : impact en ~0,1 s
        r: (small ? 2.2 : 2.6) + Math.random() * 1.6,
        shape: Array.from({ length: 9 }, () => 0.72 + Math.random() * 0.5)
      });
      start();
    }
    function impact(r) {
      const show = r.mode !== 'auto';
      if (r.tx < W / 2) {
        chip(r.tx, r.ty, r.mode === 'tap'); compose();
        chips++; outL.textContent = chips;
        for (let i = 0; i < 8; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 1 + Math.random() * 2.6;
          fx.push({ k: 'flake', x: r.tx, y: r.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 0.6 + Math.random() * 1.2, c: Math.random() < 0.6 ? '226,222,212' : '18,20,21', life: 1 });
        }
        fx.push({ k: 'spark', x: r.tx, y: r.ty, life: 1 });
        if (show) fx.push({ k: 'txt', x: r.tx, y: r.ty + 16, t: 'Éclat sur le vernis', c: '255,190,172', life: 1 });
        if (r.mode === 'tap' && !small && panel.animate) panel.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,1px)' }, { transform: 'translate(2px,-1px)' }, { transform: 'none' }], { duration: 150 });
      } else {
        blocked++; outR.textContent = '0'; if (outB) outB.textContent = blocked;
        fx.push({ k: 'ripple', x: r.tx, y: r.ty, life: 1 });
        marks.push({ x: r.tx, y: r.ty, life: 1 });
        if (show) fx.push({ k: 'txt', x: r.tx, y: r.ty + 16, t: 'Arrêté par le film', c: '246,213,142', life: 1 });
      }
      // le gravillon ricoche vers nous
      fx.push({ k: 'rico', x: r.tx, y: r.ty, vx: (Math.random() - 0.5) * 3, vy: 1.2 + Math.random() * 1.5, rot: r.rot, shape: r.shape, r: r.r, life: 1, ppf: r.tx >= W / 2 });
      if (show) loupe = { x: r.tx, y: r.ty, life: 1, left: r.tx < W / 2 };
    }

    /* ----- animation ----- */
    let lastT = 0;
    function tick(now) {
      const dt = Math.min(48, now - (lastT || now)); lastT = now;
      rocks.forEach((r) => { r.t += dt; r.rot += r.vr * dt; if (r.t >= r.d && !r.hit) { r.hit = true; impact(r); } });
      rocks = rocks.filter((r) => !r.hit);
      fx.forEach((f) => {
        f.life -= dt / ({ ripple: 520, spark: 140, txt: 1300, rico: 420, flake: 650 }[f.k] || 600);
        if (f.vx !== undefined) { f.x += f.vx * dt / 16; f.y += f.vy * dt / 16; f.vy += 0.12 * dt / 16; }
      });
      fx = fx.filter((f) => f.life > 0);
      marks.forEach((m) => { m.life -= dt / 1800; });
      marks = marks.filter((m) => m.life > 0);
      if (loupe) { loupe.life -= dt / 1700; if (loupe.life <= 0) loupe = null; }
      draw();
      if (rocks.length || fx.length || marks.length || loupe) requestAnimationFrame(tick);
      else { running = false; lastT = 0; }
    }
    function start() { if (!running) { running = true; lastT = 0; requestAnimationFrame(tick); } }

    function rockPath(x, y, r, rot, shape) {
      ctx.beginPath();
      shape.forEach((k, i) => { const a = rot + i / shape.length * 6.283; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); });
      ctx.closePath();
    }
    function drawRock(x, y, r, rot, shape, alpha) {
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.2);
      g.addColorStop(0, '#d2cabb'); g.addColorStop(0.55, '#8f877a'); g.addColorStop(1, '#4b463e');
      rockPath(x, y, r, rot, shape); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(20,18,15,.55)'; ctx.lineWidth = Math.max(0.5, r * 0.08); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function draw() {
      if (!W) return;
      ctx.drawImage(base, 0, 0, W, H);
      // le film se marque à peine puis se referme (auto-cicatrisant)
      marks.forEach((m) => {
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 6);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.38 * m.life).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, 6, 0, 6.283); ctx.fill();
      });
      fx.forEach((f) => {
        if (f.k === 'ripple') {
          const p = 1 - f.life;
          ctx.strokeStyle = 'rgba(246,213,142,' + (f.life * 0.75).toFixed(3) + ')'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(f.x, f.y, 4 + p * 30, (4 + p * 30) * 0.8, 0, 0, 6.283); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + (f.life * 0.4).toFixed(3) + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(f.x, f.y, 2 + p * 16, (2 + p * 16) * 0.8, 0, 0, 6.283); ctx.stroke();
        } else if (f.k === 'spark') {
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 10);
          g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * f.life).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 10, 0, 6.283); ctx.fill();
        } else if (f.k === 'flake') {
          ctx.fillStyle = 'rgba(' + f.c + ',' + f.life.toFixed(3) + ')';
          ctx.fillRect(f.x, f.y, f.s * (1.6 - f.life * 0.6), f.s * (1.6 - f.life * 0.6));
        } else if (f.k === 'rico') {
          const p = 1 - f.life;
          drawRock(f.x, f.y, f.r * (1 + p * (f.ppf ? 2.4 : 1.6)), f.rot + p * 3, f.shape, f.life);
        } else if (f.k === 'txt') {
          const p = 1 - f.life;
          ctx.globalAlpha = Math.min(1, f.life * 2.2);
          ctx.font = '800 12px "Cabinet Grotesk", system-ui, sans-serif'; ctx.textAlign = 'center';
          const tw = ctx.measureText(f.t).width + 16, x = clamp(f.x, tw / 2 + 6, W - tw / 2 - 6), y = Math.min(H - 14, f.y + p * 6);
          ctx.fillStyle = 'rgba(4,17,13,.82)'; ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x - tw / 2, y - 11, tw, 22, 8); else ctx.rect(x - tw / 2, y - 11, tw, 22);
          ctx.fill();
          ctx.fillStyle = 'rgb(' + f.c + ')'; ctx.fillText(f.t, x, y + 4);
          ctx.globalAlpha = 1;
        }
      });
      rocks.forEach((r) => {
        const p = Math.min(1, r.t / r.d), q = (1 - p) * (1 - p);
        const at = (pp) => { const qq = (1 - pp) * (1 - pp); return [r.tx + (r.x0 - r.tx) * qq, r.ty + (r.y0 - r.ty) * qq, r.r * (1 + 6 * qq)]; };
        // flou de mouvement : deux images fantômes
        [[0.09, 0.14], [0.045, 0.3]].forEach(([d, a]) => { if (p > d) { const [gx, gy, gr] = at(p - d); drawRock(gx, gy, gr, r.rot, r.shape, a); } });
        drawRock(r.tx + (r.x0 - r.tx) * q, r.ty + (r.y0 - r.ty) * q, r.r * (1 + 6 * q), r.rot, r.shape, 1);
      });
      if (loupe) drawLoupe();
    }
    function drawLoupe() {
      const R = small ? 46 : 58, Zm = 4, l = loupe;
      let cx = l.left ? l.x - R - 22 : l.x + R + 22;
      if (cx < R + 8) cx = l.x + R + 22; if (cx > W - R - 8) cx = l.x - R - 22;
      cx = clamp(cx, R + 8, W - R - 8);
      let cy = l.y - R - 18; if (cy < R + 46) cy = l.y + R + 26; cy = clamp(cy, R + 8, H - R - 8);
      ctx.save();
      ctx.globalAlpha = Math.min(1, l.life * 3.5);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(cx + (l.x - cx) * R / Math.hypot(l.x - cx, l.y - cy), cy + (l.y - cy) * R / Math.hypot(l.x - cx, l.y - cy)); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.save(); ctx.clip();
      const sw = 2 * R / Zm;
      ctx.drawImage(base, (l.x - sw / 2) * dpr, (l.y - sw / 2) * dpr, sw * dpr, sw * dpr, cx - R, cy - R, 2 * R, 2 * R);
      const m = marks.find((mm) => Math.abs(mm.x - l.x) < 1 && Math.abs(mm.y - l.y) < 1);
      if (m) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 6 * Zm);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.38 * m.life).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      }
      ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = l.left ? '#ffb3a1' : '#E2A845'; ctx.beginPath(); ctx.arc(cx, cy, R + 2.5, 0, 6.283); ctx.stroke();
      ctx.font = '800 10.5px "Cabinet Grotesk", system-ui, sans-serif'; ctx.textAlign = 'center';
      const lab = l.left ? 'ZOOM ×4 · VERNIS ABÎMÉ' : (m && m.life > 0.35 ? 'ZOOM ×4 · LE FILM ENCAISSE' : 'ZOOM ×4 · INTACT');
      const tw = ctx.measureText(lab).width + 14, ly = cy + R + 16 > H - 6 ? cy - R - 12 : cy + R + 16;
      const lx = clamp(cx, tw / 2 + 6, W - tw / 2 - 6); // l'étiquette reste dans le cadre
      ctx.fillStyle = 'rgba(4,17,13,.86)'; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - 10, tw, 19, 7); else ctx.rect(lx - tw / 2, ly - 10, tw, 19);
      ctx.fill(); ctx.fillStyle = l.left ? '#ffc4b6' : '#F6D58E'; ctx.fillText(lab, lx, ly + 3.5);
      ctx.restore();
    }

    /* ----- main de démonstration : montre que c'est un jeu ----- */
    function ghostStep() {
      if (user || !visible || document.hidden || !ghost) return;
      if (ghostN >= 6) { // après 6 essais : la main attend au milieu du capot
        clearInterval(ghostTimer); ghostTimer = 0;
        const [x, y] = paintPoint(true);
        ghost.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
        ghost.classList.add('is-wait');
        return;
      }
      const [x, y] = paintPoint(ghostN % 2 === 0);
      ghostN++;
      ghost.classList.remove('is-wait');
      ghost.classList.add('is-on');
      ghost.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
      setTimeout(() => {
        if (user) return;
        ghost.classList.add('is-press');
        launch(x, y, 'ghost');
        setTimeout(() => ghost.classList.remove('is-press'), 260);
      }, 620);
    }
    function startGhost() {
      if (reduce || user || !ghost || ghostTimer) return;
      ghostStep(); ghostTimer = setInterval(ghostStep, 2300);
    }
    function stopGhost() { user = true; clearInterval(ghostTimer); ghostTimer = 0; if (ghost) ghost.classList.add('is-off'); }

    function auto(n) {
      clearInterval(autoTimer);
      let left = n;
      autoTimer = setInterval(() => {
        if (!visible || document.hidden) return;
        if (left-- <= 0) { clearInterval(autoTimer); return; }
        const [x, y] = paintPoint(Math.random() < 0.5);
        launch(x, y, 'auto');
      }, 190);
    }

    panel.addEventListener('pointerdown', (e) => {
      const r = panel.getBoundingClientRect();
      panel.classList.add('is-touched');
      stopGhost();
      launch(e.clientX - r.left, e.clientY - r.top, 'tap');
    }, { passive: true });
    $('#demoReset').addEventListener('click', () => {
      dctx.clearRect(0, 0, W, H); compose(); chips = 0; blocked = 0; outL.textContent = '0'; outR.textContent = '0'; if (outB) outB.textContent = '0'; draw(); auto(18);
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => { const r = panel.getBoundingClientRect(); if (Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 2) { dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, dmg.width, dmg.height); resize(); } }).observe(panel);
    resize();
    photo.addEventListener('load', () => { renderPhoto(); compose(); draw(); });
    let played = false;
    onView(panel, (vis) => {
      visible = vis;
      if (vis && !played) {
        played = true;
        if (reduce) {
          for (let i = 0; i < 14; i++) { const [x, y] = paintPoint(true); chip(x, y); }
          chips = 14; outL.textContent = '14'; compose(); draw();
        } else startGhost();
      }
    }, { threshold: 0.35 });
  })();

  /* ---------- 13. Simulateur de teinte ---------- */
  const TINTS = [
    { v: 'Sans', name: 'Vitre d\'origine', desc: 'Aucun film : on voit tout l\'intérieur et le soleil tape en plein.', a: 0, m: [6, 8, 100], form: 'À conseiller' },
    { v: '70 %', name: 'Très clair', desc: 'Presque invisible : moins de chaleur et d\'UV, sans changer le look.', a: 0.26, m: [20, 34, 94], form: 'Très clair (70 %)' },
    { v: '50 %', name: 'Clair', desc: 'Un léger fumé, discret et élégant.', a: 0.44, m: [40, 48, 82], form: 'Clair (50 %)' },
    { v: '35 %', name: 'Moyen', desc: 'Le bon équilibre entre intimité et visibilité.', a: 0.6, m: [62, 60, 68], form: 'Moyen (35 %)' },
    { v: '20 %', name: 'Foncé', desc: 'De l\'extérieur, on devine à peine l\'intérieur.', a: 0.76, m: [82, 72, 48], form: 'Foncé (20 %)' },
    { v: '5 %', name: 'Très foncé', desc: 'Intimité maximale : de l\'extérieur, on ne voit plus rien.', a: 0.9, m: [97, 84, 24], form: 'Très foncé (5 %)' }
  ];
  const range = $('#tintRange'), seg = $('#tintSeg');
  let tintIdx = 3;
  function setTint(i) {
    tintIdx = clamp(i, 0, 5);
    const t = TINTS[tintIdx];
    $('#tintFilm').style.opacity = t.a;
    $('#tintSheen').style.opacity = (0.25 + t.a * 0.6).toFixed(2);
    $('#tintVal').textContent = t.v;
    $('#tintName').textContent = t.name;
    $('#tintDesc').textContent = t.desc;
    ['mPriv', 'mHeat', 'mNight'].forEach((id, k) => { $('#' + id).style.width = t.m[k] + '%'; });
    if (range) { range.value = tintIdx; range.setAttribute('aria-valuetext', t.v + ', ' + t.name.toLowerCase()); }
    $$('button', seg).forEach((b) => { const on = +b.dataset.i === tintIdx; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  }
  if (seg) {
    $$('button', seg).forEach((b) => b.addEventListener('click', () => setTint(+b.dataset.i)));
    seg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setTint(tintIdx + 1); $('[aria-checked="true"]', seg).focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setTint(tintIdx - 1); $('[aria-checked="true"]', seg).focus(); }
    });
    if (range) range.addEventListener('input', () => setTint(+range.value));
    setTint(3);
    $('#tintCta').addEventListener('click', () => { preselect('fume', { fume_teinte: TINTS[tintIdx].form }); goToForm(); });
  }

  /* ---------- 14. Galerie + visionneuse ---------- */
  const lb = $('#lightbox');
  const gItems = $$('.g-item');
  if (lb && gItems.length) {
    const lbImg = $('img', lb), lbVid = $('video', lb), lbCap = $('figcaption', lb);
    let gi = 0;
    const show = (i) => {
      gi = (i + gItems.length) % gItems.length;
      const it = gItems[gi], vid = it.dataset.video;
      lbImg.hidden = !!vid; lbVid.hidden = !vid;
      if (vid) {
        lbVid.src = vid; lbVid.poster = it.dataset.full;
        lbVid.setAttribute('aria-label', $('video', it).getAttribute('aria-label') || '');
        lbVid.play().catch(() => {});
      } else {
        lbVid.pause();
        lbImg.src = it.dataset.full; lbImg.alt = $('img', it).alt;
      }
      lbCap.textContent = it.dataset.cap || '';
    };
    lb.addEventListener('close', () => lbVid.pause());
    gItems.forEach((it, i) => it.addEventListener('click', () => {
      if (typeof lb.showModal !== 'function') { window.open(it.dataset.full, '_blank'); return; }
      show(i); lb.showModal();
    }));
    $('.lb-close', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => show(gi - 1));
    $('.lb-next', lb).addEventListener('click', () => show(gi + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(gi - 1); if (e.key === 'ArrowRight') show(gi + 1); });
    let tx = null;
    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) show(gi + (dx < 0 ? 1 : -1));
      tx = null;
    });
  }

  // vidéo du carrousel : lecture seulement quand elle est visible
  $$('.g-vid video').forEach((v) => {
    if (reduce) return;
    onView(v, (on) => { if (on) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
  });

  /* ---------- 14 b. Carrousel des réalisations (défilement au doigt, flèches, défilement automatique doux) ---------- */
  (function carousel() {
    const track = $('.car-track');
    if (!track) return;
    const bar = $('.car-bar span'), prev = $('.car-nav[data-dir="-1"]'), next = $('.car-nav[data-dir="1"]');
    let auto = 0, touched = false, inView = false;
    const step = () => { const it = $('.g-item', track); return it ? it.getBoundingClientRect().width + 16 : track.clientWidth * 0.8; };
    const max = () => track.scrollWidth - track.clientWidth;
    const upd = () => {
      const m = max(), w = Math.min(100, (track.clientWidth / track.scrollWidth) * 100);
      bar.style.width = w + '%';
      bar.style.left = (m > 0 ? (track.scrollLeft / m) * (100 - w) : 0) + '%';
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > m - 4;
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' });
    const stop = () => { touched = true; clearInterval(auto); };
    [prev, next].forEach((b) => b.addEventListener('click', () => { stop(); go(+b.dataset.dir); }));
    ['pointerdown', 'wheel', 'keydown'].forEach((ev) => track.addEventListener(ev, stop, { passive: true }));
    track.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    window.addEventListener('resize', upd);
    upd();
    if (!reduce) {
      onView(track, (v) => {
        inView = v;
        clearInterval(auto);
        if (v && !touched) auto = setInterval(() => {
          if (!inView || document.hidden || track.matches(':hover')) return;
          if (track.scrollLeft >= max() - 4) track.scrollTo({ left: 0, behavior: 'smooth' }); else go(1);
        }, 3800);
      }, { threshold: 0.4 });
    }
  })();

  /* ---------- 15. Vidéos ---------- */
  const tv = $('#testiVideo');
  if (tv) {
    const wrap = tv.closest('.testi');
    $('.testi-play', wrap).addEventListener('click', () => {
      tv.controls = true; wrap.classList.add('is-playing');
      const p = tv.play();
      if (p && p.catch) p.catch(() => wrap.classList.remove('is-playing'));
      track('video_temoignage');
    });
  }
  const heroVideo = $('.hero-video');
  if (heroVideo) {
    if (reduce) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
    else onView(heroVideo, (vis) => { if (vis) { const p = heroVideo.play(); if (p && p.catch) p.catch(() => {}); } else heroVideo.pause(); });
  }

  /* ---------- 16. Carte (chargée seulement à l'approche) ---------- */
  const mapFrame = $('[data-map]');
  let mapDone = false;
  onView(mapFrame, (vis) => {
    if (vis && !mapDone) { mapDone = true; mapFrame.src = 'https://maps.google.com/maps?q=' + mapsQ + '&z=15&output=embed'; }
  }, { rootMargin: '600px 0px' });

  /* ---------- 17. Boutons flottants (WhatsApp / barre mobile) ---------- */
  const heroEl = $('#accueil'), devisEl = $('#devis');
  if ('IntersectionObserver' in window && heroEl && devisEl) {
    let heroIn = true, devisIn = false;
    const upd = () => body.classList.toggle('show-float', !heroIn && !devisIn);
    onView(heroEl, (v) => { heroIn = v; upd(); }, { threshold: 0.12 });
    onView(devisEl, (v) => { devisIn = v; upd(); }, { threshold: 0.1 });
  } else body.classList.add('show-float');

  /* ==========================================================================
     18. DEVIS EN 3 ÉTAPES + RÉCAPITULATIF EN DIRECT
     ========================================================================== */
  const form = $('#quote');
  const SVC = { ppf: 'PPF', ceramique: 'Céramique', covering: 'Covering', fume: 'Vitres teintées', polissage: 'Polissage', interieur: 'Intérieur', autre: 'Autre' };
  // Zones PPF → code de prix (onglet « Prix »). Celles de PPF_DUREE existent en 2 garanties (code + ':5' ou ':10').
  const PPF_SIMPLE = { 'Phares': 'ppf:phares', 'Pare-brise': 'ppf:pare-brise' };
  const PPF_DUREE = { '2 pare-chocs': 'ppf:pare-chocs', 'Masque avant': 'ppf:face-avant', 'Voiture complète': 'ppf:complete' };
  const ppfZones = (fd) => fd.getAll('ppf_zone').map(String);
  const ppfZoneText = (fd) => ppfZones(fd).map((z) => z + (PPF_DUREE[z] ? ' · ' + (fd.get('ppf_duree') || '5 ans') : '')).join(' + ');
  const steps = $$('.q-step', form);
  const labels = $$('.q-labels li', form);
  const bar = $('#qBar');
  const prevBtn = $('.q-prev', form), nextBtn = $('.q-next', form), submitBtn = $('.q-submit', form);
  const submitHTML = submitBtn.innerHTML;
  const sumStatus = $('#sumStatus');
  let cur = 1, started = false, sent = false;

  function clearErrors() {
    $$('.q-error', form).forEach((e) => { e.classList.remove('is-on'); e.textContent = ''; });
    $$('.is-bad', form).forEach((e) => e.classList.remove('is-bad'));
  }
  function err(msg, field) {
    const box = $('.q-error', steps[cur - 1]);
    box.textContent = msg; box.classList.remove('is-on'); void box.offsetWidth; box.classList.add('is-on');
    if (field) { field.classList.add('is-bad'); field.focus(); }
    return false;
  }
  const N = steps.length;
  const kindOf = (n) => (steps[n - 1] && steps[n - 1].dataset.kind) || '';
  function showStep(n, scroll) {
    cur = n;
    steps.forEach((s) => s.classList.toggle('is-on', +s.dataset.step === n));
    labels.forEach((l, i) => l.classList.toggle('is-on', i < n));
    bar.style.width = (n / N) * 100 + '%';
    prevBtn.hidden = n === 1; nextBtn.hidden = n === N; submitBtn.hidden = n !== N;
    clearErrors();
    if (kindOf(n) === 'rdv') loadAgenda();
    if (scroll) {
      const top = form.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.45) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function normPhone(v) {
    let p = String(v || '').replace(/[\s.\-()/]/g, '');
    if (p.startsWith('+213')) p = '0' + p.slice(4);
    else if (p.startsWith('00213')) p = '0' + p.slice(5);
    else if (/^213\d{9}$/.test(p)) p = '0' + p.slice(3);
    else if (/^[567]\d{8}$/.test(p)) p = '0' + p;
    if (/^0[567]\d{8}$/.test(p) || /^0[2-4]\d{7}$/.test(p)) return p;
    if (/^(\+|00)\d{8,15}$/.test(p)) return p;
    return null;
  }

  /* ---------- Catégorie du véhicule devinée depuis le modèle tapé ----------
     Ordre = priorité (le plus précis d'abord). Mêmes règles que le CRM pour T-Roc / Kamiq / Ateca (= Berline). */
  const CAT_RULES = [
    ['Berline', /\b(t-?roc|kamiq|ateca)\b/],
    ['SUV 4x2', /\b(c3 aircross|c4 aircross|c5 aircross|sandero stepway)\b/],
    ['Commercial', /\b(kangoo|doblo|berlingo|partner|caddy|combo|rifter|dokker|citan|fiorino|qubo|nemo|bipper|jumpy|expert|trafic|master|boxer|jumper|ducato|vito|sprinter|transporter|crafter|proace|h-?1|staria|multivan|classe v|v-?class|tourneo|transit)\b/],
    ['Pick-up', /\b(hilux|l200|triton|navara|ranger|amarok|d-?max|bt-?50|wingle|poer|cannon|gladiator|x-?class|classe x|frontier)\b/],
    ['SUV / 4x4', /\b(gle|gls|glc|glk|ml|gl|g-?class|classe g|g ?63|g ?500|x[3-7]|ix|q[5-8]|sq[5-8]|rs ?q[38]|e-?tron|cayenne|macan|urus|bentayga|cullinan|dbx|levante|stelvio|range ?rover|velar|evoque|discovery|defender|land ?cruiser|prado|rav ?4|highlander|tiguan|tayron|touareg|teramont|kodiaq|tucson|santa ?fe|palisade|sportage|sorento|telluride|3008|5008|qashqai|x-?trail|patrol|pajero|outlander|cx-?5|cx-?60|cx-?90|wrangler|cherokee|compass|grand ?vitara|haval|h6|jolion|tiggo ?[789]|xc ?[469]0|model ?[xy]|koleos|austral|rafale|arkana|kuga|explorer|edge|tahoe|captiva)\b/],
    ['SUV 4x2', /\b(captur|duster|stepway|2008|t-?cross|taigo|juke|kona|venue|creta|bayon|stonic|seltos|niro|xceed|arona|puma|ecosport|mokka|crossland|grandland|tiggo|coolray|binyue|emgrand x|jetour|omoda|vitara|s-?cross|kicks|yaris cross|c-?hr|hr-?v|cx-?30|cx-?3|q[23]|x[12]|gla|glb|ux|countryman)\b/],
    ['Compact', /\b(golf|a3|s3|rs ?3|leon|cupra|formentor|born|focus|megane|i30|ceed|308|astra|classe a|a-?class|a ?(180|200|220|250|35|45)|serie 1|1 ?er|scala|civic|auris|mazda ?3|id\.?3|tipo|c4|ds ?4|zoe)\b/],
    ['Berline', /\b(classe [ces]|[ces] ?(180|200|220|250|300|350|400|450|500|63)|cla|cls|serie [3-8]|a[4-8]|s[4-8]|rs ?[4-7]|passat|arteon|jetta|octavia|superb|508|407|406|301|accent|elantra|sonata|cerato|k5|optima|corolla|camry|avensis|mazda ?6|insignia|talisman|laguna|fluence|symbol|logan|latitude|model ?3|model ?s|giulia|ghibli|quattroporte|panamera|sentra|altima|virtus|elysee|linea|egea|emgrand|arrizo)\b/],
    ['Citadine', /\b(clio|208|207|206|108|107|polo|up|i10|i20|picanto|rio|sandero|yaris|aygo|fiesta|corsa|ibiza|fabia|citigo|c1|c3|ds ?3|alto|celerio|swift|baleno|spark|aveo|sail|twingo|500|panda|punto|micra|jazz|mii|jimny|kwid|s-?presso)\b/]
  ];
  // « Série 3 » → « serie 3 », ponctuation → espaces ; espaces autour pour que \b marche au début et à la fin
  const normModel = (v) => ' ' + String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.\- ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  function guessCat(modele) {
    const m = normModel(modele);
    if (m.trim().length < 2) return null;
    for (const [cat, re] of CAT_RULES) if (re.test(m)) return cat;
    return null;
  }
  const catHint = $('#catHint');
  let catAuto = false; // la catégorie cochée vient de notre suggestion : elle suit le modèle tant que le client n'y touche pas
  function syncCat(fromModel) {
    if (!catHint) return;
    const modele = form.elements.modele.value.trim();
    const want = guessCat(modele);
    const box = $('input[name="vehicule_type"]:checked', form);
    if (want && fromModel && (!box || catAuto)) {
      const t = $('input[name="vehicule_type"][value="' + want + '"]', form);
      if (t && !t.checked) { t.checked = true; catAuto = true; }
    }
    const now = $('input[name="vehicule_type"]:checked', form);
    if (!want) { catHint.hidden = true; return; }
    const bad = !!(now && now.value !== want);
    catHint.hidden = false;
    catHint.classList.toggle('is-bad', bad);
    catHint.textContent = bad
      ? 'Attention : ' + modele + ' = « ' + want + ' », pas « ' + now.value + ' ». Choisissez « ' + want + ' » pour un devis juste.'
      : modele + ' → catégorie « ' + want + ' ».';
  }

  function validate(n) {
    clearErrors();
    const k = kindOf(n);
    if (k === 'service') {
      if (!$$('input[name="services"]:checked', form).length) return err('Choisissez au moins un service.');
      const on = (v) => !!$('input[name="services"][value="' + v + '"]:checked', form);
      if (on('ppf') && !$('input[name="ppf_zone"]:checked', form)) return err('PPF : cochez les zones à protéger (ou « Conseillez-moi »).');
      if (on('ceramique') && !$('input[name="ceramique_duree"]:checked', form)) return err('Céramique : choisissez 3 ans, 5 ans ou « Conseillez-moi ».');
    }
    if (k === 'rdv' && !form.elements.rdv.value && !form.elements.rdv_later.checked) {
      return err('Choisissez un créneau, ou cochez « rappelez-moi d\'abord ».');
    }
    if (k === 'vehicule') {
      const mo = form.elements.modele;
      if (mo.value.trim().length < 2) return err('Indiquez la marque et le modèle (ex. Golf 8).', mo);
      const box = $('input[name="vehicule_type"]:checked', form);
      if (!box) return err('Choisissez la catégorie du véhicule.');
      const want = guessCat(mo.value);
      if (want && box.value !== want) { syncCat(false); return err(mo.value.trim() + ' : choisissez « ' + want + ' » (pas « ' + box.value + ' »).'); }
      const an = form.elements.annee;
      if (an.value.trim() && !/^(19|20)\d{2}$/.test(an.value.trim())) return err('Année invalide (ex. 2023), ou laissez vide.', an);
    }
    if (k === 'contact') {
      const pr = form.elements.prenom, te = form.elements.telephone;
      if (pr.value.trim().length < 2) return err('Indiquez votre prénom.', pr);
      if (!normPhone(te.value)) return err('Numéro invalide. Exemple : 0550 12 34 56', te);
    }
    return true;
  }

  function collect() {
    const fd = new FormData(form);
    const g = (k) => String(fd.get(k) || '').trim();
    const services = fd.getAll('services');
    const det = [];
    if (services.includes('ppf') && ppfZones(fd).length) det.push('PPF : ' + ppfZoneText(fd));
    if (services.includes('fume') && g('fume_teinte')) det.push('Teinte : ' + g('fume_teinte'));
    if (services.includes('ceramique') && g('ceramique_duree')) det.push('Céramique : ' + g('ceramique_duree'));
    if (services.includes('covering') && (g('covering_finition') || g('covering_couleur'))) det.push('Covering : ' + [g('covering_finition'), g('covering_couleur')].filter(Boolean).join(', '));
    if (services.includes('autre') && g('autre_detail')) det.push('Autre : ' + g('autre_detail'));
    return {
      prenom: g('prenom'),
      telephone: normPhone(g('telephone')) || g('telephone'),
      canal: g('canal'),
      quand: g('rdv_label') || (fd.get('rdv_later') ? 'À convenir (rappeler d\'abord)' : ''),
      rdv: g('rdv'),
      services: services.map((s) => SVC[s] || s).join(', '),
      details: det.join(' · '),
      vehicule_type: g('vehicule_type'),
      modele: g('modele'),
      annee: g('annee'),
      message: g('message').slice(0, 1000),
      source: sourceLabel(),
      campagne: attr.utm_campaign || '',
      annonce: attr.utm_content || '',
      page: String(attr.landing || (location.pathname + location.search)).slice(0, 300)
    };
  }

  function setSum(k, v, empty) {
    const row = $('[data-sum="' + k + '"]');
    if (!row) return;
    const dd = $('dd', row);
    const val = v || empty;
    if (dd.textContent === val) return;
    dd.textContent = val;
    row.classList.toggle('is-filled', !!v);
    if (v) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
  }
  function updateSummary() {
    if (sent) return;
    const d = collect();
    setSum('services', d.services, 'À choisir');
    setSum('details', d.details, '—');
    setSum('vehicule', [d.vehicule_type, d.modele, d.annee].filter(Boolean).join(' · '), '—');
    setSum('contact', d.prenom ? [d.prenom, normPhone(form.elements.telephone.value) ? d.canal : ''].filter(Boolean).join(' · ') : '', '—');
    setSum('quand', d.quand, '—');
    const ready = d.services && d.vehicule_type && d.prenom.length > 1 && normPhone(form.elements.telephone.value);
    sumStatus.textContent = ready ? 'Prêt à envoyer' : 'Brouillon';
    sumStatus.classList.toggle('is-ready', !!ready);
  }

  form.addEventListener('change', (e) => {
    if (!started) { started = true; track('form_start'); loadAgenda(); }
    if (e.target.name === 'services') {
      const sub = $('.q-sub[data-for="' + e.target.value + '"]', form);
      if (sub) sub.hidden = !e.target.checked;
      clearErrors();
    }
    if (e.target.name === 'ppf_zone') $('[data-ppf-duree]', form).hidden = !ppfZones(new FormData(form)).some((z) => PPF_DUREE[z]);
    if (e.target.name === 'vehicule_type') { catAuto = false; clearErrors(); syncCat(false); }
    updateSummary();
  });
  form.addEventListener('input', (e) => { if (e.target.name === 'modele') syncCat(true); updateSummary(); });
  nextBtn.addEventListener('click', () => { if (validate(cur)) showStep(cur + 1, true); });
  prevBtn.addEventListener('click', () => showStep(cur - 1, true));
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON' && cur < N) {
      e.preventDefault();
      if (validate(cur)) showStep(cur + 1, true);
    }
  });

  function waMessage(d) {
    const lines = ['Bonjour Carlab, je souhaite un devis.', ''];
    lines.push('- Service : ' + d.services);
    if (d.details) lines.push('- Détails : ' + d.details);
    lines.push('- Véhicule : ' + [d.vehicule_type, d.modele, d.annee].filter(Boolean).join(' · '));
    lines.push('- Prénom : ' + d.prenom);
    if (d.quand) lines.push('- Rendez-vous : ' + d.quand);
    if (d.estimation) lines.push('- Estimation du site : ' + fmtRange(d.estimation, d.estimation_max || 0) + ' (devis ' + d.devis_num + ')');
    if (d.message) lines.push('- Message : ' + d.message);
    return lines.join('\n');
  }

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  /* ---------- Agenda : créneaux libres lus dans Google Agenda (via le script Google) ----------
     Toutes les heures sont celles d'Alger (UTC+1, pas d'heure d'été), quel que soit le pays du visiteur.
     Sans réponse du script, on propose les créneaux des horaires d'ouverture (« à confirmer »). */
  const AG = Object.assign({ open: '09:00', close: '18:00', slotMinutes: 60, closedDays: [5], daysAhead: 14, minNoticeHours: 2 }, C.agenda || {});
  const agBox = $('#agenda'), calEl = $('.cal', agBox), calTitle = $('.cal-title', agBox), agPickEl = $('.ag-pick', agBox);
  const DOW = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const DOW_L = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MON_L = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const pad2 = (n) => String(n).padStart(2, '0');
  const toMin = (hm) => { const p = String(hm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
  const algNow = () => new Date(Date.now() + 3600e3); // lu avec getUTC* = heure d'Alger
  const keyOf = (d) => d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  let agData = null, agLoad = null, agPick = null, agWeeks = [], agWeek = 0;
  let PRIX = null; // grille de l'onglet « Prix » du tableau Google : { sizes, items: [{ key, label, prices: { 'Citadine': 25000, … } }] }

  function localDays() {
    const now = algNow(), out = [];
    const soon = now.getUTCHours() * 60 + now.getUTCMinutes() + AG.minNoticeHours * 60;
    for (let i = 0; i < AG.daysAhead; i++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
      if (AG.closedDays.indexOf(d.getUTCDay()) > -1) continue;
      const all = [];
      for (let t = toMin(AG.open); t + AG.slotMinutes <= toMin(AG.close); t += AG.slotMinutes) {
        if (i === 0 && t < soon) continue;
        all.push(pad2(Math.floor(t / 60)) + ':' + pad2(t % 60));
      }
      if (all.length) out.push({ d: keyOf(d), all: all, free: all.slice() });
    }
    return out;
  }
  function dayParts(key) {
    const p = key.split('-').map(Number);
    const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return { wd: wd, num: p[2], m: p[1] - 1, long: DOW_L[wd] + ' ' + p[2] + ' ' + MON_L[p[1] - 1] };
  }
  function loadAgenda() {
    if (agLoad) return agLoad;
    agBox.classList.add('is-loading');
    const local = () => ({ days: localDays(), live: false });
    let p = Promise.resolve(local());
    if (C.sheetsWebhook) {
      const url = C.sheetsWebhook + (C.sheetsWebhook.indexOf('?') > -1 ? '&' : '?') + 'slots=1&prix=1';
      p = withTimeout(fetch(url).then((r) => r.json()), 9000)
        .then((j) => {
          if (j && j.prix && Array.isArray(j.prix.items)) PRIX = j.prix;
          return (j && j.ok && j.agenda && Array.isArray(j.agenda.days)) ? { days: j.agenda.days, live: true } : local();
        })
        .catch(local);
    }
    agLoad = p.then((data) => {
      agData = data;
      agBox.classList.remove('is-loading');
      agBox.classList.toggle('is-live', data.live);
      renderDays();
      return data;
    });
    return agLoad;
  }
  // Vue semaine façon Google Agenda : colonnes = jours (samedi → vendredi, la semaine algérienne), lignes = heures.
  const dateOf = (k) => { const p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
  const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
  const weekStart = (d) => addDays(d, -((d.getUTCDay() + 1) % 7)); // samedi
  const hLabel = (t) => t.slice(0, 2).replace(/^0/, '') + 'h' + (t.slice(3) === '00' ? '' : t.slice(3));
  const TIMES = (() => { const o = []; for (let t = toMin(AG.open); t + AG.slotMinutes <= toMin(AG.close); t += AG.slotMinutes) o.push(pad2(Math.floor(t / 60)) + ':' + pad2(t % 60)); return o; })();
  function renderDays() {
    const days = agData.days;
    // si le créneau choisi n'existe plus (pris entre-temps), on l'enlève
    if (agPick && !days.some((x) => x.d === agPick.d && x.free.indexOf(agPick.t) > -1)) clearPick();
    const today = dateOf(keyOf(algNow())), last = days.length ? dateOf(days[days.length - 1].d) : today;
    agWeeks = [];
    for (let w = weekStart(today); w <= last; w = addDays(w, 7)) agWeeks.push(w);
    const target = (agPick && agPick.d) || (days.find((x) => x.free.length) || {}).d;
    agWeek = target ? Math.max(0, agWeeks.findIndex((w) => dateOf(target) < addDays(w, 7))) : 0;
    renderWeek();
  }
  function renderWeek() {
    const map = {};
    agData.days.forEach((x) => { map[x.d] = x; });
    if (!agData.days.some((x) => x.free.length)) {
      calTitle.textContent = 'Plus de créneau libre ces prochains jours';
      calEl.innerHTML = '<p class="cal-empty">Cochez « rappelez-moi d\'abord » : on vous propose une date par téléphone.</p>';
      $$('.cal-nav', agBox).forEach((b) => { b.disabled = true; });
      return;
    }
    const ws = agWeeks[agWeek], todayK = keyOf(algNow());
    const cols = [];
    for (let i = 0; i < 7; i++) { const d = addDays(ws, i); cols.push({ k: keyOf(d), wd: d.getUTCDay(), n: d.getUTCDate(), m: d.getUTCMonth(), y: d.getUTCFullYear() }); }
    const a = cols[0], b = cols[6];
    calTitle.textContent = a.n + (a.m !== b.m ? ' ' + MON[a.m] : '') + ' – ' + b.n + ' ' + MON[b.m] + ' ' + b.y;
    $('[data-cal="-1"]', agBox).disabled = agWeek <= 0;
    $('[data-cal="1"]', agBox).disabled = agWeek >= agWeeks.length - 1;
    let html = '<div class="cal-corner" aria-hidden="true"></div>';
    cols.forEach((c) => {
      const closed = AG.closedDays.indexOf(c.wd) > -1;
      html += '<div class="cal-dh' + (c.k === todayK ? ' is-today' : '') + (closed ? ' is-closed' : '') + '" role="columnheader">' +
        '<span class="cal-dow">' + DOW[c.wd] + '</span><span class="cal-dn">' + c.n + '</span>' + '</div>';
    });
    TIMES.forEach((t) => {
      html += '<div class="cal-t" role="rowheader">' + hLabel(t) + '</div>';
      cols.forEach((c) => {
        const day = map[c.k];
        if (AG.closedDays.indexOf(c.wd) > -1) { html += '<div class="cal-c is-closed" aria-hidden="true"></div>'; return; }
        if (!day || day.all.indexOf(t) < 0) { html += '<div class="cal-c is-off" aria-hidden="true"></div>'; return; }
        if (day.free.indexOf(t) < 0) { html += '<div class="cal-c is-taken" title="Déjà réservé"><span>Pris</span></div>'; return; }
        const on = !!agPick && agPick.d === c.k && agPick.t === t;
        html += '<button type="button" class="cal-c is-free' + (on ? ' is-on' : '') + '" data-d="' + c.k + '" data-t="' + t + '" aria-pressed="' + on +
          '" aria-label="' + cap1(dayParts(c.k).long) + ', ' + hLabel(t) + (on ? ', choisi' : ', libre') + '"><span>' + hLabel(t) + '</span></button>';
      });
    });
    calEl.innerHTML = html;
  }
  function clearPick() {
    agPick = null;
    form.elements.rdv.value = ''; form.elements.rdv_label.value = '';
    agPickEl.textContent = '';
    if (agData && agWeeks.length) renderWeek();
  }
  function pickSlot(d, t) {
    agPick = { d: d, t: t };
    form.elements.rdv.value = d + 'T' + t;
    form.elements.rdv_label.value = cap1(dayParts(d).long) + ' à ' + t.replace(':', 'h');
    agPickEl.textContent = 'Votre créneau : ' + form.elements.rdv_label.value;
    if (form.elements.rdv_later.checked) { form.elements.rdv_later.checked = false; agBox.classList.remove('is-muted'); }
    if (!started) { started = true; track('form_start'); }
    renderWeek();
    clearErrors();
    updateSummary();
  }
  calEl.addEventListener('click', (e) => { const b = e.target.closest('.cal-c.is-free'); if (b) pickSlot(b.dataset.d, b.dataset.t); });
  $$('.cal-nav', agBox).forEach((b) => b.addEventListener('click', () => {
    const n = agWeek + (+b.dataset.cal);
    if (n >= 0 && n < agWeeks.length) { agWeek = n; renderWeek(); }
  }));
  form.elements.rdv_later.addEventListener('change', (e) => {
    agBox.classList.toggle('is-muted', e.target.checked);
    if (e.target.checked) clearPick();
  });

  /* ---------- Devis estimatif : prix de l'onglet « Prix » × taille du véhicule → PDF ----------
     Codes identiques au CRM Carlab (ppf:phares, ceramique:5, fume…). Bateau, « Conseillez-moi » et « Autre » = sur devis. */
  const SVC_LABEL = { ppf: 'Film de protection PPF', ceramique: 'Protection céramique', fume: 'Vitres teintées',
    covering: 'Covering (changement de couleur)', polissage: 'Polissage · correction du vernis', interieur: 'Detailing intérieur', autre: 'Autre prestation' };
  const CERA_KEY = { '3 ans': 'ceramique:3', '5 ans': 'ceramique:5' };
  const fmtDA = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DA';
  const fmtRange = (a, b) => (b > a ? fmtDA(a).replace(/ DA$/, '') + ' – ' + fmtDA(b) : fmtDA(a)); // fourchette « 270 000 – 300 000 DA »
  function quoteOf() {
    const fd = new FormData(form);
    const g = (k) => String(fd.get(k) || '').trim();
    const size = g('vehicule_type');
    // règle du CRM : T-Roc 2026 ou plus récent → PPF voiture complète 10 ans = 440 000 DA
    const trocNeuf = /\bt-?roc\b/.test(normModel(g('modele'))) && +g('annee') >= 2026;
    // prix d'une case : nombre (prix fixe) ou [min, max] (fourchette) → { min, max }
    const price = (key) => {
      if (trocNeuf && key === 'ppf:complete:10') return { min: 440000, max: 440000 };
      const it = key && PRIX && PRIX.items.find((x) => x.key === key);
      const p = it && it.prices ? it.prices[size] : null;
      if (Array.isArray(p) && p[0] > 0) return { min: p[0], max: p[1] || p[0] };
      return p > 0 ? { min: p, max: p } : null;
    };
    const line = (key, label, detail) => {
      const p = price(key);
      return { key: key, label: label, detail: detail, price: p, amount: p ? fmtRange(p.min, p.max) : null };
    };
    const lines = [];
    fd.getAll('services').forEach((s) => {
      let key = s, detail = '';
      if (s === 'ppf') {
        // une ligne par zone cochée ; aucune zone (ou « Conseillez-moi » seul) = une ligne « à définir »
        const dur = g('ppf_duree') || '5 ans';
        const zones = ppfZones(fd).filter((z) => PPF_SIMPLE[z] || PPF_DUREE[z]);
        if (!zones.length) { lines.push(line(null, SVC_LABEL.ppf, 'Zones à définir ensemble')); return; }
        const full = zones.indexOf('Voiture complète') > -1, masque = zones.indexOf('Masque avant') > -1;
        const ratio = C.ppfPareChocsAvecMasque != null ? +C.ppfPareChocsAvecMasque : 0.5;
        zones.forEach((z) => {
          // voiture complète : masque avant et pare-chocs déjà compris
          if (full && (z === 'Masque avant' || z === '2 pare-chocs')) {
            lines.push({ key: null, label: SVC_LABEL.ppf + ' · ' + z, detail: 'Compris dans la voiture complète', price: { min: 0, max: 0 }, amount: 'Inclus' });
            return;
          }
          const l = PPF_SIMPLE[z]
            ? line(PPF_SIMPLE[z], SVC_LABEL.ppf + ' · ' + z, '')
            : line(PPF_DUREE[z] + ':' + parseInt(dur, 10), SVC_LABEL.ppf + ' · ' + z, 'Film garanti ' + dur);
          // masque avant + 2 pare-chocs : le pare-chocs avant est déjà dans le masque → pare-chocs à 50 %
          if (z === '2 pare-chocs' && masque && l.price) {
            l.price = { min: Math.round(l.price.min * ratio), max: Math.round(l.price.max * ratio) };
            l.amount = fmtRange(l.price.min, l.price.max);
            l.detail += ' · ' + Math.round(ratio * 100) + ' % du prix : le pare-chocs avant est déjà dans le masque avant';
          }
          lines.push(l);
        });
        return;
      }
      if (s === 'ceramique') { const t = g('ceramique_duree'); key = CERA_KEY[t] || null; detail = key ? 'Formule ' + t : 'Formule à définir ensemble'; }
      else if (s === 'fume') { const t = g('fume_teinte'); detail = t && t !== 'À conseiller' ? 'Teinte ' + t.charAt(0).toLowerCase() + t.slice(1) : ''; }
      else if (s === 'covering') detail = [g('covering_finition'), g('covering_couleur')].filter((x) => x && x !== 'À conseiller').join(' · ');
      else if (s === 'autre') { key = null; detail = g('autre_detail'); }
      lines.push(line(key, SVC_LABEL[s] || s, detail));
    });
    const priced = lines.filter((l) => l.price);
    const min = priced.reduce((a, l) => a + l.price.min, 0), max = priced.reduce((a, l) => a + l.price.max, 0);
    return { lines: lines, keys: lines.map((l) => l.key).filter(Boolean), total: min, totalMax: max, totalText: fmtRange(min, max),
      priced: priced.length, unpriced: lines.length - priced.length };
  }
  const devisNum = () => {
    const n = algNow();
    return 'D' + String(n.getUTCFullYear()).slice(2) + pad2(n.getUTCMonth() + 1) + pad2(n.getUTCDate()) + '-' + Math.floor(1000 + Math.random() * 9000);
  };
  const scripts = {};
  const loadScript = (src) => scripts[src] || (scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => { delete scripts[src]; rej(new Error(src)); };
    document.head.appendChild(s);
  }));
  async function downloadPdf(d, qt, btn) {
    const label = $('span', btn), was = label.textContent;
    btn.disabled = true; label.textContent = 'Préparation du PDF…';
    try {
      await loadScript('assets/js/vendor/pdf-lib.min.js');
      await loadScript('assets/js/devis-pdf.js');
      const blob = await window.CarlabDevisPDF({
        num: d.devis_num, date: new Date(), validUntil: new Date(Date.now() + 15 * 864e5),
        client: { prenom: d.prenom, telephone: String(d.telephone).replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4'), canal: d.canal },
        vehicle: { type: d.vehicule_type, modele: d.modele, annee: d.annee },
        lines: qt.lines, total: qt.total, totalText: qt.totalText, unpriced: qt.unpriced,
        rdv: d.rdv ? d.quand : '',
        logoUrl: 'assets/img/logo-gold.png',
        shop: { address: C.address, phone: C.phoneDisplay, email: C.email, instagram: C.instagramHandle, site: location.host, hours: C.hours }
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'Devis-Carlab-' + d.devis_num + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      label.textContent = 'Devis téléchargé · encore une fois';
      track('devis_pdf', { content_name: d.services, value: qt.total, currency: 'DZD' });
    } catch (e) {
      label.textContent = was;
      $('#donePriceS').textContent = 'Le PDF n\'a pas pu être créé ici : demandez-le sur WhatsApp, on vous l\'envoie.';
    }
    btn.disabled = false;
  }

  // devis officiel renvoyé par le CRM (via le script Google) : { number, total, pdf, page }, sinon null
  const httpsUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');
  const crmQuote = (q) => (q && q.number && +q.total > 0 && httpsUrl(q.pdf)
    ? { number: String(q.number), total: Math.round(+q.total), pdf: httpsUrl(q.pdf), page: httpsUrl(q.page) || httpsUrl(q.pdf) } : null);
  async function send(d) {
    const jobs = [];
    let rdv = '', quote = null;
    if (C.sheetsWebhook) {
      // Réponse lue (pas de no-cors) : si Google refuse ou ne range pas la demande, on le sait
      // et le client est envoyé sur WhatsApp au lieu de croire que c'est parti.
      jobs.push(fetch(C.sheetsWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ date: new Date().toISOString() }, d))
      }).then((r) => r.json()).then((j) => {
        if (!j || j.ok !== true) throw new Error('sheets');
        rdv = j.rdv || ''; quote = crmQuote(j.quote); return true;
      }));
    }
    if (C.netlifyForms !== false && /^https?:$/.test(location.protocol)) {
      jobs.push(fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(Object.assign({ 'form-name': 'devis' }, d)).toString()
      }).then((r) => { if (!r.ok) throw new Error('netlify ' + r.status); return true; }));
    }
    if (!jobs.length) return { ok: false, rdv: '' };
    // 30 s : le script Google attend aussi le CRM (création du devis officiel)
    const res = await Promise.allSettled(jobs.map((p) => withTimeout(p, 30000)));
    return { ok: res.some((r) => r.status === 'fulfilled'), rdv: rdv, quote: quote };
  }

  const doneBox = $('.q-done', form), doneWa = $('#doneWa');
  let leadByWa = false;
  function done(d, ok, rdv, qt, quote) {
    sent = true;
    form.classList.add('is-done');
    doneBox.hidden = false;
    // Devis officiel du CRM (numéro, total, PDF avec le cachet) ; sinon estimation du site + PDF estimatif
    // (seulement si au moins une prestation a un prix dans l'onglet « Prix »)
    const hasPrice = !!(quote || (qt && qt.priced));
    $('#donePrice').hidden = !hasPrice;
    $('#donePrice').classList.toggle('is-official', !!quote);
    doneWa.classList.toggle('btn-gold', !hasPrice);
    doneWa.classList.toggle('btn-glass', hasPrice);
    $('#donePriceK').hidden = !quote;
    if (quote) {
      $('#donePriceL').textContent = 'Devis estimatif n° ' + quote.number;
      $('#donePriceV').textContent = '≈ ' + fmtDA(quote.total);
      $('#donePriceV').classList.remove('is-range');
      $('#donePriceS').textContent = 'Devis estimatif · prix à confirmer à l\'atelier.';
      const pdfBtn = $('#donePdf');
      $('span', pdfBtn).textContent = 'Télécharger mon devis (PDF)';
      pdfBtn.onclick = () => {
        window.open(quote.pdf, '_blank', 'noopener');
        track('devis_pdf', { content_name: d.services, value: quote.total, currency: 'DZD' });
      };
      const row = $('[data-sum="prix"]');
      if (row) { row.hidden = false; $('dt', row).textContent = 'Devis n° ' + quote.number; $('dd', row).textContent = '≈ ' + fmtDA(quote.total); row.classList.add('is-filled'); }
    } else if (hasPrice) {
      $('#donePriceL').textContent = 'Devis estimatif';
      $('#donePriceV').textContent = '≈ ' + qt.totalText;
      $('#donePriceV').classList.toggle('is-range', qt.totalMax > qt.total);
      $('#donePriceS').textContent = (qt.unpriced ? 'Hors prestation(s) sur devis. ' : '') + 'Prix confirmé après inspection du véhicule à l\'atelier.';
      const pdfBtn = $('#donePdf');
      pdfBtn.onclick = () => downloadPdf(d, qt, pdfBtn);
      const row = $('[data-sum="prix"]');
      if (row) { row.hidden = false; $('dd', row).textContent = qt.totalText + (qt.unpriced ? ' + sur devis' : ''); row.classList.add('is-filled'); }
    }
    const chan = d.canal === 'Appel' ? 'par téléphone.' : 'sur WhatsApp.';
    const when = d.rdv ? d.quand.charAt(0).toLowerCase() + d.quand.slice(1) : '';
    $('#doneTitle').textContent = ok ? 'Merci ' + d.prenom + ' !' : 'Dernière étape, ' + d.prenom;
    $('#doneText').textContent = !ok
      ? 'Envoyez votre demande sur WhatsApp en un clic : le message est déjà écrit.'
      : !d.rdv ? 'Votre demande est bien reçue. On vous recontacte très vite ' + chan
      : rdv === 'pris' ? 'Votre demande est bien reçue, mais le créneau de ' + when + ' vient d\'être réservé : on vous propose une autre heure très vite ' + chan
      : 'Votre demande de rendez-vous pour ' + when + ' est bien reçue. On vous la confirme très vite ' + chan;
    $('span', doneWa).textContent = quote ? 'Confirmer mon devis sur WhatsApp' : ok ? 'Envoyer aussi sur WhatsApp' : 'Envoyer sur WhatsApp';
    doneWa.href = quote
      ? waLink('Bonjour Carlab, j\'ai demandé un devis sur le site : n° ' + quote.number + ', ' + fmtDA(quote.total) + '. Le voici : ' + quote.page)
      : waLink(waMessage(d));
    doneWa.target = '_blank'; doneWa.rel = 'noopener';
    if (!ok) doneWa.addEventListener('click', () => { if (!leadByWa) { leadByWa = true; track('lead', { content_name: d.services, method: 'whatsapp' }); } });
    sumStatus.textContent = ok ? 'Envoyée' : 'À envoyer sur WhatsApp';
    sumStatus.classList.remove('is-ready');
    sumStatus.classList.toggle('is-sent', ok);
    sumStatus.classList.toggle('is-ready', !ok);
    doneBox.focus({ preventScroll: true });
    if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate(N)) return;
    const d = collect();
    if (form.elements.website.value) { done(d, true, '', null); return; } // robot
    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi…';
    try { await withTimeout(loadAgenda(), 9000); } catch (x) { /* sans grille de prix : pas d'estimation */ }
    const qt = quoteOf();
    if (qt.priced) {
      d.devis_num = devisNum();
      d.estimation = qt.total;
      if (qt.totalMax > qt.total) d.estimation_max = qt.totalMax; // fourchette
    }
    if (qt.keys.length) d.web_keys = qt.keys; // codes de prestation (mêmes que le CRM), pour un futur envoi vers le CRM
    let r = { ok: false, rdv: '' };
    // le devis officiel peut prendre quelques secondes : on le dit
    const slow = setTimeout(() => { submitBtn.textContent = qt.priced ? 'Préparation de votre devis…' : 'Envoi en cours…'; }, 2500);
    try { r = await send(d); } catch (x) { r = { ok: false, rdv: '' }; }
    clearTimeout(slow);
    if (r.ok) track('lead', { content_name: d.services, content_category: d.vehicule_type });
    submitBtn.disabled = false;
    submitBtn.innerHTML = submitHTML;
    done(d, r.ok, r.rdv, qt, r.ok ? r.quote : null);
  });

  function preselect(svc, extra) {
    const cb = $('input[name="services"][value="' + svc + '"]', form);
    if (cb && !cb.checked) {
      cb.checked = true;
      const sub = $('.q-sub[data-for="' + svc + '"]', form);
      if (sub) sub.hidden = false;
    }
    if (extra) Object.keys(extra).forEach((k) => { const r = $('input[name="' + k + '"][value="' + extra[k] + '"]', form); if (r) r.checked = true; });
    if (!form.classList.contains('is-done')) showStep(1, false);
    updateSummary();
  }
  // « Devis gratuit » : on arrive directement sur la question et les choix de l'étape en cours (pas sur le titre de la section)
  function goToForm() {
    const target = $('.q-step.is-on .q-title', form) || form;
    const headerH = $('#header').getBoundingClientRect().height || 72;
    const y = () => target.getBoundingClientRect().top + window.scrollY - headerH - 16;
    window.scrollTo({ top: y(), behavior: reduce ? 'auto' : 'smooth' });
    // les photos chargées en route peuvent décaler la page : petite correction à l'arrivée
    setTimeout(() => { if (Math.abs(target.getBoundingClientRect().top - headerH - 16) > 30) window.scrollTo({ top: y(), behavior: 'auto' }); }, reduce ? 50 : 900);
  }
  $$('a[href="#devis"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goToForm(); })); // le menu mobile se ferme déjà au clic
  if (location.hash === '#devis') window.addEventListener('load', () => setTimeout(goToForm, 300));
  $$('[data-service]').forEach((b) => b.addEventListener('click', () => { preselect(b.dataset.service); goToForm(); }));
  $$('[data-service-link]').filter((a) => !a.closest('.mega')).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); preselect(a.dataset.serviceLink); goToForm(); }));
  if (variant && variant.service) preselect(variant.service);
  // configurateur covering (covering.js) → devis pré-rempli : service, finition, couleur
  window.CarlabDevis = {
    open(svc, radios, texts) {
      preselect(svc, radios);
      if (texts) Object.keys(texts).forEach((k) => { const f = $('[name="' + k + '"]', form); if (f) { f.value = texts[k]; f.dispatchEvent(new Event('input', { bubbles: true })); } });
      updateSummary(); goToForm();
    }
  };
  updateSummary();
})();
