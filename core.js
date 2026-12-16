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
function dialog(html, onMount) { const d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.remove(); }); document.body.append(d); onMount && onMount(d); const f = d.querySelector('input,textarea,button'); f && f.focus(); return d; }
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
  const P = new Map();
  for (const f of S.films) {
    f.d.forEach(n => { const p = P.get(slug(n)) || { n, s: slug(n), dir: [], act: [] }; p.dir.push(f); P.set(p.s, p); });
    f.c.forEach(n => { const p = P.get(slug(n)) || { n, s: slug(n), dir: [], act: [] }; p.act.push(f); P.set(p.s, p); });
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
function palette(col) {
  const [h, s, l] = hex2hsl(col || '#555555');
  const grey = s < 12;
  if (l > 70) return { bg: hsl(h, Math.min(s, 30), 95), sur: hsl(h, Math.min(s, 28), 89), sur2: hsl(h, Math.min(s, 25), 82), ink: hsl(h, Math.min(s, 35), 9), mut: hsl(h, 12, 30), acc: grey ? '#111111' : hsl(h, Math.max(s, 55), 34), aink: '#ffffff', line: hsl(h, 15, 78), dark: false };
  return { bg: hsl(h, grey ? 0 : Math.min(s, 50), 7), sur: hsl(h, grey ? 0 : Math.min(s, 42), 12), sur2: hsl(h, grey ? 0 : Math.min(s, 35), 18), ink: hsl(h, grey ? 0 : 25, 95), mut: hsl(h, grey ? 0 : 14, 72), acc: grey ? '#eeeeee' : hsl(h, Math.min(95, Math.max(s + 18, 55)), Math.max(58, Math.min(66, l + 20))), aink: grey ? '#111111' : '#0b0b0b', line: hsl(h, grey ? 0 : 20, 22), dark: true };
}
const loadedFonts = new Set(['Big Shoulders Display', 'Inter']);
function loadFont(name, w = 700, it) {
  if (!name || loadedFonts.has(name)) return; loadedFonts.add(name);
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=' + name.replace(/ /g, '+') + (it ? ':ital,wght@0,' + w + ';1,' + w : (w !== 400 ? ':wght@' + w : '')) + '&display=swap';
  document.head.append(l);
}
function applyDA(opt) {
  const r = document.documentElement.style;
  if (!opt) { ['--bg', '--sur', '--sur2', '--ink', '--mut', '--acc', '--aink', '--line', '--fd', '--fdw'].forEach(k => r.removeProperty(k)); document.body.dataset.tex = 'none'; document.documentElement.style.colorScheme = ''; setMeta(); return; }
  const p = palette(opt.col); const g = GENRES[opt.g] || null;
  for (const k of ['bg', 'sur', 'sur2', 'ink', 'mut', 'acc', 'aink', 'line']) r.setProperty('--' + k, p[k]);
  document.documentElement.style.colorScheme = p.dark ? 'dark' : 'light';
  if (g) { loadFont(g.f, g.w, g.it); r.setProperty('--fd', `'${g.f}'`); r.setProperty('--fdw', g.w); } else { r.removeProperty('--fd'); r.removeProperty('--fdw'); }
  document.body.dataset.tex = opt.tex || (g ? (opt.y && opt.y < 1960 && g.tex === 'none' ? 'grain' : g.tex) : 'none');
  setMeta(p.bg);
}
function setMeta(c) { let m = $('meta[name=theme-color]'); if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); } m.content = c || ''; }
function daFilm(f) { return { col: f.col, g: f.g[0], y: f.y }; }

/* ---------- affiches génératives ---------- */
function wrap(t, n) { const w = String(t).split(/\s+/); const L = []; let c = ''; for (const x of w) { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); } if (c) L.push(c); return L; }
function poster(f, big) {
  const r = rng(hash(f.id)); const p = palette(f.col); const [h, s, l] = hex2hsl(f.col);
  const g = f.g[0] || 'dr'; const gd = GENRES[g] || GENRES.dr; loadFont(gd.f, gd.w, gd.it);
  const c1 = f.col, c2 = hsl(h, s, Math.max(6, l - 28)), c3 = hsl((h + 25 + Math.floor(r() * 40)) % 360, Math.min(100, s + 20), Math.min(80, l + 25));
  const ink = l > 62 ? '#111' : '#fff'; const ac = l > 62 ? hsl(h, Math.max(50, s), 28) : (s < 12 ? '#fff' : hsl(h, Math.min(95, s + 25), 70));
  const id = 'p' + hash(f.id + (big ? 'b' : '')).toString(36);
  let m = '';
  const R = (a, b) => a + r() * (b - a);
  switch (g) {
    case 'sf': m = `<circle cx="${R(60, 140)}" cy="${R(70, 130)}" r="${R(50, 80)}" fill="${c3}" opacity=".85"/>` + Array.from({ length: 7 }, (_, i) => `<line x1="0" x2="200" y1="${190 + i * i * 2.6}" y2="${190 + i * i * 2.6}" stroke="${ac}" stroke-width="1" opacity=".6"/>`).join('') + Array.from({ length: 30 }, () => `<circle cx="${R(0, 200)}" cy="${R(0, 180)}" r="${R(.4, 1.4)}" fill="#fff" opacity=".7"/>`).join(''); break;
    case 'ho': m = `<circle cx="100" cy="${R(95, 125)}" r="${R(55, 75)}" fill="${c2}"/><path d="M${R(40, 70)} 300 Q100 ${R(150, 200)} ${R(130, 160)} 300Z" fill="${ac}" opacity=".9"/>` + Array.from({ length: 5 }, () => { const x = R(20, 180); return `<rect x="${x}" y="0" width="${R(2, 5)}" height="${R(40, 130)}" rx="2" fill="${ac}" opacity=".75"/>`; }).join(''); break;
    case 'we': m = `<circle cx="${R(60, 140)}" cy="185" r="${R(45, 70)}" fill="${c3}"/><rect x="0" y="185" width="200" height="115" fill="${c2}"/>` + Array.from({ length: 4 }, (_, i) => `<rect x="0" y="${200 + i * 12}" width="200" height="3" fill="${ac}" opacity=".35"/>`).join(''); break;
    case 'ro': m = `<circle cx="${R(70, 85)}" cy="${R(110, 140)}" r="${R(48, 60)}" fill="${c3}" opacity=".75"/><circle cx="${R(115, 130)}" cy="${R(110, 140)}" r="${R(48, 60)}" fill="${ac}" opacity=".55" style="mix-blend-mode:screen"/>`; break;
    case 'cr': case 'no': case 'th': m = Array.from({ length: 9 }, (_, i) => `<rect x="-40" y="${i * 26 + R(-4, 4)}" width="300" height="${R(9, 14)}" fill="${i % 2 ? c2 : '#000'}" opacity=".55" transform="rotate(${R(-14, -8)} 100 150)"/>`).join('') + `<circle cx="${R(50, 150)}" cy="${R(90, 150)}" r="${R(18, 30)}" fill="${ac}"/>`; break;
    case 'co': case 'an': case 'fm': m = Array.from({ length: 16 }, () => `<circle cx="${R(0, 200)}" cy="${R(0, 200)}" r="${R(6, 26)}" fill="${pick([c3, ac, '#fff'], r)}" opacity="${R(.5, .95)}"/>`).join(''); break;
    case 'do': m = Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j) => `<rect x="${14 + j * 36}" y="${14 + i * 33}" width="28" height="25" fill="${r() > .7 ? ac : c2}" opacity="${R(.4, .9)}"/>`).join('')).join(''); break;
    case 'ac': m = Array.from({ length: 5 }, () => `<polygon points="${R(0, 200)},${R(0, 60)} ${R(0, 200)},${R(80, 220)} ${R(0, 200)},${R(40, 160)}" fill="${pick([c3, ac, c2], r)}" opacity=".8"/>`).join(''); break;
    case 'mu': m = Array.from({ length: 18 }, (_, i) => `<line x1="100" y1="230" x2="${100 + Math.cos(Math.PI + i * Math.PI / 17) * 260}" y2="${230 + Math.sin(Math.PI + i * Math.PI / 17) * 260}" stroke="${i % 2 ? ac : c3}" stroke-width="${R(3, 9)}" opacity=".7"/>`).join(''); break;
    case 'gu': m = `<rect x="0" y="${R(90, 140)}" width="200" height="${R(20, 40)}" fill="${c2}"/><rect x="0" y="${R(150, 170)}" width="200" height="4" fill="${ac}"/>` + Array.from({ length: 12 }, () => `<rect x="${R(0, 200)}" y="${R(60, 190)}" width="2" height="${R(8, 30)}" fill="#000" opacity=".5"/>`).join(''); break;
    case 'fa': case 'hi': m = `<path d="M${R(40, 60)} 230 V120 A${R(40, 50)} ${R(40, 50)} 0 0 1 ${R(140, 160)} 120 V230Z" fill="${c2}" stroke="${ac}" stroke-width="3"/><circle cx="100" cy="${R(60, 90)}" r="${R(8, 16)}" fill="${ac}"/>`; break;
    case 'ex': m = Array.from({ length: 7 }, () => r() > .5 ? `<rect x="${R(0, 160)}" y="${R(0, 200)}" width="${R(10, 90)}" height="${R(10, 90)}" fill="${pick([ac, c3, '#fff', '#000'], r)}" opacity=".85" transform="rotate(${R(-30, 30)} 100 100)"/>` : `<circle cx="${R(0, 200)}" cy="${R(0, 220)}" r="${R(8, 50)}" fill="none" stroke="${pick([ac, '#fff'], r)}" stroke-width="${R(2, 8)}"/>`).join(''); break;
    default: m = `<rect x="${R(20, 40)}" y="${R(30, 50)}" width="${R(110, 150)}" height="${R(130, 170)}" fill="none" stroke="${ac}" stroke-width="${R(3, 7)}"/><rect x="${R(50, 90)}" y="${R(60, 100)}" width="${R(50, 90)}" height="${R(60, 110)}" fill="${c3}" opacity=".7"/>`;
  }
  const tl = wrap(title(f).toUpperCase(), 13).slice(0, 4); const fs = tl.length > 3 ? 17 : tl.length > 2 ? 19 : 22;
  const ty = 300 - 26 - tl.length * (fs + 2);
  const ff = `'${gd.f}','Big Shoulders Display',sans-serif`;
  return `<svg viewBox="0 0 200 300" role="img" aria-label="${esc(title(f))}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="${r() > .5 ? 1 : 0}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${l > 62 ? .0 : .65}"/></linearGradient></defs><rect width="200" height="300" fill="url(#${id})"/>${m}<rect width="200" height="300" fill="url(#${id}f)"/>${f.y < 1960 ? `<rect width="200" height="300" fill="#000" opacity=".08"/>` : ''}<text x="12" y="20" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="${ink}" opacity=".85" letter-spacing="1">${esc(String(f.y || ''))}${f.k === 's' ? ' · SÉRIE' : f.k === 'd' ? ' · DOC' : ''}</text>${tl.map((x, i) => `<text x="12" y="${ty + (i + 1) * (fs + 2)}" font-family="${ff}" font-size="${fs}" font-weight="${gd.w}" fill="${ink}">${esc(x)}</text>`).join('')}<text x="12" y="288" font-family="Inter,sans-serif" font-size="8.5" font-weight="600" fill="${ink}" opacity=".8">${esc((f.d[0] || '').toUpperCase().slice(0, 34))}</text></svg>`;
}

/* ---------- cartes ---------- */
function seenInfo(f) {
  const m = S.me?.map?.get(f.id); const st = S.state;
  return { seen: !!m || !!st.seen[f.id], r: m?.r || st.notes?.[f.id] || 0, wl: !!S.me?.wlset?.has(f.id) || !!st.wl[f.id], liked: m?.l };
}
function stars(r) { if (!r) return ''; const full = Math.floor(r), half = r % 1 >= .5; return '★'.repeat(full) + (half ? '½' : ''); }
let POSTERS = null; const posterUrl = id => { if (!window.CC_SITE) return null; POSTERS = POSTERS || ls.get('posters', {}); return POSTERS[id] || null; };
const NOPOSTER = new Set();
window.S = S;
window.ccPosterFound = (id, u) => { setPoster(id, u); document.querySelectorAll(`[data-need="${CSS.escape(id)}"]`).forEach(el => { const f = S.byId.get(id); el.removeAttribute('data-need'); el.innerHTML = `<img src="${esc(u)}" alt="${esc(f ? title(f) : '')}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`; }); };
window.ccPosterMissing = id => NOPOSTER.add(id);
function setPoster(id, u) { if (!u || !/^https:\/\/image\.tmdb\.org\//.test(u)) return; POSTERS = POSTERS || ls.get('posters', {}); if (POSTERS[id] !== u) { POSTERS[id] = u; ls.set('posters', POSTERS); } }
function posterHTML(f, big) { const u = posterUrl(f.id); return u ? `<img src="${esc(u)}" alt="${esc(title(f))}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">` : (window.CC_SITE && !NOPOSTER.has(f.id) ? `<div data-need="${esc(f.id)}" style="width:100%;height:100%">${poster(f, big)}</div>` : poster(f, big)); }
function card(f, extra = '') {
  const si = seenInfo(f);
  const b = si.seen ? `<span class="badge">${si.r ? stars(si.r) : 'Vu'}</span>` : si.wl ? '<span class="badge wl">À voir</span>' : '';
  return `<a class="card" href="#film-${esc(f.id)}" data-tilt><div class="po">${posterHTML(f)}</div>${b}<div class="ct">${tt(f)}</div><div class="cm">${esc(f.y || '')}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}</div>${extra}</a>`;
}
function rowOf(films, empty = '') { return films.length ? `<div class="row">${films.map(f => card(f)).join('')}</div>` : (empty ? `<div class="empty">${empty}</div>` : ''); }
document.addEventListener('pointermove', e => {
  const c = e.target.closest?.('[data-tilt] .po'); if (!c || matchMedia('(prefers-reduced-motion:reduce)').matches || e.pointerType !== 'mouse') return;
  const b = c.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
  c.style.transform = `perspective(600px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-6px) scale(1.04)`;
});
document.addEventListener('pointerout', e => { const c = e.target.closest?.('[data-tilt] .po'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });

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

const AIERR = { not_granted: window.CC_SITE ? "Le Critique n'est pas branché : ajoutez la clé ANTHROPIC_API_KEY dans Vercel (voir le guide)." : "Le Critique n'a pas été autorisé dans cette vue.", rate_limited: "Le Critique reprend son souffle (limite d'usage atteinte). Réessayez dans un moment.", session_expired: 'Reconnectez-vous à Claude pour continuer.', refused: "Le Critique a décliné cette demande. Reformulez-la.", invalid_json: "Réponse illisible, réessayez.", sampling_disabled: "Le Critique n'est pas disponible pour ce compte." };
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
      if (!window.JSZip) throw new Error('zip');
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
  if (S.db && S.uid) {
    for (let i = 0; i < chunks.length; i++) await S.db.doc('profiles/' + S.uid + '/chunks/c' + i).set(chunks[i]);
    await S.db.doc('profiles/' + S.uid).set(meta);
  }
  S.me = indexProfile(unpackProfile(meta, chunks));
}
async function loadMyProfile() {
  const loc = ls.get('me', null);
  if (S.db && S.uid) {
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
