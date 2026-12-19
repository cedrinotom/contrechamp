/* Contrechamp — cœur : données, utilitaires, DA, affiches, capacités */
const S = {
  films: [], byId: new Map(), byKey: new Map(), extra: new Map(),
  content: null, people: null,
  tmode: 'vo', me: null, meLocal: null, state: { seen: {}, wl: {}, subs: [], quiz: {}, notes: {} },
  others: [], db: null, sample: null, user: null, room: null, uid: null,
  webOK: false, pending: new Map(), fiches: new Map(), canWrite: true
};

const GENRES = {
  dr: { n: 'Drame', f: 'Playfair Display', w: 700, it: 1, tex: 'grain', c: '#7a2e2e', d: "Le cœur battant du cinéma : des êtres face à leurs choix, leurs pertes, leurs élans." },
  co: { n: 'Comédie', f: 'Fredoka', w: 700, tex: 'dots', c: '#e0a020', d: "Du burlesque muet à la satire, l'art le plus difficile : faire rire juste." },
  th: { n: 'Thriller', f: 'Bebas Neue', w: 400, tex: 'vignette', c: '#1f3a4a', d: "La mécanique du suspense : l'information, le temps, la peur de ce qui vient." },
  sf: { n: 'Science-fiction', f: 'Orbitron', w: 800, tex: 'scan', c: '#1d4f8a', d: "Le futur comme miroir du présent : machines, mondes, mémoire et humanité." },
  ho: { n: 'Horreur', f: 'IM Fell English SC', w: 400, tex: 'vignette', c: '#7a0f14', d: "Un siècle de cauchemars, du vampire muet au cauchemar social." },
  ro: { n: 'Romance', f: 'Cormorant Garamond', w: 700, it: 1, tex: 'grain', c: '#b0355a', d: "Rencontres, attentes, ruptures : l'amour en gros plan." },
  ac: { n: 'Action', f: 'Anton', w: 400, tex: 'none', c: '#c4401a', d: "Le cinéma comme pur mouvement : cascades, chorégraphies, vitesse." },
  av: { n: 'Aventure', f: 'Alfa Slab One', w: 400, tex: 'sepia', c: '#a8641e', d: "L'appel du large : jungles, déserts, mers et quêtes impossibles." },
  an: { n: 'Animation', f: 'Baloo 2', w: 800, tex: 'dots', c: '#2f7fd0', d: "Tout est possible quand chaque image est créée : de Ghibli à Pixar." },
  gu: { n: 'Guerre', f: 'Oswald', w: 700, tex: 'grain', c: '#4e5a3a', d: "Filmer l'impensable : héroïsme, absurdité et mémoire." },
  we: { n: 'Western', f: 'Rye', w: 400, tex: 'sepia', c: '#b86a30', d: "Le mythe fondateur américain, ses légendes et leur démolition." },
  cr: { n: 'Policier', f: 'Special Elite', w: 400, tex: 'grain', c: '#3a3a3a', d: "Truands, flics et zones grises : le crime comme portrait d'une société." },
  no: { n: 'Film noir', f: 'Limelight', w: 400, tex: 'vignette', c: '#1a1a1a', d: "Persiennes, cigarettes et fatalité : l'ombre portée de l'Amérique." },
  mu: { n: 'Musical', f: 'Monoton', w: 400, tex: 'none', c: '#c0306a', d: "Quand l'émotion déborde, on chante et on danse." },
  fa: { n: 'Fantastique', f: 'Cinzel', w: 700, tex: 'grain', c: '#4a3a7a', d: "L'irruption de l'étrange, des contes aux mondes imaginaires." },
  hi: { n: 'Historique', f: 'Cinzel', w: 700, tex: 'sepia', c: '#8a6a2a', d: "Le passé reconstitué, et ce qu'il dit de nous." },
  do: { n: 'Documentaire', f: 'Courier Prime', w: 700, tex: 'grain', c: '#5a5a4a', d: "Le réel filmé, qui est aussi une mise en scène, et parfois le plus grand des spectacles." },
  ex: { n: 'Expérimental', f: 'Syne', w: 800, tex: 'scan', c: '#222222', d: "Le cinéma qui invente ses propres règles." },
  bi: { n: 'Biopic', f: 'Libre Baskerville', w: 700, tex: 'grain', c: '#6a4a3a', d: "Des vies réelles mises en récit." },
  fm: { n: 'Famille', f: 'Baloo 2', w: 800, tex: 'dots', c: '#3a9a5a', d: "À voir à tous les âges, sans jamais être niais." }
};
const KINDS = { f: 'Film', s: 'Série', d: 'Documentaire' };
const COUNTRIES = { US: 'États-Unis', FR: 'France', GB: 'Royaume-Uni', DE: 'Allemagne', IT: 'Italie', JP: 'Japon', KR: 'Corée du Sud', SU: 'URSS', RU: 'Russie', SE: 'Suède', DK: 'Danemark', ES: 'Espagne', MX: 'Mexique', HK: 'Hong Kong', TW: 'Taïwan', CN: 'Chine', IN: 'Inde', IR: 'Iran', PL: 'Pologne', HU: 'Hongrie', CS: 'Tchécoslovaquie', BE: 'Belgique', CH: 'Suisse', AT: 'Autriche', AU: 'Australie', NZ: 'Nouvelle-Zélande', CA: 'Canada', BR: 'Brésil', AR: 'Argentine', CL: 'Chili', CO: 'Colombie', SN: 'Sénégal', ML: 'Mali', MR: 'Mauritanie', BJ: 'Bénin', DZ: 'Algérie', TH: 'Thaïlande', ID: 'Indonésie', TR: 'Turquie', GR: 'Grèce', RO: 'Roumanie', NO: 'Norvège', FI: 'Finlande', IE: 'Irlande', IL: 'Israël', LV: 'Lettonie', MK: 'Macédoine du Nord', YU: 'Yougoslavie' };
const REGIONS = { 'Europe': ['FR', 'GB', 'DE', 'IT', 'SE', 'DK', 'ES', 'PL', 'HU', 'CS', 'BE', 'CH', 'AT', 'GR', 'RO', 'NO', 'FI', 'IE', 'LV', 'MK', 'YU', 'SU', 'RU'], 'Amérique du Nord': ['US', 'CA'], 'Asie': ['JP', 'KR', 'HK', 'TW', 'CN', 'IN', 'TH', 'ID'], 'Afrique & Moyen-Orient': ['SN', 'ML', 'MR', 'BJ', 'DZ', 'IR', 'TR', 'IL'], 'Amérique latine': ['MX', 'BR', 'AR', 'CL', 'CO'], 'Océanie': ['AU', 'NZ'] };
const ERAS = [['Avant 1950', 0, 1949], ['Années 50', 1950, 1959], ['Années 60', 1960, 1969], ['Années 70', 1970, 1979], ['Années 80', 1980, 1989], ['Années 90', 1990, 1999], ['Années 2000', 2000, 2009], ['Années 2010', 2010, 2019], ['Années 2020', 2020, 2099]];
const PLATFORMS = ['Netflix', 'Canal+', 'Prime Video', 'Disney+', 'Max', 'Apple TV+', 'Paramount+', 'Mubi', 'OCS', 'Arte', 'France.tv', 'TF1+', 'M6+', 'LaCinetek', 'UniversCiné', 'Filmo', 'Crunchyroll', 'ADN'];
const PCOL = { netflix: '#e50914', 'canal+': '#111', 'prime video': '#1a98ff', 'disney+': '#113ccf', max: '#002be7', 'apple tv+': '#333', 'paramount+': '#0064ff', mubi: '#001489', ocs: '#ff6a00', arte: '#f05a28', 'france.tv': '#0000ff', 'tf1+': '#0064e1', 'm6+': '#e6007e', lacinetek: '#b01e23', 'universciné': '#2a2a2a', filmo: '#c4103b', crunchyroll: '#f47521', adn: '#0f3c8a', youtube: '#ff0000', 'google play': '#1a73e8', 'apple tv': '#333', 'orange vod': '#ff7900', 'canal vod': '#111', 'rakuten tv': '#bf0000', 'pathé home': '#ffb800' };

/* ---------- utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const slug = s => norm(s).replace(/ /g, '-').slice(0, 80) || 'x';
const fid = (t, y) => slug(t) + '-' + (y || 0);
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const frDate = s => { try { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return s; } };
const ls = { get(k, d) { try { const v = localStorage.getItem('cc:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('cc:' + k, JSON.stringify(v)); } catch { } } };
const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? String(u) : null;
function toast(msg, ms = 2800) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), ms); }
function dialog(html, onMount) { const d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = '<div class="glass" role="dialog" aria-modal="true">' + html + '</div>'; d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.remove(); }); document.body.append(d); onMount && onMount(d); const f = d.querySelector('input,textarea,button'); f && f.focus(); return d; }
const plural = (n, s, p) => n + ' ' + (n > 1 ? (p || s + 's') : s);

/* ---------- catalogue ---------- */
function parseCatalog(txt) {
  const lines = txt.trim().split('\n'); lines.shift();
  for (const l of lines) {
    const [t, fr, o, y, d, c, g, co, k, cn, col] = l.split('|');
    addFilm({ t, fr, o, y: +y, d: d ? d.split(';') : [], c: c ? c.split(';') : [], g: g ? g.split(',') : [], co: co ? co.split(',') : [], k, cn: cn === '1', col, src: 'base' });
  }
}
function addFilm(f) {
  f.id = f.id || fid(f.t, f.y);
  if (S.byId.has(f.id)) { const old = S.byId.get(f.id); if (f.src !== 'base') Object.assign(old, Object.fromEntries(Object.entries(f).filter(([k, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length) && !(k in old && old.src === 'base')))); return old; }
  f.fr = f.fr || ''; f.o = f.o || ''; f.d = f.d || []; f.c = f.c || []; f.g = (f.g || []).filter(x => GENRES[x]); f.co = f.co || []; f.k = f.k || 'f'; f.col = /^#[0-9a-f]{6}$/i.test(f.col || '') ? f.col : GENRES[f.g[0]]?.c || '#555555';
  S.films.push(f); S.byId.set(f.id, f);
  for (const tt of [f.t, f.fr, f.o]) if (tt) { const k = norm(tt); const arr = S.byKey.get(k) || []; arr.push(f); S.byKey.set(k, arr); }
  S.people = null;
  return f;
}
function findFilm(title, year) {
  const arr = S.byKey.get(norm(title)); if (!arr) return null;
  if (!year) return arr[0];
  return arr.find(f => f.y === +year) || arr.find(f => Math.abs(f.y - year) <= 1) || null;
}
function people() {
  if (S.people) return S.people;
  const P = new Map(); const SL = new Map(); const sl = n => { let v = SL.get(n); if (v === undefined) SL.set(n, v = slug(n)); return v; }; // un seul calcul par nom
  for (const f of S.films) {
    for (const n of f.d) { const k = sl(n); let p = P.get(k); if (!p) P.set(k, p = { n, s: k, dir: [], act: [] }); p.dir.push(f); }
    for (const n of f.c) { const k = sl(n); let p = P.get(k); if (!p) P.set(k, p = { n, s: k, dir: [], act: [] }); p.act.push(f); }
  }
  return S.people = P;
}

/* ---------- titres VO / FR ---------- */
function titleOpts(f) { const o = [f.t]; if (f.fr && norm(f.fr) !== norm(f.t)) o.push(f.fr); if (f.o && !o.some(x => norm(x) === norm(f.o))) o.push(f.o); return o; }
function title(f) { return S.tmode === 'fr' ? (f.fr || f.t) : f.t; }
function tt(f, tag = 'span', cls = '') { const o = titleOpts(f); const i = S.tmode === 'fr' && f.fr ? o.indexOf(f.fr) : 0; return `<${tag} class="tt ${cls}" data-tt="${esc(f.id)}" data-i="${Math.max(0, i)}" title="${o.length > 1 ? 'Appuyez pour traduire le titre' : ''}">${esc(o[Math.max(0, i)])}</${tag}>`; }
document.addEventListener('click', e => {
  const el = e.target.closest('.tt'); if (!el) return;
  const f = S.byId.get(el.dataset.tt); if (!f) return;
  const o = titleOpts(f); if (o.length < 2) return;
  e.preventDefault(); e.stopPropagation();
  const i = (+el.dataset.i + 1) % o.length; el.dataset.i = i;
  el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  setTimeout(() => { el.textContent = o[i]; }, 150);
  const lab = i === 0 ? 'Titre international' : o[i] === f.fr ? 'Titre français' : 'Titre original';
  toast(lab, 1100);
}, true);

/* ---------- couleurs & DA ---------- */
function hex2hsl(hex) {
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
const hsl = (h, s, l) => `hsl(${h} ${Math.max(0, Math.min(100, s))}% ${Math.max(0, Math.min(100, l))}%)`;
/* ---------- palettes cinématographiques (7 teintes par film) ----------
   dom dominante · sec secondaire · acc accent · surf surface · ink texte · light tonalité lumineuse · deep tonalité profonde
   Ordre de priorité : palette éditoriale > palette extraite des photographies (cache) > palette dérivée de la couleur clé. */
const hex = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join(''); };
const clampL = (c, lo, hi, smax = 100) => { const [h, s, l] = hex2hsl(c); return hex(h, Math.min(s, smax), Math.max(lo, Math.min(hi, l))); };
const PAL_ED = {
  'dune-2021': ['#c8995a', '#8a5a32', '#f0b45a', '#2a1d14', '#f6e7cf', '#1a120c'],
  'her-2013': ['#d9644f', '#c9918a', '#f2a48c', '#2e1b19', '#f7e4da', '#1c1110'],
  'interstellar-2014': ['#3d5a78', '#8d939a', '#e39a4c', '#161d26', '#e6e9ec', '#0d1117'],
  'nocturnal-animals-2016': ['#6e1f2b', '#3a1418', '#2f6a74', '#1e1214', '#efe2df', '#120b0c'],
  'la-la-land-2016': ['#2b3a7a', '#6a3f8a', '#f2c94c', '#181a33', '#f5eede', '#0f1024'],
  'call-me-by-your-name-2017': ['#6b7a3a', '#2f6f9a', '#f2c14e', '#1f2414', '#f4efd8', '#141a0f'],
  'aftersun-2022': ['#3e9fb0', '#d9c98a', '#f2d26a', '#14262b', '#f1ecd8', '#0c171a'],
  'the-grand-budapest-hotel-2014': ['#d98fa0', '#7a1f2e', '#8c6bb0', '#2a1a22', '#f7e6ea', '#1a1015'],
  'challengers-2024': ['#7fa83a', '#2f5fd0', '#f2f0e6', '#18200f', '#f4f2e8', '#0e140a'],
  'in-the-mood-for-love-2000': ['#a3172c', '#1f5a46', '#e0a84a', '#24100f', '#f3e3cf', '#150a09']
};
function palDerive(col) {
  const [h, s0, l0] = hex2hsl(col || '#7a2f24'); const grey = s0 < 10; const s = grey ? 8 : s0;
  const violetish = h >= 235 && h <= 290; // pas de violet/bleu générique : on réchauffe et on désature
  const sd = violetish ? Math.min(s, 38) : s;
  return { dom: hex(h, Math.min(sd, 62), Math.max(30, Math.min(48, l0))), sec: hex((h + (grey ? 30 : 32)) % 360, Math.min(sd, 34), 36), acc: grey ? '#d9a441' : hex((h + 18) % 360, Math.min(88, Math.max(52, sd + 10)), 64), surf: hex(h, Math.min(sd, 26), 14), ink: '#f4eee4', light: hex(h, Math.min(sd, 40), 90), deep: hex(h, Math.max(14, Math.min(sd, 30)), 8) };
}
/* Mélange avec la base Navy Mirage : les couleurs du film dominent, le socle reste profond et bleuté (jamais un noir plat) */
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join(''); };
function navyBase(P) { return { ...P, deep: mixHex(P.deep, '#101B29', .5), surf: mixHex(P.surf, '#141E30', .45) }; }
function palFrom(arr) { const [dom, sec, acc, surf, light, deep] = arr; return { dom, sec, acc: clampL(acc, 56, 78), surf: clampL(surf, 10, 18), ink: '#f4eee4', light, deep: clampL(deep, 5, 10) }; }
let PALS = null;
function palOf(f) {
  if (!f) return null; if (PAL_ED[f.id]) return navyBase(palFrom(PAL_ED[f.id]));
  PALS = PALS || ls.get('pals', {}); if (PALS[f.id]) return navyBase(palFrom(PALS[f.id]));
  return navyBase(palDerive(f.col));
}
function applyPal(p) {
  const r = document.documentElement.style; p = p || { dom: '#35577D', sec: '#062D32', acc: '#D6BE91', surf: '#141E30', ink: '#F4F1EB', light: '#F4F1EB', deep: '#101B29' };
  window.SCENE?.setPalette(p);
  for (const k of ['dom', 'sec', 'acc', 'surf', 'light', 'deep']) r.setProperty('--' + k, p[k]);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.deep);
}
/* Extraction des couleurs d'une photographie (si le serveur d'images l'autorise), avec cache local */
const palBusy = new Set();
function extractPal(f, url) {
  if (!f || !url || PAL_ED[f.id] || palBusy.has(f.id)) return; PALS = PALS || ls.get('pals', {}); if (PALS[f.id]) return;
  palBusy.add(f.id); const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
  im.onload = () => {
    try {
      const W = 64, H = 36, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data; const B = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 })); let dk = [0, 0, 0, 0], lt = [0, 0, 0, 0], best = [0, '#d9a441'];
      for (let i = 0; i < d.length; i += 4) {
        const hx = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); const [h, s, l] = hex2hsl(hx);
        if (l < 22) { dk[0] += d[i]; dk[1] += d[i + 1]; dk[2] += d[i + 2]; dk[3]++; } if (l > 70) { lt[0] += d[i]; lt[1] += d[i + 1]; lt[2] += d[i + 2]; lt[3]++; }
        const w = (s / 100) * (l > 12 && l < 88 ? 1 : .15); const bk = B[Math.floor(h / 30) % 12]; bk.w += w; bk.r += d[i] * w; bk.g += d[i + 1] * w; bk.b += d[i + 2] * w;
        const pop = s * (l > 35 && l < 75 ? 1 : .3); if (pop > best[0]) best = [pop, hx];
      }
      const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
      const ranked = B.map((b, k) => ({ ...b, k })).filter(b => b.w > 0).sort((a, b) => b.w - a.w);
      const c1 = ranked[0], c2 = ranked.find(b => Math.min(Math.abs(b.k - c1.k), 12 - Math.abs(b.k - c1.k)) >= 2) || ranked[1] || c1;
      const dom = c1 ? toHex(c1.r / c1.w, c1.g / c1.w, c1.b / c1.w) : f.col, sec = c2 ? toHex(c2.r / c2.w, c2.g / c2.w, c2.b / c2.w) : dom;
      const [h1, s1] = hex2hsl(dom);
      const deep = dk[3] > 20 ? clampL(toHex(dk[0] / dk[3], dk[1] / dk[3], dk[2] / dk[3]), 5, 9) : hex(h1, Math.min(s1, 30), 8);
      const light = lt[3] > 20 ? clampL(toHex(lt[0] / lt[3], lt[1] / lt[3], lt[2] / lt[3]), 86, 93) : hex(h1, Math.min(s1, 35), 90);
      const arr = [clampL(dom, 28, 52), clampL(sec, 26, 48), best[1], hex(h1, Math.min(s1, 28), 14), light, deep];
      PALS[f.id] = arr; const keys = Object.keys(PALS); if (keys.length > 600) delete PALS[keys[0]]; ls.set('pals', PALS);
      if (S.daFilm === f.id) applyPal(navyBase(palFrom(arr)));
    } catch { /* image sans autorisation de lecture : palette de secours conservée */ }
  };
  im.src = url;
}
function applyDA(opt) {
  S.daFilm = opt?.id || null;
  if (opt?.id && S.byId.has(opt.id)) { const f = S.byId.get(opt.id); applyPal(palOf(f)); const b = backUrl(f.id); if (b) extractPal(f, b); return; }
  if (opt?.col) { applyPal(palDerive(opt.col)); return; }
  applyPal(null);
}
function daFilm(f) { return f; }

/* ---------- affiches génératives (version Claude, ou en attendant les vraies) ---------- */
function wrap(t, n) { const w = String(t).split(/\s+/); const L = []; let c = ''; for (const x of w) { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); } if (c) L.push(c); return L; }
function poster(f, big, bare) {
  const r = rng(hash(f.id)); const [h, s, l] = hex2hsl(f.col || '#555555'); const g = f.g?.[0] || 'dr';
  const c1 = f.col, c2 = hsl(h, s, Math.max(5, l - 30)), c3 = hsl((h + 30 + Math.floor(r() * 40)) % 360, Math.min(100, s + 20), Math.min(78, l + 22));
  const ink = l > 64 ? '#111' : '#fff'; const ac = l > 64 ? hsl(h, Math.max(50, s), 26) : (s < 12 ? '#fff' : hsl(h, Math.min(95, s + 25), 72));
  const id = 'p' + hash(f.id + (big ? 'b' : '')).toString(36); const R = (a, b) => a + r() * (b - a);
  let m = '';
  switch (g) {
    case 'sf': m = `<circle cx="${R(60, 140)}" cy="${R(70, 130)}" r="${R(50, 80)}" fill="${c3}" opacity=".85"/>` + Array.from({ length: 30 }, () => `<circle cx="${R(0, 200)}" cy="${R(0, 180)}" r="${R(.4, 1.4)}" fill="#fff" opacity=".7"/>`).join(''); break;
    case 'ho': m = `<circle cx="100" cy="${R(95, 125)}" r="${R(55, 75)}" fill="${c2}"/><path d="M${R(40, 70)} 300 Q100 ${R(150, 200)} ${R(130, 160)} 300Z" fill="${ac}" opacity=".9"/>`; break;
    case 'we': m = `<circle cx="${R(60, 140)}" cy="185" r="${R(45, 70)}" fill="${c3}"/><rect x="0" y="185" width="200" height="115" fill="${c2}"/>`; break;
    case 'ro': m = `<circle cx="${R(70, 85)}" cy="${R(110, 140)}" r="${R(48, 60)}" fill="${c3}" opacity=".75"/><circle cx="${R(115, 130)}" cy="${R(110, 140)}" r="${R(48, 60)}" fill="${ac}" opacity=".55"/>`; break;
    case 'cr': case 'no': case 'th': m = Array.from({ length: 9 }, (_, i) => `<rect x="-40" y="${i * 26 + R(-4, 4)}" width="300" height="${R(9, 14)}" fill="${i % 2 ? c2 : '#000'}" opacity=".55" transform="rotate(${R(-14, -8)} 100 150)"/>`).join('') + `<circle cx="${R(50, 150)}" cy="${R(90, 150)}" r="${R(18, 30)}" fill="${ac}"/>`; break;
    case 'co': case 'an': case 'fm': m = Array.from({ length: 14 }, () => `<circle cx="${R(0, 200)}" cy="${R(0, 200)}" r="${R(6, 26)}" fill="${pick([c3, ac, '#fff'], r)}" opacity="${R(.5, .95)}"/>`).join(''); break;
    default: m = `<rect x="${R(20, 40)}" y="${R(30, 50)}" width="${R(110, 150)}" height="${R(130, 170)}" fill="none" stroke="${ac}" stroke-width="${R(3, 7)}"/><rect x="${R(50, 90)}" y="${R(60, 100)}" width="${R(50, 90)}" height="${R(60, 110)}" fill="${c3}" opacity=".7"/>`;
  }
  const tl = wrap(title(f).toUpperCase(), 12).slice(0, 4); const fs = tl.length > 3 ? 20 : tl.length > 2 ? 23 : 27;
  const ty = 300 - 28 - tl.length * (fs + 1);
  return `<svg viewBox="0 0 200 300" role="img" aria-label="${esc(title(f))}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="${r() > .5 ? 1 : 0}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${l > 64 ? 0 : .7}"/></linearGradient></defs><rect width="200" height="300" fill="url(#${id})"/>${m}<rect width="200" height="300" fill="url(#${id}f)"/>${bare ? '' : `<text x="12" y="22" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="${ink}" opacity=".8" letter-spacing="1.5">${esc(String(f.y || ''))}${f.k === 's' ? ' · SÉRIE' : f.k === 'd' ? ' · DOC' : ''}</text>${tl.map((x, i) => `<text x="12" y="${ty + (i + 1) * (fs + 1)}" font-family="Anton,Impact,sans-serif" font-size="${fs}" fill="${ink}">${esc(x)}</text>`).join('')}<text x="12" y="288" font-family="Inter,sans-serif" font-size="8.5" font-weight="600" fill="${ink}" opacity=".75">${esc((f.d?.[0] || '').toUpperCase().slice(0, 34))}</text>`}</svg>`;
}

/* ---------- vraies images (site) ---------- */
function seenInfo(f) {
  const m = S.me?.map?.get(f.id); const st = S.state;
  return { seen: !!m || !!st.seen[f.id], r: m?.r || st.notes?.[f.id] || 0, wl: !!S.me?.wlset?.has(f.id) || !!st.wl[f.id], liked: m?.l };
}
function stars(r) { if (!r) return ''; const full = Math.floor(r), half = r % 1 >= .5; return '★'.repeat(full) + (half ? '½' : ''); }
let POSTERS = null, BACKS = null;
const TMI = (p, w) => p ? 'https://image.tmdb.org/t/p/' + w + p : null;
const posterUrl = id => { if (!window.CC_SITE) return null; const f = S.byId.get(id); if (f?.p) return TMI(f.p, 'w342'); POSTERS = POSTERS || ls.get('posters', {}); return POSTERS[id] || null; };
const backUrl = id => { if (!window.CC_SITE) return null; const f = S.byId.get(id); if (f?.b) return TMI(f.b, 'w1280'); BACKS = BACKS || ls.get('backs', {}); return BACKS[id] || null; };
const NOPOSTER = new Set();
window.S = S;
/* Images responsives : TMDB propose plusieurs tailles, le navigateur choisit la bonne */
/* « sizes » : largeur réelle d'affichage, pour que le navigateur télécharge la plus petite image suffisante
   (une vignette de 300 px n'a pas besoin d'une image de 1 280 px) */
const imgTag = (u, alt, eager, sizes) => {
  const m = String(u).match(/^(https:\/\/image\.tmdb\.org\/t\/p\/)(w\d+|original)(\/.+)$/);
  const ss = !m ? '' : /^w(185|342|500)$/.test(m[2]) ? ` srcset="${m[1]}w185${m[3]} 185w, ${m[1]}w342${m[3]} 342w, ${m[1]}w500${m[3]} 500w" sizes="${sizes || '(max-width:600px) 42vw, 220px'}"` : /^w(300|780|1280)$/.test(m[2]) ? ` srcset="${m[1]}w300${m[3]} 300w, ${m[1]}w780${m[3]} 780w, ${m[1]}w1280${m[3]} 1280w" sizes="${sizes || '100vw'}"` : '';
  return `<img src="${esc(u)}"${ss} alt="${esc(alt || '')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
window.ccPosterFound = (id, u, b) => {
  setPoster(id, u); if (b) setBack(id, b); const f = S.byId.get(id);
  document.querySelectorAll(`[data-need="${CSS.escape(id)}"]`).forEach(el => { el.removeAttribute('data-need'); el.innerHTML = imgTag(u, f ? title(f) : ''); });
  if (b) document.querySelectorAll(`[data-needb="${CSS.escape(id)}"]`).forEach(el => { el.removeAttribute('data-needb'); el.innerHTML = imgTag(b, ''); });
};
window.ccPosterMissing = id => NOPOSTER.add(id);
function setPoster(id, u) { if (!u || !/^https:\/\/image\.tmdb\.org\//.test(u)) return; POSTERS = POSTERS || ls.get('posters', {}); if (POSTERS[id] !== u) { POSTERS[id] = u; ls.set('posters', POSTERS); } }
function setBack(id, u) { if (!u || !/^https:\/\/image\.tmdb\.org\//.test(u)) return; BACKS = BACKS || ls.get('backs', {}); if (BACKS[id] !== u) { BACKS[id] = u; ls.set('backs', BACKS); } }
function posterHTML(f, big) { const u = posterUrl(f.id); return u ? imgTag(u, title(f)) : (window.CC_SITE && !NOPOSTER.has(f.id) ? `<div data-need="${esc(f.id)}">${poster(f, big)}</div>` : poster(f, big)); }
/* Image de fond : la vraie image du film si connue, sinon son affiche (floutée par le CSS) */
function backHTML(f, sizes) { const b = backUrl(f.id); if (b) return imgTag(b, '', false, sizes); const u = posterUrl(f.id); if (u) return imgTag(u, ''); return window.CC_SITE && !NOPOSTER.has(f.id) ? `<div data-need="${esc(f.id)}" data-needb="${esc(f.id)}">${poster(f, 1, true)}</div>` : poster(f, 1, true); }
function hasBack(f) { return !!backUrl(f.id); }

/* ---------- cartes, rangées, carrousels 3D ---------- */
function card(f, extra = '') {
  const si = seenInfo(f);
  const b = si.seen ? `<span class="badge">${si.r ? stars(si.r) : 'VU'}</span>` : si.wl ? '<span class="badge wl">À VOIR</span>' : '';
  return `<a class="card" href="#film-${esc(f.id)}" data-pv="${esc(f.id)}"><div class="po" data-vt="${esc(f.id)}">${posterHTML(f)}</div>${b}<button class="pvb" data-pvb="${esc(f.id)}" aria-label="Aperçu de ${esc(title(f))}">i</button><div class="ct">${tt(f)}</div><div class="cm">${esc(f.y || '')}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}</div>${extra}</a>`;
}
const ARW = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
function rowOf(films, empty = '') {
  if (!films.length) return empty ? `<div class="empty">${empty}</div>` : '';
  return `<div class="rowwrap"><button class="nx l" aria-label="Précédent" data-sc="-1">${ARW('l')}</button><div class="row">${films.map(f => card(f)).join('')}</div><button class="nx r" aria-label="Suivant" data-sc="1">${ARW('r')}</button></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b) return; const row = b.parentElement.querySelector('.row'); row.scrollBy({ left: +b.dataset.sc * row.clientWidth * .8, behavior: 'smooth' }); });
const RM = matchMedia('(prefers-reduced-motion:reduce)');
/* Parallaxe 3D d'un bloc entier selon le pointeur (ou l'inclinaison du téléphone) */
function tilt3d(el, target, amp = 10) {
  if (!el || RM.matches) return;
  const move = (x, y) => { (target || el).style.transform = `rotateY(${x * amp}deg) rotateX(${-y * amp}deg)`; (target || el).style.setProperty('--gx', (x + .5) * 100 + '%'); (target || el).style.setProperty('--gy', (y + .5) * 100 + '%'); };
  el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); move((e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5); });
  el.addEventListener('pointerleave', () => move(0, 0));
}
/* Carrousel 3D façon visionOS : glisser, flèches, molette, clic */
function coverflow(root, films, opts = {}) {
  if (!root || !films.length) return null;
  let i = Math.min(opts.start || 0, films.length - 1);
  root.classList.add('cf'); root.tabIndex = 0;
  root.innerHTML = films.map((f, k) => `<div class="it" data-k="${k}"><div class="po">${posterHTML(f, 1)}</div><div class="cap"><b>${esc(title(f))}</b><small>${esc(f.y || '')}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}${opts.label ? ' · ' + esc(opts.label(f, k)) : ''}</small></div></div>`).join('');
  const its = [...root.children];
  const draw = () => its.forEach((el, k) => { const d = k - i, a = Math.abs(d); el.classList.toggle('on', d === 0); el.style.zIndex = 100 - a; el.style.opacity = a > 4 ? 0 : 1; el.style.filter = d === 0 ? 'none' : `brightness(${Math.max(.35, 1 - a * .18)})`; el.style.transform = d === 0 ? 'translateZ(60px)' : `translateX(${d * (opts.gap || 62) + Math.sign(d) * 110}%) translateZ(${-a * 140}px) rotateY(${-Math.sign(d) * 48}deg)`; el.style.pointerEvents = a > 4 ? 'none' : 'auto'; });
  const go = n => { const ni = Math.max(0, Math.min(films.length - 1, n)); if (ni !== i) { i = ni; draw(); opts.onChange && opts.onChange(films[i], i); } };
  its.forEach(el => el.addEventListener('click', () => { const k = +el.dataset.k; if (k === i) { if (!moved) location.hash = 'film-' + films[k].id; } else go(k); }));
  let sx = 0, moved = false, down = false;
  root.addEventListener('pointerdown', e => { down = true; moved = false; sx = e.clientX; });
  root.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 50) { moved = true; go(i - Math.sign(dx)); sx = e.clientX; } });
  addEventListener('pointerup', () => { down = false; setTimeout(() => moved = false, 0); });
  let wt = 0; root.addEventListener('wheel', e => { if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; e.preventDefault(); const n = Date.now(); if (n - wt > 220) { wt = n; go(i + Math.sign(e.deltaX)); } }, { passive: false });
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'Enter') location.hash = 'film-' + films[i].id; });
  draw(); opts.onChange && opts.onChange(films[i], i);
  return { go, get i() { return i; }, next: () => go(i + 1), prev: () => go(i - 1) };
}

/* ---------- capacités Claude ---------- */
async function initCaps() {
  const C = window.claude; if (!C?.use) return;
  C.use('sample').then(s => { S.sample = s; if (s) s.limits?.().then(l => { S.webOK = true; }).catch(() => { }); refreshCapsUI(); if (s && bootedData) rerender(); }).catch(() => { });
  C.use('user').then(async u => { S.user = u; if (u) { try { S.uid = await u.id(); } catch { } try { const cw = await u.can?.('data.write'); if (cw === false) S.canWrite = false; } catch { } } }).catch(() => { }).finally(() => { capsDone.user = true; bootData(); });
  C.use('db').then(d => { S.db = d; }).catch(() => { }).finally(() => { capsDone.db = true; bootData(); });
  C.use('room').then(r => { S.room = r; }).catch(() => { });
}
const capsDone = { db: false, user: false };
let bootedData = false;
async function bootData() {
  if (bootedData || !capsDone.db || !capsDone.user) return; bootedData = true;
  if (!S.db) { refreshCapsUI(); rerender(); return; }
  try { const q = await S.db.collection('films').get(); q.docs.forEach(d => { const f = d.data(); if (f && f.t) { const ff = addFilm({ ...structuredClone(f), src: 'db' }); S.extra.set(ff.id, ff); } }); } catch { }
  if (S.uid) {
    try { const st = await S.db.doc('data/users/' + S.uid + '/state').get(); if (st.exists) S.state = Object.assign(S.state, structuredClone(st.data())); } catch { }
    try { await loadMyProfile(); } catch { }
  }
  refreshCapsUI(); rerender();
}
function refreshCapsUI() { document.body.classList.toggle('noai', !S.sample); }
const AI = (cls = '') => `class="ai-only ${cls}"`;
let stateTimer;
function saveState() { ls.set('state', S.state); clearTimeout(stateTimer); stateTimer = setTimeout(async () => { if (S.db && S.uid) { try { await S.db.doc('data/users/' + S.uid + '/state').set(structuredClone(S.state)); } catch { } } }, 900); }

const AIERR = { not_granted: window.CC_SITE ? "Aucune IA gratuite n'est branchée : ajoutez GEMINI_API_KEY ou GROQ_API_KEY dans Vercel (voir le guide)." : "Le Critique n'a pas été autorisé dans cette vue.", rate_limited: "Le Critique reprend son souffle (limite d'usage atteinte). Réessayez dans un moment.", session_expired: 'Session expirée : rechargez la page.', refused: "Le Critique a décliné cette demande. Reformulez-la.", invalid_json: "Réponse illisible, réessayez.", sampling_disabled: "Le Critique n'est pas disponible pour ce compte." };
const aiMsg = e => AIERR[e?.code] || "Le Critique n'a pas pu répondre. Réessayez.";
async function ask(prompt, opts = {}) { if (!S.sample) throw { code: 'not_granted' }; return S.sample(prompt, opts); }
async function askJSON(prompt, opts = {}) { if (!S.sample) throw { code: 'not_granted' }; return S.sample.json(prompt, opts); }

const CRITIC = `Tu es « Le Critique », la voix de Contrechamp : un critique de cinéma omniscient, cinéphile encyclopédique (cinéma du monde entier, toutes époques, du muet au cinéma contemporain, des blockbusters aux films les plus confidentiels, séries et documentaires compris). Tu écris en français, avec chaleur, précision et un vrai point de vue, sans jargon creux ni flagornerie. Tu ne révèles jamais la fin d'un film sans prévenir. Quand tu ne sais pas, tu le dis.`;

/* ---------- Letterboxd ---------- */
function csvParse(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift() || []; return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k.trim(), r[i]])));
}
async function readLetterboxd(files) {
  const out = {}; const want = ['watched.csv', 'ratings.csv', 'watchlist.csv', 'diary.csv', 'profile.csv', 'films.csv'];
  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      if (!window.JSZip) await new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; sc.onload = ok; sc.onerror = () => ko(new Error('zip')); document.head.append(sc); });
      const z = await JSZip.loadAsync(file);
      for (const [p, e] of Object.entries(z.files)) { const n = p.split('/').pop(); const key = p.includes('likes/') && n === 'films.csv' ? 'likes' : n.replace('.csv', ''); if (want.includes(n) && !p.includes('deleted/') && !p.includes('orphaned/') && !(n === 'films.csv' && !p.includes('likes/'))) out[key] = csvParse(await e.async('string')); }
    } else if (/\.csv$/i.test(file.name)) { const n = file.name.toLowerCase(); const key = n.includes('rating') ? 'ratings' : n.includes('watchlist') ? 'watchlist' : n.includes('diary') ? 'diary' : n.includes('profile') ? 'profile' : n.includes('like') || n.includes('films') ? 'likes' : 'watched'; out[key] = csvParse(await file.text()); }
  }
  const F = new Map(); const K = (n, y) => norm(n) + '|' + y;
  for (const r of out.watched || []) F.set(K(r.Name, r.Year), { n: r.Name, y: +r.Year || 0, r: 0, l: 0, d: r.Date || '' });
  for (const r of out.diary || []) { const k = K(r.Name, r.Year); const e = F.get(k) || { n: r.Name, y: +r.Year || 0, r: 0, l: 0, d: '' }; e.d = r['Watched Date'] || r.Date || e.d; if (r.Rating) e.r = +r.Rating; F.set(k, e); }
  for (const r of out.ratings || []) { const k = K(r.Name, r.Year); const e = F.get(k) || { n: r.Name, y: +r.Year || 0, r: 0, l: 0, d: r.Date || '' }; e.r = +r.Rating || e.r; F.set(k, e); }
  for (const r of out.likes || []) { const k = K(r.Name, r.Year); const e = F.get(k); if (e) e.l = 1; }
  const wl = (out.watchlist || []).map(r => ({ n: r.Name, y: +r.Year || 0 }));
  const pseudo = out.profile?.[0]?.Username || '';
  if (!F.size && !wl.length) throw new Error('vide');
  return { pseudo, films: [...F.values()], wl, at: today() };
}
function packProfile(p) { return { f: p.films.map(x => [x.n.replace(/[\t\n]/g, ' '), x.y, x.r || 0, x.l || 0, x.d || ''].join('\t')).join('\n'), w: p.wl.map(x => [x.n.replace(/[\t\n]/g, ' '), x.y].join('\t')).join('\n') }; }
function unpackProfile(meta, parts) {
  const films = [], wl = [];
  for (const c of parts) { (c.f || '').split('\n').forEach(l => { if (!l) return; const [n, y, r, li, d] = l.split('\t'); films.push({ n, y: +y, r: +r, l: +li, d }); }); (c.w || '').split('\n').forEach(l => { if (!l) return; const [n, y] = l.split('\t'); wl.push({ n, y: +y }); }); }
  return { pseudo: meta.pseudo || '', name: meta.name || meta.pseudo || 'Cinéphile', films, wl, at: meta.at, uid: meta.uid };
}
function indexProfile(p) {
  p.map = new Map(); p.wlset = new Set(); p.unmatched = [];
  for (const x of p.films) { const f = findFilm(x.n, x.y); if (f) p.map.set(f.id, x); else p.unmatched.push(x); }
  for (const x of p.wl) { const f = findFilm(x.n, x.y); if (f) p.wlset.add(f.id); }
  const rated = p.films.filter(x => x.r > 0);
  p.n = p.films.length; p.nr = rated.length; p.avg = rated.length ? rated.reduce((a, b) => a + b.r, 0) / rated.length : 0;
  return p;
}
async function saveProfile(p, name) {
  const pk = packProfile(p); const chunks = []; const lines = pk.f.split('\n'); const size = 3500;
  for (let i = 0; i < Math.max(1, lines.length); i += size) chunks.push({ f: lines.slice(i, i + size).join('\n'), w: i === 0 ? pk.w : '' });
  const meta = { pseudo: p.pseudo, name: name || p.pseudo || 'Moi', at: p.at, n: p.films.length, chunks: chunks.length, uid: S.uid };
  ls.set('me', { meta, chunks });
  if (S.db && S.uid && S.state.shareProfile === true) {
    for (let i = 0; i < chunks.length; i++) await S.db.doc('profiles/' + S.uid + '/chunks/c' + i).set(chunks[i]);
    await S.db.doc('profiles/' + S.uid).set(meta);
  }
  S.me = indexProfile(unpackProfile(meta, chunks));
}
async function loadMyProfile() {
  const loc = ls.get('me', null);
  if (S.db && S.uid && S.state.shareProfile === true) {
    const m = await S.db.doc('profiles/' + S.uid).get();
    if (m.exists) { const meta = structuredClone(m.data()); const parts = []; for (let i = 0; i < (meta.chunks || 1); i++) { const c = await S.db.doc('profiles/' + S.uid + '/chunks/c' + i).get(); if (c.exists) parts.push(structuredClone(c.data())); } S.me = indexProfile(unpackProfile(meta, parts)); return; }
  }
  if (loc) S.me = indexProfile(unpackProfile(loc.meta, loc.chunks));
}
async function listProfiles() {
  if (!S.db) return [];
  try { const q = await S.db.collection('profiles').get(); return q.docs.filter(d => d.exists).map(d => ({ id: d.id, ...structuredClone(d.data()) })); } catch { return []; }
}
async function loadProfile(id) {
  const m = await S.db.doc('profiles/' + id).get(); if (!m.exists) return null; const meta = structuredClone(m.data()); const parts = [];
  for (let i = 0; i < (meta.chunks || 1); i++) { const c = await S.db.doc('profiles/' + id + '/chunks/c' + i).get(); if (c.exists) parts.push(structuredClone(c.data())); }
  const p = indexProfile(unpackProfile(meta, parts)); p.uid = id; return p;
}
function profileDigest(p, n = 40) {
  if (!p) return '';
  const rated = p.films.filter(x => x.r > 0).sort((a, b) => b.r - a.r);
  const top = rated.slice(0, n).map(x => `${x.n} (${x.y}) ${x.r}★${x.l ? ' ♥' : ''}`).join('; ');
  const low = rated.filter(x => x.r <= 2.5).slice(-20).map(x => `${x.n} (${x.y}) ${x.r}★`).join('; ');
  const recent = [...p.films].sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, 20).map(x => `${x.n} (${x.y})${x.r ? ' ' + x.r + '★' : ''}`).join('; ');
  const t = tasteStats(p);
  return `Profil Letterboxd de ${p.name || p.pseudo || 'la personne'} : ${p.n} films vus, ${p.nr} notés, moyenne ${p.avg.toFixed(2)}/5.\nCinéastes les plus vus : ${t.dirs.slice(0, 10).map(d => d[0] + ' (' + d[1] + ')').join(', ')}.\nGenres dominants : ${t.genres.slice(0, 6).map(g => GENRES[g[0]].n + ' ' + g[1]).join(', ')}.\nDécennies : ${t.decades.map(d => d[0] + ': ' + d[1]).join(', ')}.\nMieux notés : ${top}.\nMoins aimés : ${low || '—'}.\nVus récemment : ${recent}.\nWatchlist (extrait) : ${p.wl.slice(0, 25).map(x => x.n + ' (' + x.y + ')').join('; ') || '—'}.`;
}
function tasteStats(p) {
  const dirs = new Map(), genres = new Map(), decades = new Map(), countries = new Map();
  for (const [id, x] of p.map) { const f = S.byId.get(id); const w = x.r ? x.r / 3 : 1; f.d.forEach(d => dirs.set(d, (dirs.get(d) || 0) + 1)); f.g.forEach(g => genres.set(g, (genres.get(g) || 0) + w)); f.co.forEach(c => countries.set(c, (countries.get(c) || 0) + 1)); }
  for (const x of p.films) { const d = Math.floor(x.y / 10) * 10; if (d) decades.set(d + 's', (decades.get(d + 's') || 0) + 1); }
  const srt = m => [...m.entries()].sort((a, b) => b[1] - a[1]);
  return { dirs: srt(dirs), genres: srt(genres).map(([g, v]) => [g, Math.round(v)]), decades: [...decades.entries()].sort(), countries: srt(countries) };
}
function isSeen(id) { return !!(S.me?.map?.has(id) || S.state.seen[id]); }

/* ---------- culture & recommandations ---------- */
function culture() {
  const canon = S.films.filter(f => f.cn); const pct = (arr) => arr.length ? Math.round(arr.filter(f => isSeen(f.id)).length / arr.length * 100) : 0;
  const eras = ERAS.map(([n, a, b]) => { const a2 = canon.filter(f => f.y >= a && f.y <= b); return { n, p: pct(a2), tot: a2.length, miss: a2.filter(f => !isSeen(f.id)) }; }).filter(x => x.tot);
  const regs = Object.entries(REGIONS).map(([n, cs]) => { const all = S.films.filter(f => f.co.some(c => cs.includes(c)) && (f.cn || f.src === 'base')); return { n, p: pct(all), tot: all.length, miss: all.filter(f => !isSeen(f.id)).sort((a, b) => b.cn - a.cn) }; });
  const gens = Object.keys(GENRES).map(g => { const all = S.films.filter(f => f.g.includes(g) && f.src === 'base'); return { g, n: GENRES[g].n, p: pct(all), tot: all.length, miss: all.filter(f => !isSeen(f.id)).sort((a, b) => b.cn - a.cn) }; }).filter(x => x.tot >= 6);
  const score = pct(canon);
  return { score, canonN: canon.length, seenCanon: canon.filter(f => isSeen(f.id)).length, eras, regs, gens };
}
/* Partage du profil (désactivé par défaut) : l'historique ne quitte l'appareil que sur demande explicite */
async function setShare(on) {
  S.state.shareProfile = !!on; saveState(); if (!S.db || !S.uid) return;
  if (on) { const loc = ls.get('me', null); if (loc) { for (let i = 0; i < loc.chunks.length; i++) await S.db.doc('profiles/' + S.uid + '/chunks/c' + i).set(loc.chunks[i]); await S.db.doc('profiles/' + S.uid).set(loc.meta); } }
  else { try { const m = await S.db.doc('profiles/' + S.uid).get(); const n = m.exists ? (m.data().chunks || 1) : 0; for (let i = 0; i < n; i++) await S.db.doc('profiles/' + S.uid + '/chunks/c' + i).delete(); await S.db.doc('profiles/' + S.uid).delete(); } catch { } }
}
function recos(n = 24, pool = S.films) {
  const p = S.me; if (!p || !p.map.size) return shuffle(pool.filter(f => f.cn && !isSeen(f.id))).slice(0, n);
  const W = { d: new Map(), c: new Map(), g: new Map(), co: new Map() };
  for (const [id, x] of p.map) { const f = S.byId.get(id); const w = x.r ? (x.r - 2.75) : .3; f.d.forEach(k => W.d.set(k, (W.d.get(k) || 0) + w)); f.c.forEach(k => W.c.set(k, (W.c.get(k) || 0) + w * .4)); f.g.forEach(k => W.g.set(k, (W.g.get(k) || 0) + w * .25)); f.co.forEach(k => W.co.set(k, (W.co.get(k) || 0) + w * .15)); }
  const sc = f => f.d.reduce((a, k) => a + (W.d.get(k) || 0) * 1.6, 0) + f.c.reduce((a, k) => a + (W.c.get(k) || 0), 0) + f.g.reduce((a, k) => a + (W.g.get(k) || 0), 0) / Math.max(1, f.g.length) + f.co.reduce((a, k) => a + (W.co.get(k) || 0), 0) + (f.cn ? 1.2 : 0) + (p.wlset.has(f.id) ? 2 : 0);
  return pool.filter(f => !isSeen(f.id)).map(f => [f, sc(f) + Math.random() * .8]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
}

/* ---------- fiches partagées (cache db) ---------- */
async function getFiche(id) {
  if (S.fiches.has(id)) return S.fiches.get(id);
  let v = null;
  if (S.db) { try { const s = await S.db.doc('fiches/' + id).get(); if (s.exists) v = structuredClone(s.data()); } catch { } }
  if (!v) v = ls.get('fiche:' + id, null);
  if (v) S.fiches.set(id, v); return v;
}
async function putFiche(id, patch) {
  const cur = (await getFiche(id)) || {}; const v = { ...cur, ...patch }; S.fiches.set(id, v); ls.set('fiche:' + id, v);
  if (S.db) { try { await S.db.doc('fiches/' + id).set(v); } catch { } }
  return v;
}
async function persistFilm(f) {
  if (f.src === 'base') return; S.extra.set(f.id, f);
  { const { id, t, fr, o, y, d, c, g, co, k, col } = f; const L = ls.get('extra', {}); L[id] = { id, t, fr, o, y, d, c, g, co, k, col }; ls.set('extra', L); }
  if (S.db) { const { id, t, fr, o, y, d, c, g, co, k, col } = f; try { await S.db.doc('films/' + id).set({ id, t, fr, o, y, d, c, g, co, k, col, cn: false, by: S.uid || '' }); } catch { } }
}
const FILMSCHEMA = `{"t": titre international (celui de Letterboxd, souvent anglais ; titre original s'il est en français), "fr": titre d'exploitation français, "o": titre original dans sa langue (romanisé), "y": année (nombre), "k": "f" film | "s" série | "d" documentaire, "d": [réalisateurs ou créateurs], "c": [3 à 5 acteurs principaux], "g": [1 à 3 codes parmi ${Object.keys(GENRES).join(',')}], "co": [codes pays ISO à 2 lettres], "col": couleur dominante évocatrice du film en hex #rrggbb}`;
async function resolveFilms(query, n = 6) {
  const res = await askJSON(`${CRITIC}\n\nUn utilisateur cherche : « ${query} ».\nIdentifie jusqu'à ${n} œuvres réelles (films, séries ou documentaires) qui correspondent le mieux à cette recherche, la plus probable en premier. Ce peut être un titre exact, approximatif, traduit, une description, un réalisateur ou un acteur. N'invente aucune œuvre.\nRéponds uniquement avec un tableau JSON d'objets de la forme ${FILMSCHEMA}.`, { modelTier: 'quick' });
  return (Array.isArray(res) ? res : []).filter(x => x && x.t && x.y).map(x => ({ t: String(x.t).slice(0, 160), fr: String(x.fr || '').slice(0, 160), o: String(x.o || '').slice(0, 160), y: parseInt(x.y) || 0, k: ['f', 's', 'd'].includes(x.k) ? x.k : 'f', d: (x.d || []).map(String).slice(0, 4), c: (x.c || []).map(String).slice(0, 6), g: (x.g || []).filter(g => GENRES[g]).slice(0, 3), co: (x.co || []).map(c => String(c).toUpperCase().slice(0, 2)).slice(0, 4), col: x.col }));
}
async function ensureFilm(t, y) {
  let f = findFilm(t, y); if (f) return f;
  const r = await resolveFilms(`${t}${y ? ' (' + y + ')' : ''}`, 1);
  if (!r[0]) return null;
  f = findFilm(r[0].t, r[0].y) || addFilm({ ...r[0], src: 'ai' });
  persistFilm(f); return f;
}
