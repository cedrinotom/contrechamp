/* Contrechamp — Soirée : « un film qui plaît à tout le monde ».
   1. Qui est là ? Chacun sur cet écran, ou chacun sur son téléphone (QR code, sans compte).
   2. Envies et no-go : plus de 2 500 étiquettes (genres, humeurs, 2 200 mots-clés TMDB traduits, décennies, pays, langues,
      durées, plateformes, classifications, personnes), avec recherche instantanée et navigation par familles.
   3. Calcul équitable sur cet appareil : les no-go sont strictement exclus ; une envie est satisfaite famille par famille ;
      le score protège la personne la moins satisfaite (pas de pourcentage inventé : on affiche « 2 envies sur 3 »).
   4. Vote : chacun balaie les propositions sur son téléphone (ou tape sur cet écran), puis révélation du film du soir.
   Données : fiches TMDB importées (data/cat), étiquettes traduites (etiquettes.tsv → data/cat/x/tags.json et ft.json). */

const SO = {
  vocab: null, vocabP: null, ft: null, ftP: null, prov: null, provP: null,
  people: [], cur: 0, phase: 'who', room: null, code: null, players: new Map(),
  cands: [], votes: {}, win: null, opts: { seen: true, plat: false }, out: null, me: null
};
const SO_FAMS = [
  ['hum', 'Humeurs'], ['gen', 'Genres'], ['genre', 'Sous-genres'], ['ton', 'Ambiances'], ['theme', 'Thèmes'], ['rel', 'Relations'],
  ['perso', 'Personnages'], ['crea', 'Surnaturel'], ['lieu', 'Lieux'], ['epoque', 'Époques'], ['dec', 'Décennies'], ['pays', 'Pays'],
  ['lang', 'Langues'], ['dur', 'Durée'], ['rep', 'Réputation'], ['plat', 'Plateformes'], ['pub', 'Public'], ['forme', 'Forme'], ['sens', 'Sensibilités'], ['pers', 'Personnes']
];
const SO_FAM = Object.fromEntries(SO_FAMS);
const soPause = () => new Promise(r => setTimeout(r, 0));

/* ---------- vocabulaire ---------- */
function soLoadVocab() {
  if (SO.vocabP) return SO.vocabP;
  return SO.vocabP = (async () => {
    const j = window.CC_SITE ? await fetch('data/cat/x/tags.json').then(r => r.ok ? r.json() : null).catch(() => null) : null;
    const T = []; const add = (id, l, f, n = 0, extra) => T.push({ id, l, f, n, k: norm(l), ...extra });
    Object.entries(MOODS).forEach(([k, v]) => add('m:' + k, v, 'hum'));
    Object.entries(GENRES).forEach(([k, v]) => add('g:' + k, v.n, 'gen'));
    if (j) {
      j.kw.forEach(([l, f, n], i) => add('k:' + i, l, f, n));
      j.sens.forEach(([l, ks], i) => add('s:' + i, l, 'sens', 0, { ks }));
      [['TP', 'Tous publics'], ['10', 'Déconseillé aux moins de 10 ans'], ['12', 'Déconseillé aux moins de 12 ans'], ['16', 'Déconseillé aux moins de 16 ans'], ['18', 'Interdit aux moins de 18 ans']].forEach(([c, l]) => add('a:' + c, l, 'pub'));
    }
    add('d:0', 'Avant 1930', 'dec'); for (let d = 1930; d <= 2020; d += 10) add('d:' + d, d === 2020 ? 'Années 2020' : 'Années ' + String(d).slice(2), 'dec');
    [['r:90', '1 h 30 maximum'], ['r:120', '2 h maximum'], ['r:150', 'Grande fresque (2 h 30 et plus)']].forEach(([id, l]) => add(id, l, 'dur'));
    [['q:cla', 'Grand classique'], ['q:gem', 'Pépite méconnue'], ['q:hit', 'Gros succès'], ['q:new', 'Sorti ces 3 dernières années'], ['q:top', 'Très bien noté']].forEach(([id, l]) => add(id, l, 'rep'));
    // pays et langues présents dans la base, avec leurs noms français
    const dn = (t, c) => { try { return new Intl.DisplayNames(['fr'], { type: t }).of(c); } catch { return c; } };
    const co = new Map(), la = new Map();
    for (const f of S.films) { if (!f.tm) continue; (f.co || []).forEach(c => co.set(c, (co.get(c) || 0) + 1)); if (f.la) la.set(f.la, (la.get(f.la) || 0) + 1); }
    [...co].filter(x => x[1] >= 5).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => add('c:' + c, COUNTRIES[c] || dn('region', c), 'pays', n));
    [...la].filter(x => x[1] >= 5).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => { const l = dn('language', c); if (l && l !== c) add('l:' + c, l.charAt(0).toUpperCase() + l.slice(1), 'lang', n); });
    PLATFORMS.forEach(p => add('p:' + p, p, 'plat'));
    SO.vocab = { T, byId: new Map(T.map(t => [t.id, t])), ok: !!j };
    return SO.vocab;
  })();
}
function soLoadFT() {
  if (SO.ftP) return SO.ftP;
  return SO.ftP = (async () => {
    const j = window.CC_SITE ? await fetch('data/cat/x/ft.json').then(r => r.ok ? r.json() : null).catch(() => null) : null;
    const M = new Map(); if (!j?.ft) return SO.ft = M;
    let i = 0;
    for (const [tm, s] of Object.entries(j.ft)) {
      if (++i % 4000 === 0) await soPause();
      const [ks, a] = s.split('|'); M.set(+tm, { k: new Set(ks ? ks.split('.').map(x => parseInt(x, 36)) : []), a: a || '' });
    }
    return SO.ft = M;
  })();
}
/* Plateformes (abonnement, France) : TMDB, données JustWatch. Noms ramenés à ceux de la liste PLATFORMS. */
const SO_PLAT = [[/netflix/i, 'Netflix'], [/canal/i, 'Canal+'], [/prime video/i, 'Prime Video'], [/disney/i, 'Disney+'], [/hbo max|^max/i, 'Max'], [/apple tv/i, 'Apple TV+'], [/paramount/i, 'Paramount+'], [/mubi/i, 'Mubi'], [/ocs/i, 'OCS'], [/arte/i, 'Arte'], [/france\.?tv/i, 'France.tv'], [/tf1/i, 'TF1+'], [/m6/i, 'M6+'], [/cinetek/i, 'LaCinetek'], [/universcin/i, 'UniversCiné'], [/filmo/i, 'Filmo'], [/crunchyroll/i, 'Crunchyroll'], [/^adn|anime digital/i, 'ADN']];
function soLoadProv() {
  if (SO.provP) return SO.provP;
  return SO.provP = (async () => {
    const j = window.CC_SITE ? await fetch('data/cat/prov.json').then(r => r.ok ? r.json() : null).catch(() => null) : null;
    const M = new Map(); if (j) for (const [tm, s] of Object.entries(j)) { const set = new Set(); String(s).split('|').forEach(n => { const p = SO_PLAT.find(([re]) => re.test(n)); if (p) set.add(p[1]); }); if (set.size) M.set(+tm, set); }
    return SO.prov = M;
  })();
}

/* ---------- correspondance film / étiquette ----------
   renvoie true, false, ou null quand l'information manque (null compte comme « non » pour une envie,
   et comme « risque » pour un no-go : le film est alors écarté) */
const SO_YEAR = new Date().getFullYear();
function soMatch(f, id) {
  const [t, v] = [id.slice(0, 1), id.slice(2)];
  switch (t) {
    case 'g': return f.g.includes(v);
    case 'm': return (f.m?.mo || []).includes(v);
    case 'k': { const e = SO.ft?.get(f.tm); return e ? e.k.has(+v) : null; }
    case 's': { const e = SO.ft?.get(f.tm); if (!e) return null; const s = SO.vocab.byId.get(id); return s.ks.some(k => e.k.has(k)); }
    case 'a': { const e = SO.ft?.get(f.tm); if (!e || !e.a) return null; return v === 'TP' ? (e.a === 'TP' || e.a === 'U') : e.a === v; }
    case 'd': return +v === 0 ? f.y < 1930 : f.y >= +v && f.y < +v + 10;
    case 'c': return (f.co || []).includes(v);
    case 'l': return f.la === v;
    case 'r': { const rt = f.rt || durOf(f); if (!rt) return null; return v === '150' ? rt >= 150 : rt <= +v; }
    case 'q': {
      const vc = f.vc || 0, vt = f.v || 0;
      if (v === 'cla') return vc >= 3000 && vt >= 7.6 && f.y <= SO_YEAR - 15;
      if (v === 'gem') return vt >= 7.0 && vc >= 40 && vc <= 900;
      if (v === 'hit') return vc >= 8000;
      if (v === 'new') return f.y >= SO_YEAR - 3;
      if (v === 'top') return vc >= 200 && vt >= 7.5;
      return false;
    }
    case 'p': { const p = SO.prov?.get(f.tm); return p ? p.has(v) : null; }
    case 'n': return f.d.includes(v) || f.c.includes(v);
  }
  return false;
}
function soLabel(id) { if (id.startsWith('n:')) return id.slice(2); return SO.vocab?.byId.get(id)?.l || id; }
function soFamOf(id) { if (id.startsWith('n:')) return 'pers'; return SO.vocab?.byId.get(id)?.f || 'theme'; }

/* ---------- calcul équitable ---------- */
async function soCompute(P) {
  await Promise.all([soLoadVocab(), soLoadFT(), soLoadProv(), loadCatalog()]);
  const nogo = [...new Set(P.flatMap(p => p.n))];
  const seen = new Set(); if (SO.opts.seen) { P.forEach(p => (p.seen || []).forEach(x => seen.add(x))); Object.keys(S.state.seen || {}).forEach(id => seen.add(id)); S.me?.map?.forEach((x, id) => seen.add(id)); (PARTY.guests || []).forEach(g => g.p?.map?.forEach((x, id) => seen.add(id))); }
  const platW = SO.opts.plat ? [...new Set(P.flatMap(p => p.w.filter(t => t.startsWith('p:'))))] : [];
  // envies regroupées par famille : il suffit d'une étiquette par famille pour la satisfaire
  const want = P.map(p => { const G = new Map(); p.w.forEach(id => { const fm = soFamOf(id); if (!G.has(fm)) G.set(fm, []); G.get(fm).push(id); }); return [...G.values()]; });
  let risky = 0; const R = [];
  const pool = S.films.filter(f => f.tm && f.k !== 's' && (f.p || posterUrl(f.id)) && !isNope(f.id));
  for (let i = 0; i < pool.length; i++) {
    if (i && i % 3000 === 0) await soPause();
    const f = pool[i];
    if (seen.has(f.id) || seen.has(f.tm)) continue;
    let out = false; for (const id of nogo) { const m = soMatch(f, id); if (m === true) { out = true; break; } if (m === null) { out = true; risky++; break; } }
    if (out) continue;
    if (platW.length && !platW.some(id => soMatch(f, id) === true)) continue;
    const per = want.map(G => { if (!G.length) return null; let ok = 0; const hit = []; for (const grp of G) { const h = grp.filter(id => soMatch(f, id) === true); if (h.length) { ok++; hit.push(...h); } } return { ok, of: G.length, hit }; });
    const sat = per.filter(Boolean).map(x => x.ok / x.of);
    const vc = f.vc || 0, vt = f.v || 0; const bay = (vt * vc + 6.4 * 250) / (vc + 250); const q = .7 * Math.max(0, Math.min(1, (bay - 5.6) / 2.6)) + .3 * Math.min(1, Math.log10(1 + vc) / 4);
    const s = sat.length ? .5 * Math.min(...sat) + .3 * sat.reduce((a, b) => a + b, 0) / sat.length + .2 * q : q;
    if (sat.length && Math.max(...sat) === 0) continue;
    R.push({ f, s, per, q });
  }
  R.sort((a, b) => b.s - a.s);
  // variété : pas deux films du même cinéaste, pas plus de trois du même genre principal
  const picks = [], dir = new Set(), gen = new Map();
  for (const x of R) {
    if (picks.length >= 9) break;
    const d = x.f.d[0]; const g = x.f.g[0] || '';
    if (d && dir.has(d)) continue; if ((gen.get(g) || 0) >= 3) continue;
    picks.push(x); if (d) dir.add(d); gen.set(g, (gen.get(g) || 0) + 1);
  }
  return { picks, total: R.length, risky, nogo: nogo.length };
}

/* ---------- styles propres à la Soirée ---------- */
function soStyle() {
  if ($('#soCss')) return;
  const s = document.createElement('style'); s.id = 'soCss';
  s.textContent = `
.so{display:grid;gap:22px}.so-steps{display:flex;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.so-steps span{padding:6px 12px;border-radius:999px;background:var(--veil);opacity:.55}.so-steps span[aria-current]{opacity:1;background:var(--acc);color:#15110e}
.so-who{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px}
.so-big{display:grid;gap:10px;align-content:start;padding:22px;border-radius:var(--r2);background:var(--veil);border:1px solid rgb(255 255 255/.06);text-align:left;cursor:pointer}
.so-big b{font-family:var(--fd);font-size:28px;font-weight:400;text-transform:uppercase;line-height:1}.so-big[aria-pressed=true]{outline:2px solid var(--acc)}
.so-ppl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.so-p{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 8px 0 14px;border-radius:999px;background:var(--veil);font-weight:600;cursor:pointer;border:0}
.so-p[aria-current=true]{background:var(--pearl,#f4f1eb);color:#101B29}.so-p small{opacity:.7;font-weight:500}.so-p .x{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:rgb(0 0 0/.12)}
.so-p.ph::before{content:'';width:8px;height:8px;border-radius:50%;background:#7ee0a6}
.tp{display:grid;gap:14px}.tp-mode{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:5px;border-radius:999px;background:var(--veil)}
.tp-mode button{min-height:46px;border:0;border-radius:999px;background:transparent;font-weight:700;cursor:pointer}
.tp-mode button[aria-pressed=true]{background:var(--pearl,#f4f1eb);color:#101B29}.tp-mode button[data-m=n][aria-pressed=true]{background:#e0475b;color:#fff}
.tp-q{position:relative}.tp-q input{width:100%;min-height:54px;font-size:17px;padding:0 18px;border-radius:16px}
.tp-sug{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.tp-sel{display:flex;flex-wrap:wrap;gap:8px;min-height:20px}.tp-sel:empty::before{content:attr(data-empty);opacity:.6;font-size:14px}
.tg{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgb(255 255 255/.1);background:rgb(255 255 255/.04);font-size:15px;cursor:pointer;color:inherit}
.tg small{opacity:.55;font-size:12px}.tg.w{background:var(--acc);color:#15110e;border-color:transparent}.tg.n{background:#e0475b;color:#fff;border-color:transparent}
.tg.w::before{content:'♥'}.tg.n::before{content:'⊘'}
.tp-fams{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px;-webkit-mask:linear-gradient(90deg,#000 92%,transparent)}.tp-fams::-webkit-scrollbar{display:none}
.tp-fams button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;border:0;background:transparent;font-weight:600;cursor:pointer;opacity:.7;color:inherit}
.tp-fams button[aria-pressed=true]{opacity:1;background:var(--veil)}
.tp-list{display:flex;flex-wrap:wrap;gap:8px}
.so-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,46%),1fr));gap:16px}
.so-c{display:grid;gap:10px;align-content:start;padding:10px;border-radius:var(--r2);background:var(--veil)}
.so-c .po{aspect-ratio:2/3;border-radius:12px;overflow:hidden;background:#111;display:block}.so-c .po img,.so-c .po svg{width:100%;height:100%;object-fit:cover;display:block}
.so-c h3{font-size:22px}.so-c ul{margin:0;padding:0;list-style:none;font-size:14px;display:grid;gap:3px}.so-c li b{font-weight:600}
.so-vt{display:flex;flex-wrap:wrap;gap:6px}
.so-win{display:grid;grid-template-columns:minmax(150px,260px) 1fr;gap:24px;align-items:center;padding:24px;border-radius:var(--r2);background:var(--veil)}
.so-win .po{aspect-ratio:2/3;border-radius:14px;overflow:hidden}.so-win .po img{width:100%;height:100%;object-fit:cover}
@media(max-width:640px){.so-win{grid-template-columns:1fr}.so-win .po{max-width:220px}}
.sw{position:relative;height:min(64vh,560px);max-width:400px;margin:0 auto;touch-action:pan-y}
.sw-card{position:absolute;inset:0;user-select:none;-webkit-user-select:none;touch-action:pan-y;border-radius:22px;overflow:hidden;background:#111;box-shadow:0 30px 60px -30px rgb(0 0 0/.8);transition:transform .32s var(--e),opacity .32s;will-change:transform}
.sw-card img{width:100%;height:100%;object-fit:cover;-webkit-user-drag:none;pointer-events:none}.sw-card .cap{position:absolute;inset:auto 0 0;padding:18px;background:linear-gradient(transparent,rgb(0 0 0/.85));color:#fff}
.sw-card .cap h3{font-size:26px}.sw-stamp{position:absolute;top:22px;padding:6px 14px;border:3px solid;border-radius:10px;font-weight:800;font-size:24px;opacity:0;transform:rotate(-12deg)}
.sw-stamp.y{left:18px;color:#7ee0a6}.sw-stamp.n{right:18px;color:#e0475b;transform:rotate(12deg)}
.sw-btns{display:flex;justify-content:center;gap:14px;margin-top:16px}.sw-btns button{width:68px;height:68px;border-radius:50%;border:0;font-size:28px;cursor:pointer}
.sw-btns .n{background:#e0475b;color:#fff}.sw-btns .m{background:var(--veil);width:56px;height:56px;align-self:center;font-size:20px;color:inherit}.sw-btns .y{background:#7ee0a6;color:#0b2a1b}
.so-qr{display:grid;grid-template-columns:150px 1fr;gap:18px;align-items:center;padding:18px;border-radius:var(--r2);background:var(--veil)}.so-qr .qr{background:#fff;border-radius:12px;padding:6px}
.so-code{font-family:var(--fd);font-size:54px;letter-spacing:.12em;line-height:1}
@media(max-width:520px){.so-qr{grid-template-columns:1fr}.so-qr .qr{max-width:180px}}`;
  document.head.append(s);
}

/* ---------- sélecteur d'étiquettes (écran principal et téléphones) ---------- */
function tagPicker(el, person, onChange) {
  const st = { m: 'w', fam: 'hum', more: 0, q: '' };
  const has = id => person.w.includes(id) ? 'w' : person.n.includes(id) ? 'n' : '';
  const toggle = id => {
    const cur = has(id);
    person.w = person.w.filter(x => x !== id); person.n = person.n.filter(x => x !== id);
    if (cur !== st.m) (st.m === 'w' ? person.w : person.n).push(id);
    onChange && onChange(); drawSel(); drawList(); drawSug();
  };
  const chip = t => { const c = has(t.id); return `<button class="tg ${c}" data-t="${esc(t.id)}" aria-pressed="${!!c}">${esc(t.l)}${t.n && !c ? ` <small>${t.n}</small>` : ''}</button>`; };
  el.innerHTML = `<div class="tp">
    <div class="tp-mode" role="group" aria-label="Type de choix"><button data-m="w" aria-pressed="true">♥ J'ai envie de…</button><button data-m="n" aria-pressed="false">⊘ Surtout pas…</button></div>
    <div class="tp-q"><input type="search" placeholder="Chercher : années 80, huis clos, Tarantino, Japon, chiens…" aria-label="Chercher une envie" autocomplete="off" enterkeyhint="search"><div class="tp-sug" aria-live="polite"></div></div>
    <div><div class="t-meta" style="margin-bottom:8px">Vos choix</div><div class="tp-sel" data-empty="Rien pour l'instant : touchez des étiquettes ci-dessous, ou cherchez."></div></div>
    <div class="tp-fams" role="tablist">${SO_FAMS.filter(([k]) => k !== 'pers').map(([k, l]) => `<button data-f="${k}" aria-pressed="${k === st.fam}">${l}</button>`).join('')}</div>
    <div class="tp-list"></div></div>`;
  const sel = $('.tp-sel', el), list = $('.tp-list', el), sug = $('.tp-sug', el), inp = $('input', el);
  const drawSel = () => { sel.innerHTML = [...person.w.map(id => `<button class="tg w" data-t="${esc(id)}" aria-label="Retirer ${esc(soLabel(id))}">${esc(soLabel(id))} ✕</button>`), ...person.n.map(id => `<button class="tg n" data-t="${esc(id)}" aria-label="Retirer ${esc(soLabel(id))}">${esc(soLabel(id))} ✕</button>`)].join(''); };
  const drawList = () => {
    const V = SO.vocab; if (!V) { list.innerHTML = '<span class="spin"></span>'; return; }
    const L = V.T.filter(t => t.f === st.fam); const n = 48 + st.more * 96;
    list.innerHTML = L.slice(0, n).map(chip).join('') + (L.length > n ? `<button class="tg" data-more>Voir plus (${L.length - n})</button>` : '') + (st.fam === 'sens' ? '<p class="t-ann" style="width:100%;margin-top:6px">Une sensibilité en no-go écarte aussi les films dont la fiche ne permet pas de vérifier ce point.</p>' : '') + (st.fam === 'plat' ? '<p class="t-ann" style="width:100%;margin-top:6px">Disponibilités en France par abonnement : TMDB, données JustWatch.</p>' : '');
  };
  const search = q => {
    const V = SO.vocab; const k = norm(q); if (!k || !V) return [];
    const R = []; for (const t of V.T) { const i = t.k.indexOf(k); if (i < 0) continue; const sc = (i === 0 ? 3 : t.k[i - 1] === ' ' ? 2 : 1) + Math.min(1, (t.n || 0) / 400) - t.k.length / 200; R.push([t, sc]); }
    R.sort((a, b) => b[1] - a[1]);
    const out = R.slice(0, 14).map(x => x[0]);
    // personnes (réalisation, interprétation) de la base
    if (k.length >= 3 && CAT.people) { let c = 0; for (const p of CAT.people.values()) { if (c >= 5) break; if (!/[RA]/.test(p.roles || '') || (p.cnt || 0) < 2) continue; if (p.k.startsWith(k) || p.k.includes(' ' + k)) { out.push({ id: 'n:' + p.n, l: p.n, f: 'pers', n: p.cnt }); c++; } } }
    return out;
  };
  const drawSug = () => { const R = st.q ? search(st.q) : []; sug.innerHTML = st.q ? (R.length ? R.map(t => chip(t).replace('</button>', ` <small>${esc(SO_FAM[t.f] || '')}</small></button>`)).join('') : '<span class="mut">Aucune étiquette ne correspond. Essayez un mot plus court.</span>') : ''; };
  el.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'); if (m) { st.m = m.dataset.m; $$('[data-m]', el).forEach(b => b.setAttribute('aria-pressed', b === m)); return; }
    const f = e.target.closest('[data-f]'); if (f) { st.fam = f.dataset.f; st.more = 0; $$('[data-f]', el).forEach(b => b.setAttribute('aria-pressed', b === f)); drawList(); return; }
    if (e.target.closest('[data-more]')) { st.more++; drawList(); return; }
    const t = e.target.closest('[data-t]'); if (!t) return;
    if (t.parentElement === sel) { const id = t.dataset.t; person.w = person.w.filter(x => x !== id); person.n = person.n.filter(x => x !== id); onChange && onChange(); drawSel(); drawList(); drawSug(); return; }
    toggle(t.dataset.t);
  });
  let deb; inp.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { st.q = inp.value.trim(); drawSug(); if (st.q.length >= 3 && !CAT.people) loadPeople().then(drawSug); }, 80); });
  drawSel(); drawList();
  soLoadVocab().then(() => { drawSel(); drawList(); drawSug(); });
}

/* ---------- écran principal ---------- */
function soireeMount(el) {
  soStyle(); SO.out = el;
  if (!SO.people.length) SO.people = [{ name: '', w: [], n: [] }];
  soLoadVocab(); loadCatalog();
  soDraw();
}
const soPlayersArr = () => [...SO.players.values()];
const soAll = () => [...SO.people.map((p, i) => ({ ...p, name: p.name || 'Personne ' + (i + 1), local: true })), ...soPlayersArr().filter(p => p.done || p.w.length || p.n.length)];
function soSteps(cur) { const L = [['who', 'Qui est là'], ['prefs', 'Envies et no-go'], ['res', 'Propositions'], ['win', 'Le film du soir']]; return `<div class="so-steps">${L.map(([k, l], i) => `<span ${k === cur ? 'aria-current="step"' : ''}>${i + 1}. ${l}</span>`).join('')}</div>`; }
function soDraw() {
  const el = SO.out; if (!el || !el.isConnected) return;
  if (SO.phase === 'res') return soDrawRes();
  if (SO.phase === 'win') return soDrawWin();
  const P = SO.people; const cur = P[SO.cur] || P[0];
  const ph = soPlayersArr();
  el.innerHTML = `<div class="so">${soSteps('prefs')}
   <div class="panel" style="display:grid;gap:16px">
    <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><h2 style="font-size:30px">Qui est là ?</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" id="soAdd">+ Quelqu'un sur cet écran</button><button class="btn ${SO.room ? 'ghost' : 'accent'} sm" id="soPh">${SO.room ? 'Code : ' + SO.code : '📱 Chacun sur son téléphone'}</button></div></div>
    <div class="so-ppl">${P.map((p, i) => `<button class="so-p" data-pi="${i}" aria-current="${i === SO.cur}">${esc(p.name || 'Personne ' + (i + 1))} <small>${p.w.length}♥ ${p.n.length}⊘</small>${P.length > 1 ? `<span class="x" data-px="${i}" role="button" aria-label="Retirer">✕</span>` : ''}</button>`).join('')}${ph.map(p => `<span class="so-p ph" title="Sur son téléphone">${esc(p.name)} <small>${p.done ? 'prêt·e' : 'choisit…'} ${p.w.length}♥ ${p.n.length}⊘</small></span>`).join('')}</div>
    <div id="soRoom"></div>
   </div>
   <div class="panel" style="display:grid;gap:14px"><div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:200px"><label class="f" for="soName">Prénom</label><input type="text" id="soName" maxlength="24" value="${esc(cur.name)}" placeholder="Personne ${SO.cur + 1}" autocomplete="off"></div>${P.length > 1 ? `<button class="btn ghost sm" id="soNext">Personne suivante →</button>` : ''}</div><div id="soTP"></div></div>
   <div class="panel" style="display:grid;gap:12px"><div class="chips"><button class="chip" id="soSeen" aria-pressed="${SO.opts.seen}">Écarter les films déjà vus</button><button class="chip" id="soPlat" aria-pressed="${SO.opts.plat}">Seulement sur les plateformes choisies</button></div>
    <button class="btn accent" id="soGo" style="min-height:58px;font-size:18px">Trouver nos films</button>
    <p class="t-ann">Le calcul se fait sur cet appareil. Les no-go sont des exclusions strictes. « Déjà vus » utilise ce que vous avez noté dans Contrechamp et, en local, les profils Letterboxd ajoutés plus bas, sans dire qui a vu quoi.</p></div></div>`;
  tagPicker($('#soTP', el), cur, () => { const b = $(`[data-pi="${SO.cur}"] small`, el); if (b) b.textContent = `${cur.w.length}♥ ${cur.n.length}⊘`; });
  $('#soName', el).oninput = e => { cur.name = e.target.value.trim(); const c = $(`[data-pi="${SO.cur}"]`, el); if (c && c.firstChild) c.firstChild.textContent = (cur.name || 'Personne ' + (SO.cur + 1)) + ' '; };
  $$('[data-pi]', el).forEach(b => b.onclick = e => { if (e.target.closest('[data-px]')) { SO.people.splice(+e.target.closest('[data-px]').dataset.px, 1); SO.cur = 0; return soDraw(); } SO.cur = +b.dataset.pi; soDraw(); });
  $('#soAdd', el).onclick = () => { if (SO.people.length >= 12) return; SO.people.push({ name: '', w: [], n: [] }); SO.cur = SO.people.length - 1; soDraw(); $('#soName')?.focus(); };
  const nx = $('#soNext', el); if (nx) nx.onclick = () => { SO.cur = (SO.cur + 1) % SO.people.length; soDraw(); };
  $('#soPh', el).onclick = () => soHost();
  $('#soSeen', el).onclick = e => { SO.opts.seen = !SO.opts.seen; e.target.setAttribute('aria-pressed', SO.opts.seen); };
  $('#soPlat', el).onclick = e => { SO.opts.plat = !SO.opts.plat; e.target.setAttribute('aria-pressed', SO.opts.plat); };
  $('#soGo', el).onclick = () => soRun();
  if (SO.room) soDrawRoom();
}
function soDrawRoom() {
  const r = $('#soRoom'); if (!r) return;
  const url = location.origin + location.pathname + '#soiree-' + SO.code;
  r.innerHTML = `<div class="so-qr"><div class="qr" id="soQR"></div><div><div class="t-meta">Sur chaque téléphone : scannez, ou ouvrez</div><div style="font-size:15px;word-break:break-all;margin:4px 0 10px"><b>${esc(location.host + '/#soiree-' + SO.code)}</b></div><div class="so-code">${esc(SO.code)}</div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost sm" id="soCopy">Copier le lien</button>${navigator.share ? '<button class="btn ghost sm" id="soShare">Partager</button>' : ''}</div><p class="t-ann" style="margin-top:8px">Chacun choisit ses envies en secret. Seuls les comptes (♥ et ⊘) s'affichent ici avant les résultats.</p></div></div>`;
  window.ccQR?.(url, $('#soQR')).catch(() => { $('#soQR').textContent = ''; });
  $('#soCopy').onclick = () => { navigator.clipboard?.writeText(url).then(() => toast('Lien copié')).catch(() => toast(url)); };
  const sh = $('#soShare'); if (sh) sh.onclick = () => navigator.share({ title: 'Contrechamp : soirée film', text: 'Rejoins la soirée, code ' + SO.code, url }).catch(() => { });
}
async function soHost() {
  if (SO.room) { soDrawRoom(); return; }
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
  const b = $('#soPh'); if (b) { b.disabled = true; b.innerHTML = '<span class="spin"></span> Ouverture du salon…'; }
  try {
    const R = await window.ccRoom.join('soiree-' + code, { host: true });
    SO.room = R; SO.code = code;
    const send = id => { const st = soState(); if (id) R.send(id, 'st', st); else R.emit('st', st); };
    R.on('join', ({ peer, data }) => { const pid = String(data?.pid || peer).slice(0, 40); const old = SO.players.get(pid); SO.players.set(pid, { ...(old || { w: [], n: [], seen: [], done: false, vote: {} }), pid, peer, name: String(data?.name || 'Invité').slice(0, 24) }); send(peer); soDraw(); });
    R.on('pr', ({ peer, data }) => { const p = [...SO.players.values()].find(x => x.peer === peer); if (!p || !data) return; const ok = id => typeof id === 'string' && id.length < 80; p.w = (data.w || []).filter(ok).slice(0, 80); p.n = (data.n || []).filter(ok).slice(0, 80); p.seen = (data.seen || []).filter(x => typeof x === 'number' || typeof x === 'string').slice(0, 5000); p.done = !!data.done; if (SO.phase !== 'res' && SO.phase !== 'win') soDraw(); });
    R.on('vo', ({ peer, data }) => { const p = [...SO.players.values()].find(x => x.peer === peer); if (!p || !data) return; p.vote = Object.fromEntries(Object.entries(data.v || {}).filter(([k, v]) => [0, 1, 2].includes(v)).slice(0, 12)); if (SO.phase === 'res') soDrawVotes(); });
    R.onStatus(s => { if (s === 'reconnexion') toast('Connexion du salon perdue, reconnexion…'); });
    SO.send = send; soDraw();
  } catch (e) { toast(e.message || 'Impossible d\'ouvrir le salon.'); if (b) { b.disabled = false; b.textContent = '📱 Chacun sur son téléphone'; } }
}
function soState() {
  if (SO.phase === 'res') return { ph: 'vote', c: SO.cands.map(x => ({ tm: x.f.tm, t: title(x.f), y: x.f.y, d: x.f.d[0] || '', p: x.f.p || '' })) };
  if (SO.phase === 'win' && SO.win) return { ph: 'win', w: { tm: SO.win.f.tm, t: title(SO.win.f), y: SO.win.f.y, p: SO.win.f.p || '', id: SO.win.f.id } };
  return { ph: 'prefs' };
}
async function soRun() {
  const P = soAll(); SO.used = null;
  if (!P.some(p => p.w.length || p.n.length)) { toast('Ajoutez au moins une envie ou un no-go.'); return; }
  const go = $('#soGo'); if (go) { go.disabled = true; go.innerHTML = '<span class="spin"></span> Recherche dans la base…'; }
  const r = await soCompute(P);
  SO.last = { P, ...r }; SO.cands = r.picks; SO.votes = {}; SO.players.forEach(p => p.vote = {});
  SO.phase = 'res'; soDraw(); SO.send && SO.send(); SO.out?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function soWhy(x, P) {
  return P.map((p, i) => { const r = x.per[i]; if (!r) return `<li><b>${esc(p.name)}</b> : aucune envie précise</li>`; const h = [...new Set(r.hit)].slice(0, 3).map(soLabel); return `<li><b>${esc(p.name)}</b> : ${r.ok}/${r.of} ${r.of > 1 ? 'envies' : 'envie'}${h.length ? ' · ' + esc(h.join(', ').toLowerCase()) : ''}</li>`; }).join('');
}
function soDrawRes() {
  const el = SO.out; const { P, picks, total, risky } = SO.last;
  if (!picks.length) {
    el.innerHTML = `<div class="so">${soSteps('res')}<div class="empty" style="display:block">Aucun film ne respecte tous les no-go réunis${risky ? ` (${plural(risky, 'film écarté')} faute d'informations suffisantes pour les vérifier)` : ''}. Retirez un no-go ou une plateforme.</div><button class="btn" id="soBack">← Modifier les choix</button></div>`;
    $('#soBack').onclick = () => { SO.phase = 'prefs'; soDraw(); SO.send && SO.send(); }; return;
  }
  el.innerHTML = `<div class="so">${soSteps('res')}
   <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:end"><div><h2 class="t-col">${plural(picks.length, 'proposition')}</h2><p class="mut" style="margin:6px 0 0">${total.toLocaleString('fr-FR')} films respectent tous les no-go${risky ? ` · ${risky.toLocaleString('fr-FR')} écartés faute de pouvoir vérifier un no-go` : ''}. Classement : la personne la moins comblée compte le plus.</p></div><button class="btn ghost sm" id="soBack">← Modifier les choix</button></div>
   <div class="so-res">${picks.map((x, k) => `<article class="so-c"><a class="po" href="#film-${esc(x.f.id)}" aria-label="Fiche de ${esc(title(x.f))}">${posterHTML(x.f)}</a><div><h3>${tt(x.f)}</h3><div class="t-meta seps" style="margin-top:4px"><span>${x.f.y}</span>${x.f.d[0] ? `<span>${esc(x.f.d[0])}</span>` : ''}${x.f.rt ? `<span>${rtLabel(x.f.rt)}</span>` : ''}</div></div><ul>${soWhy(x, P)}</ul><div class="t-meta" style="font-size:11px">Qui vote pour celui-ci ?</div><div class="so-vt" data-k="${k}">${SO.people.map((p, i) => `<button class="chip" data-v="${k}:${i}" aria-pressed="${SO.votes[i] === k}">${esc(p.name || 'Personne ' + (i + 1))}</button>`).join('')}</div><div class="t-ann" data-cnt="${k}"></div></article>`).join('')}</div>
   <div class="panel" style="display:grid;gap:10px"><div id="soVst" class="mut"></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn accent" id="soWin" style="min-height:54px">Révéler le film du soir</button><button class="btn ghost" id="soMore">Autres propositions</button></div><p class="t-ann">${SO.room ? 'Sur les téléphones, chacun balaie les affiches : ♥ oui, ~ pourquoi pas, ✕ non. ' : ''}Sur cet écran, touchez le prénom de chacun sous son film préféré.</p></div></div>`;
  $$('[data-v]', el).forEach(b => b.onclick = () => { const [k, i] = b.dataset.v.split(':').map(Number); SO.votes[i] = SO.votes[i] === k ? undefined : k; $$(`[data-v$=":${i}"]`, el).forEach(x => x.setAttribute('aria-pressed', SO.votes[i] === +x.dataset.v.split(':')[0])); soDrawVotes(); });
  $('#soBack').onclick = () => { SO.phase = 'prefs'; soDraw(); SO.send && SO.send(); };
  $('#soMore').onclick = async () => { const m = $('#soMore'); m.disabled = true; m.innerHTML = '<span class="spin"></span>'; SO.used = new Set([...(SO.used || []), ...picks.map(x => x.f.id)]); const R2 = await soComputeExcluding(P, SO.used); SO.last = { P, ...R2 }; SO.cands = R2.picks; SO.votes = {}; SO.players.forEach(p => p.vote = {}); soDraw(); SO.send && SO.send(); };
  $('#soWin').onclick = () => soReveal();
  soDrawVotes();
}
async function soComputeExcluding(P, used) {
  const save = S.state.nope; S.state.nope = { ...(save || {}) }; used.forEach(id => S.state.nope[id] = 1);
  try { return await soCompute(P); } finally { S.state.nope = save; }
}
function soTally() {
  const c = SO.cands.map(() => 0); const who = SO.cands.map(() => 0);
  Object.values(SO.votes).forEach(k => { if (k != null) { c[k] += 2; who[k]++; } });
  SO.players.forEach(p => SO.cands.forEach((x, k) => { const v = p.vote?.[x.f.tm]; if (v != null) { c[k] += v; if (v > 0) who[k]++; } }));
  return { c, who };
}
function soDrawVotes() {
  const { c } = soTally(); const el = SO.out; if (!el) return;
  SO.cands.forEach((x, k) => { const d = $(`[data-cnt="${k}"]`, el); if (d) d.textContent = c[k] ? `${c[k]} point${c[k] > 1 ? 's' : ''}` : ''; });
  const ph = soPlayersArr(); const voted = ph.filter(p => Object.keys(p.vote || {}).length >= SO.cands.length).length; const loc = Object.values(SO.votes).filter(v => v != null).length;
  const v = $('#soVst', el); if (v) v.textContent = `${loc}/${SO.people.length} sur cet écran${ph.length ? ` · ${voted}/${ph.length} téléphones ont tout balayé` : ''}`;
}
function soReveal() {
  const { c } = soTally(); const max = Math.max(...c);
  if (!max) { toast('Votez d\'abord'); return; }
  const W = SO.cands.map((x, k) => [x, c[k]]).filter(x => x[1] === max).sort((a, b) => b[0].s - a[0].s);
  SO.win = W[0][0]; SO.tie = W.length > 1; SO.max = max; SO.phase = 'win'; window.snd && snd('win'); soDraw(); SO.send && SO.send(); SO.out?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function soDrawWin() {
  const el = SO.out; const w = SO.win.f;
  el.innerHTML = `<div class="so">${soSteps('win')}<a class="so-win" href="#film-${esc(w.id)}" style="text-decoration:none;color:inherit"><div class="po">${posterHTML(w)}</div><div><div class="t-meta">${SO.tie ? 'Égalité départagée par l\'accord du groupe' : SO.max + ' points'}</div><h2 class="t-col" style="margin-top:8px;font-size:clamp(40px,7vw,86px)">${esc(title(w))}</h2><p class="mut" style="font-size:18px">${w.y}${w.d[0] ? ' · ' + esc(w.d[0]) : ''}</p><span class="btn" style="margin-top:14px">Voir la fiche et où le regarder</span></div></a><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" id="soAgain">Revoir les propositions</button><button class="btn ghost" id="soNew">Nouvelle soirée</button></div></div>`;
  $('#soAgain').onclick = () => { SO.phase = 'res'; soDraw(); SO.send && SO.send(); };
  $('#soNew').onclick = () => { SO.phase = 'prefs'; SO.cands = []; SO.votes = {}; SO.win = null; SO.people = [{ name: '', w: [], n: [] }]; SO.cur = 0; SO.players.forEach(p => { p.w = []; p.n = []; p.done = false; p.vote = {}; }); soDraw(); SO.send && SO.send(); };
}

/* ---------- téléphone d'un invité : #soiree-CODE ---------- */
async function viewSoireeJoin(code) {
  soStyle();
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const saved = ls.get('soJoin', null);
  setView(`<div class="wrap pt" style="max-width:640px"><div class="t-meta">Soirée · salon ${esc(c)}</div><h1 class="t-film" style="--fit:11vw;margin-top:8px">Ce soir, on regarde quoi ?</h1><div id="sj" style="margin-top:18px"></div></div>`, { col: '#b8432a' });
  const box = $('#sj');
  const ask = () => {
    box.innerHTML = `<div class="panel" style="display:grid;gap:12px"><label class="f" for="sjn">Votre prénom</label><input type="text" id="sjn" maxlength="24" autocomplete="nickname" value="${esc(saved?.code === c ? saved.name : ls.get('name', ''))}"><button class="btn accent" id="sjgo" style="min-height:54px">Rejoindre la soirée</button><p class="t-ann">Aucun compte. Vos envies ne sont envoyées qu'à l'écran principal de cette soirée.</p></div>`;
    $('#sjgo').onclick = () => go($('#sjn').value); $('#sjn').onkeydown = e => { if (e.key === 'Enter') $('#sjgo').click(); }; $('#sjn').focus();
  };
  const go = async name => {
    name = String(name || '').trim().slice(0, 24); if (!name) return toast('Indiquez un prénom.');
    ls.set('name', name); const pid = saved?.code === c && saved.pid ? saved.pid : 'p' + Math.random().toString(36).slice(2, 10);
    ls.set('soJoin', { code: c, name, pid, at: Date.now() });
    box.innerHTML = '<p><span class="spin"></span> Connexion à l\'écran principal…</p>';
    const me = SO.me = { name, pid, w: [], n: [], done: false, seenOK: false };
    let R; try { R = await window.ccRoom.join('soiree-' + c, {}); } catch (e) { box.innerHTML = `<div class="empty" style="display:block">${esc(e.message || 'Salon introuvable.')}</div><button class="btn" id="sjr" style="margin-top:12px">Réessayer</button>`; $('#sjr').onclick = ask; return; }
    R.presence({ pid, name });
    const push = () => { const seen = me.seenOK ? soMySeen() : []; R.emit('pr', { w: me.w, n: me.n, seen, done: me.done }); };
    let deb; const pushSoon = () => { clearTimeout(deb); deb = setTimeout(push, 400); };
    let phase = ''; let cards = []; const vote = {};
    const prefs = () => {
      box.innerHTML = `<div class="panel" style="display:grid;gap:14px"><div class="t-meta">Bonjour ${esc(name)}</div><div id="sjtp"></div><button class="chip" id="sjseen" aria-pressed="${me.seenOK}" style="justify-self:start">Écarter les films que j'ai vus</button><p class="t-ann" id="sjseenI" ${me.seenOK ? '' : 'hidden'}>Votre téléphone envoie à l'écran principal la liste des films vus que vous avez notés dans Contrechamp, uniquement pour les écarter. Elle n'est ni affichée ni conservée.</p><button class="btn accent" id="sjdone" style="min-height:56px;position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));z-index:5">${me.done ? 'C\'est envoyé ✓ (modifier reste possible)' : 'J\'ai fini'}</button></div>`;
      tagPicker($('#sjtp'), me, () => { me.done = false; $('#sjdone').textContent = 'J\'ai fini'; pushSoon(); });
      $('#sjseen').onclick = e => { me.seenOK = !me.seenOK; e.target.setAttribute('aria-pressed', me.seenOK); $('#sjseenI').hidden = !me.seenOK; pushSoon(); };
      $('#sjdone').onclick = () => { me.done = true; push(); $('#sjdone').textContent = 'C\'est envoyé ✓ (modifier reste possible)'; toast('Envoyé à l\'écran principal'); };
    };
    const swipe = () => {
      const left = cards.filter(x => vote[x.tm] == null);
      if (!left.length) { box.innerHTML = `<div class="panel" style="text-align:center;display:grid;gap:10px"><h2 style="font-size:30px">Merci ${esc(name)} !</h2><p class="mut">Vos votes sont partis. Le film du soir va s'afficher ici.</p><button class="btn ghost sm" id="sjre" style="justify-self:center">Revoir mes votes</button></div>`; $('#sjre').onclick = () => { Object.keys(vote).forEach(k => delete vote[k]); swipe(); }; return; }
      const x = left[0]; const n = cards.length - left.length + 1;
      box.innerHTML = `<div class="t-meta" style="text-align:center;margin-bottom:10px">${n}/${cards.length} · glissez à droite si ça vous tente</div><div class="sw"><div class="sw-card" id="swc">${x.p ? imgTag(TMI(x.p, 'w500'), x.t, true) : ''}<div class="sw-stamp y">OUI</div><div class="sw-stamp n">NON</div><div class="cap"><h3>${esc(x.t)}</h3><div style="opacity:.85">${x.y || ''}${x.d ? ' · ' + esc(x.d) : ''}</div></div></div></div><div class="sw-btns"><button class="n" data-sv="0" aria-label="Non">✕</button><button class="m" data-sv="1" aria-label="Pourquoi pas">~</button><button class="y" data-sv="2" aria-label="Oui">♥</button></div>`;
      const card = $('#swc'); const yS = $('.sw-stamp.y', card), nS = $('.sw-stamp.n', card);
      const done = v => { vote[x.tm] = v; R.emit('vo', { v: vote }); card.style.transform = `translateX(${v === 2 ? 130 : v === 0 ? -130 : 0}%) rotate(${v === 2 ? 18 : v === 0 ? -18 : 0}deg)${v === 1 ? ' translateY(-120%)' : ''}`; card.style.opacity = 0; navigator.vibrate?.(12); setTimeout(swipe, 260); };
      $$('[data-sv]', box).forEach(b => b.onclick = () => done(+b.dataset.sv));
      let x0 = null, dx = 0;
      card.addEventListener('pointerdown', e => { e.preventDefault(); x0 = e.clientX; dx = 0; card.style.transition = 'none'; card.setPointerCapture(e.pointerId); });
      card.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; yS.style.opacity = Math.max(0, dx / 120); nS.style.opacity = Math.max(0, -dx / 120); });
      const end = () => { if (x0 == null) return; x0 = null; card.style.transition = ''; if (dx > 90) done(2); else if (dx < -90) done(0); else { card.style.transform = ''; yS.style.opacity = nS.style.opacity = 0; } };
      card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end); card.addEventListener('dragstart', e => e.preventDefault());
    };
    const winS = w => { box.innerHTML = `<div class="so-win"><div class="po">${w.p ? imgTag(TMI(w.p, 'w500'), w.t, true) : ''}</div><div><div class="t-meta">Le film du soir</div><h2 class="t-col" style="margin-top:8px">${esc(w.t)}</h2><p class="mut">${w.y || ''}</p>${w.id && S.byId.has(w.id) ? `<a class="btn" href="#film-${esc(w.id)}" style="margin-top:10px">Voir la fiche</a>` : ''}</div></div>`; };
    R.on('st', ({ data }) => {
      if (!data) return;
      if (data.ph === 'prefs' && phase !== 'prefs') { phase = 'prefs'; prefs(); push(); }
      else if (data.ph === 'vote') { const key = (data.c || []).map(x => x.tm).join(','); if (phase !== 'vote:' + key) { phase = 'vote:' + key; cards = (data.c || []).slice(0, 12); Object.keys(vote).forEach(k => delete vote[k]); swipe(); scrollTo({ top: 0, behavior: 'smooth' }); navigator.vibrate?.(30); } }
      else if (data.ph === 'win' && data.w) { phase = 'win'; winS(data.w); scrollTo({ top: 0, behavior: 'smooth' }); navigator.vibrate?.([30, 60, 30]); }
    });
    R.onStatus(s => { if (s === 'reconnexion') toast('Connexion perdue, reconnexion…'); if (s === 'ok') { R.presence({ pid, name }); push(); } if (s === 'perdu') toast('Connexion perdue. Rechargez la page pour revenir.'); });
    soLoadVocab();
  };
  if (saved?.code === c && Date.now() - saved.at < 4 * 3600e3) go(saved.name); else ask();
}
/* films vus sur ce téléphone : identifiants Contrechamp et numéros TMDB, rien d'autre */
function soMySeen() {
  const out = new Set(Object.keys(S.state.seen || {}));
  S.me?.map?.forEach((x, id) => out.add(id));
  return [...out].slice(0, 5000);
}
