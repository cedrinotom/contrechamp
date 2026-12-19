/* Contrechamp — JOUER : moteur de jeu modulaire (machine à états), mini-jeux, modes, programmes, points, jokers, podium.
   Toutes les questions sont construites à partir de données réelles : catalogue (réalisateurs, interprètes, années, pays),
   textes éditoriaux de Contrechamp (jeux.json), banque de questions auditée (content.json) et, sur le site, images et synopsis TMDB. */

const LV = [
  { k: 1, t: 'Ciné du dimanche', d: 'Les films que tout le monde a vus.' },
  { k: 2, t: 'Pop-corn', d: 'Grand public, avec un peu de mémoire.' },
  { k: 3, t: 'Cinéphile', d: 'Pour celles et ceux qui fouillent.' },
  { k: 4, t: 'Premier rang', d: 'Les spécialistes, sans filet.' },
  { k: 0, t: 'Tout le monde joue', d: 'Un dosage pour les groupes mélangés : 35 % / 40 % / 20 % / 5 %.' }
];
const MIXW = [[1, .35], [2, .40], [3, .20], [4, .05]];
const PTS = l => l >= 4 ? 1000 : l === 3 ? 750 : 500;
const hasImg = () => !!(window.CC_SITE && S.tmdbOK);
let GB = null; // films des jeux : la base éditoriale, en priorité ceux dont la vraie affiche est connue
const gbase = () => { const n = S.films.length; if (GB && GB.n === n && GB.p === !!S.films[0]?.p) return GB.L; const B = S.films.filter(f => f.m && f.src === 'base'); const P = window.CC_SITE ? B.filter(f => f.p) : []; GB = { n, p: !!S.films[0]?.p, L: P.length >= 120 ? P : B }; return GB.L; };
function lvlPool(l, pred = () => true) {
  const B = gbase().filter(pred); const P = { 1: f => f.m.pop === 1, 2: f => f.m.pop <= 2, 3: f => f.m.pop >= 2 && f.m.pop <= 3, 4: f => f.m.pop >= 3 }[l] || (() => true);
  const L = B.filter(P); return L.length >= 6 ? L : B;
}
function drawLvl(G, r) { if (G.lvl) return Math.max(1, Math.min(4, G.lvl + (G.adapt || 0))); let x = r(), a = 0; for (const [l, w] of MIXW) { a += w; if (x < a) return l; } return 2; }
const seenKey = k => (S.state.gseen || []).includes(k);
function markSeen(k) { S.state.gseen = [k, ...(S.state.gseen || []).filter(x => x !== k)].slice(0, 600); }
function fresh(L, g, kf = x => x.id || x) { const n = L.filter(x => !seenKey(g + ':' + kf(x))); return n.length >= 3 ? n : L; }
/* Propositions plausibles : même époque et genre voisin, titres distincts */
function optsFor(f, r, n = 4) {
  const cand = gbase().filter(x => x !== f && norm(title(x)) !== norm(title(f)) && !x.d.some(d => f.d.includes(d)));
  const sc = x => (Math.abs(x.y - f.y) <= 12 ? 2 : 0) + x.g.filter(g => f.g.includes(g)).length + (x.k === f.k ? 1 : 0) + (Math.abs((x.m?.pop || 3) - (f.m?.pop || 3)) <= 1 ? 1 : 0) + r();
  const D = cand.map(x => [x, sc(x)]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);
  return shuffle([f, ...shuffle(D, r).slice(0, n - 1)], r);
}
const qcmOf = (f, r) => optsFor(f, r).map(x => ({ l: title(x), ok: x === f, f: x }));
const filmReveal = (f, extra = '') => ({ f, extra });

/* ---------- les mini-jeux ---------- */
const GAMES = [
  { id: 'malresume', t: 'Très mal résumé', d: 'Un résumé exact… mais terriblement mal dit. Retrouvez le film.', sk: 'Déduction, humour', dur: '5 min', pl: '1 à 12', th: 'r-paper', ok: () => !!S.jeux?.malresume?.length,
    gen(G, r, l) { const L = (S.jeux.malresume || []).map(x => ({ ...x, f: refFilm(x.f) })).filter(x => x.f && Math.abs(x.l - l) <= 1); const it = pick(fresh((L.length ? L : S.jeux.malresume.map(x => ({ ...x, f: refFilm(x.f) }))).filter(x => x.f), 'malresume', x => x.f.id), r);
      return { key: 'malresume:' + it.f.id, f: it.f, lvl: it.l, kind: l <= 1 ? 'qcm' : 'text', opts: qcmOf(it.f, r), alias: it.alias || [], lead: 'Quel film se cache derrière ce résumé ?', html: `<p class="t-q">« ${esc(it.t)} »</p>`, hints: [`Sorti en ${it.f.y}.`, `Réalisé par ${it.f.d[0]}.`] }; } },
  { id: 'accroche', t: 'L\'accroche', d: 'Une phrase, une situation, un dilemme : de quel film parle-t-on ?', sk: 'Reconnaissance, intuition', dur: '5 min', pl: '1 à 12', th: 'r-paper', ok: () => ACC.size > 10,
    gen(G, r, l) { const L = fresh(lvlPool(l, f => ACC.has(f.id)), 'accroche'); const f = pick(L, r);
      return { key: 'accroche:' + f.id, f, kind: l <= 2 ? 'qcm' : 'text', opts: qcmOf(f, r), lead: 'Quel film ?', html: `<p class="t-q">${esc(ACC.get(f.id))}</p>`, hints: [`${f.y} · ${f.g.map(g => GENRES[g].n).join(', ')}.`, `Réalisé par ${f.d[0]}.`] }; } },
  { id: 'casting', t: 'Le casting mystère', d: 'Trois interprètes réunis à l\'écran. Un seul film les rassemble.', sk: 'Mémoire des acteurs', dur: '5 min', pl: '1 à 12', th: '', ok: () => true,
    async gen(G, r, l) {
      const L = fresh(lvlPool(l, f => f.c.length >= 3), 'casting').filter(f => !gbase().some(x => x !== f && f.c.slice(0, 3).every(c => x.c.includes(c))));
      const f = pick(L, r); const cast = f.c.slice(0, 3); const Lt = await getLite(f);
      const ph = n => Lt?.cast?.find(c => norm(c.n) === norm(n))?.photo;
      return { key: 'casting:' + f.id, f, kind: l <= 2 ? 'qcm' : 'text', opts: qcmOf(f, r), lead: 'Quel film réunit ces trois interprètes ?', html: `<div class="faces">${cast.map((n, i) => `<div class="face" style="animation-delay:${i * .5}s"><div class="ph">${safeUrl(ph(n)) ? `<img src="${esc(ph(n))}" alt="">` : esc(n[0])}</div><b>${esc(n)}</b></div>`).join('')}</div>`, hints: [`${f.y}.`, `Réalisé par ${f.d[0]}.`] }; } },
  { id: 'indices', t: 'Cinq indices', d: 'Du plus vague au plus précis. Moins il en faut, plus ça rapporte.', sk: 'Déduction', dur: '6 min', pl: '1 à 12', th: '', ok: () => true, steps: true,
    gen(G, r, l) { const f = pick(fresh(lvlPool(l, f => f.m.mo.length && f.c.length && f.d.length), 'indices'), r);
      const C = [['Époque et origine', `${Math.floor(f.y / 10) * 10}s · ${f.co.map(c => COUNTRIES[c] || c).join(', ') || 'origine inconnue'}`], ['Ambiance', f.m.mo.map(k => MOODS[k]).join(', ')], ['Genre et durée', `${f.g.map(g => GENRES[g].n).join(', ')}${f.m.rt ? ' · environ ' + rtLabel(f.m.rt) : ''}${f.k !== 'f' ? ' · ' + KINDS[f.k] : ''}`], ['À l\'affiche', f.c[f.c.length > 1 ? 1 : 0]], [f.k === 's' ? 'Création' : 'Réalisation', f.d.join(', ')]];
      return { key: 'indices:' + f.id, f, kind: 'text', lead: 'Quel film ?', clues: C, html: '' }; } },
  { id: 'commun', t: 'Le point commun', d: 'Trois films. Qu\'est-ce qui les relie ?', sk: 'Logique, culture', dur: '5 min', pl: '1 à 12', th: '', ok: () => true,
    gen(G, r, l) {
      if (r() < .45 && S.jeux.communs?.length) { const c = pick(fresh(S.jeux.communs.filter(x => !x.obj || l >= 2), 'commun', x => norm(x.r)), r); const F = c.f.map(refFilm).filter(Boolean); if (F.length === 3) return { key: 'commun:' + norm(c.r), films: F, kind: 'text', lead: 'Quel est leur point commun ?', check: s => { const n = norm(s); return c.k.some(k => n.includes(k)) || matchText(s, [c.r]); }, answer: c.r, html: posters3(F), hints: c.obj ? ['C\'est une personne ou un studio.'] : ['C\'est un thème.'] }; }
      const P = [...people().values()].filter(p => p.dir.filter(f => f.m).length >= 3 && (l >= 3 || p.dir.some(f => f.m?.pop === 1)));
      const p = pick(fresh(P.map(p => p.s), 'commun').map(s => people().get(s)), r); const F = shuffle(p.dir.filter(f => f.m), r).slice(0, 3);
      return { key: 'commun:' + p.s, films: F, kind: l <= 1 ? 'qcm' : 'text', opts: shuffle([{ l: p.n, ok: true }, ...shuffle([...people().values()].filter(x => x !== p && x.dir.length >= 2 && !F.some(f => f.d.includes(x.n))), r).slice(0, 3).map(x => ({ l: x.n, ok: false }))], r), lead: 'Qui les a réalisés ?', check: s => answerPerson(s, p.n), answer: p.n, html: posters3(F), hints: [`Le cinéaste a ${plural(p.dir.length, 'œuvre')} au catalogue.`] };
    } },
  { id: 'quisuisje', t: 'Qui suis-je ?', d: 'Une filmographie se dévoile peu à peu. Trouvez la personne.', sk: 'Culture, déduction', dur: '5 min', pl: '1 à 12', th: '', ok: () => true, steps: true,
    gen(G, r, l) { const P = [...people().values()].filter(p => (p.dir.length + p.act.length) >= (l >= 3 ? 3 : 4)); const p = pick(fresh(P.map(x => x.s), 'quisuisje').map(s => people().get(s)), r);
      const all = [...new Set([...p.dir, ...p.act])].sort((a, b) => (a.m?.pop || 3) - (b.m?.pop || 3)).reverse();
      const C = [['Métier', p.dir.length && p.act.length ? 'Réalise et joue' : p.dir.length ? (p.dir.some(f => f.k === 's') ? 'Réalise ou crée' : 'Réalise') : 'Joue'], ['Années d\'activité au catalogue', `${Math.min(...all.map(f => f.y))} à ${Math.max(...all.map(f => f.y))}`], ...all.slice(0, 3).map((f, i) => ['Filmographie', `${title(f)} (${f.y})`])];
      return { key: 'quisuisje:' + p.s, person: p, kind: 'text', lead: 'Qui suis-je ?', clues: C, check: s => answerPerson(s, p.n), answer: p.n, html: '' }; } },
  { id: 'intrus', t: 'Le grand intrus', d: 'Trois films partagent quelque chose. Le quatrième, non.', sk: 'Logique', dur: '4 min', pl: '1 à 12', th: '', ok: () => true,
    gen(G, r, l) {
      const rules = [
        () => { const P = [...people().values()].filter(p => p.dir.filter(f => f.m).length >= 3); const p = pick(P, r); const F = shuffle(p.dir.filter(f => f.m), r).slice(0, 3); const x = pick(gbase().filter(f => !f.d.includes(p.n) && f.g.some(g => F[0].g.includes(g))), r); return { F, x, why: `Les trois autres sont de ${p.n}.` }; },
        () => { const d = pick([1950, 1960, 1970, 1980, 1990, 2000, 2010], r); const F = shuffle(lvlPool(l, f => f.y >= d && f.y < d + 10), r).slice(0, 3); const x = pick(lvlPool(l, f => Math.abs(f.y - (d + 5)) >= 20), r); return { F, x, why: `Les trois autres sont sortis dans les années ${String(d).slice(2)}, ${title(x)} en ${x.y}.` }; },
        () => { const c = pick(['FR', 'JP', 'IT', 'KR', 'US', 'GB'], r); const F = shuffle(lvlPool(l, f => f.co[0] === c), r).slice(0, 3); const x = pick(lvlPool(l, f => !f.co.includes(c)), r); return { F, x, why: `Les trois autres sont des productions ${({ FR: 'françaises', JP: 'japonaises', IT: 'italiennes', KR: 'coréennes', US: 'américaines', GB: 'britanniques' })[c]}.` }; },
        () => { const g = pick(['ho', 'we', 'an', 'sf', 'mu', 'co'], r); const F = shuffle(lvlPool(l, f => f.g[0] === g), r).slice(0, 3); const x = pick(lvlPool(l, f => !f.g.includes(g) && Math.abs(f.y - F[0].y) < 20), r); return { F, x, why: `Les trois autres relèvent du genre ${GENRES[g].n.toLowerCase()}.` }; }
      ];
      let R; for (let i = 0; i < 6; i++) { R = pick(rules, r)(); if (R.F.length === 3 && R.x && !R.F.includes(R.x)) break; }
      const all = shuffle([...R.F, R.x], r);
      return { key: 'intrus:' + R.x.id + ':' + R.F.map(f => f.id).join(','), f: R.x, kind: 'pick', films: all, lead: 'Lequel est l\'intrus ?', answer: title(R.x), why: R.why, html: '' };
    } },
  { id: 'avantapres', t: 'Avant / après', d: 'Remettez ces films dans l\'ordre de leur sortie.', sk: 'Chronologie', dur: '4 min', pl: '1 à 12', th: '', ok: () => true,
    gen(G, r, l) { const n = l >= 3 ? 5 : 4; const gap = l <= 1 ? 8 : l === 2 ? 4 : 2; let F = []; for (let t = 0; t < 40 && F.length < n; t++) { const f = pick(lvlPool(l), r); if (!F.includes(f) && F.every(x => Math.abs(x.y - f.y) >= gap)) F.push(f); }
      return { key: 'avantapres:' + F.map(f => f.id).sort().join(','), kind: 'order', films: shuffle(F, r), order: [...F].sort((a, b) => a.y - b.y), lead: 'Du plus ancien au plus récent', html: '' }; } },
  { id: 'quiajoue', t: 'Qui a joué avec qui ?', d: 'Un interprète, quatre noms : lequel a partagé l\'écran avec lui ?', sk: 'Mémoire des acteurs', dur: '4 min', pl: '1 à 12', th: '', ok: () => true,
    gen(G, r, l) {
      const P = [...people().values()].filter(p => p.act.length >= 2);
      for (let t = 0; t < 30; t++) {
        const a = pick(P, r); const co = new Map(); a.act.forEach(f => f.c.forEach(c => c !== a.n && co.set(c, f))); if (!co.size) continue;
        const [b, film] = pick([...co.entries()], r); const yrs = a.act.map(f => f.y); const cA = new Set(a.act.flatMap(f => f.co));
        const far = P.filter(p => !co.has(p.n) && p !== a && p.act.every(f => yrs.every(y => Math.abs(y - f.y) >= 25) && !f.co.some(c => cA.has(c))));
        if (far.length < 3) continue;
        return { key: 'quiajoue:' + a.s + ':' + slug(b), f: film, kind: 'qcm', lead: `Qui a joué aux côtés de ${a.n} ?`, opts: shuffle([{ l: b, ok: true }, ...shuffle(far, r).slice(0, 3).map(p => ({ l: p.n, ok: false }))], r), answer: b, why: `Ensemble dans ${title(film)} (${film.y}).`, html: `<p class="t-q">${esc(a.n)}</p>` };
      }
      return null;
    } },
  { id: 'infointox', t: 'Info ou intox', d: 'Vrai ou faux ? Chaque affirmation est vérifiable dans les fiches.', sk: 'Culture, intuition', dur: '4 min', pl: '1 à 12', th: '', ok: () => true,
    gen(G, r, l) { const f = pick(fresh(lvlPool(l, f => f.d.length && f.c.length), 'infointox'), r); const truth = r() < .5; const kind = pick(['dir', 'year', 'act', 'co'], r);
      let s, why;
      if (kind === 'dir') { const o = pick(gbase().filter(x => !x.d.some(d => f.d.includes(d)) && x.g.some(g => f.g.includes(g)) && Math.abs(x.y - f.y) < 15), r); const d = truth ? f.d[0] : o.d[0]; s = `${title(f)} a été réalisé par ${d}.`; why = `${title(f)} est ${f.d.length > 1 ? 'co-réalisé' : 'réalisé'} par ${f.d.join(' et ')}.`; }
      else if (kind === 'year') { const y = truth ? f.y : f.y + pick([-7, -5, 5, 7, 10], r); s = `${title(f)} est sorti en ${y}.`; why = `${title(f)} date de ${f.y}.`; }
      else if (kind === 'act') { let c = f.c[0]; if (!truth) { const far = [...people().values()].filter(p => p.act.length && !f.c.includes(p.n) && p.act.every(x => Math.abs(x.y - f.y) >= 30)); if (!far.length) return this.gen(G, r, l); c = pick(far, r).n; } s = `${c} joue dans ${title(f)}.`; why = `Au générique de ${title(f)} : ${f.c.slice(0, 3).join(', ')}.`; }
      else { const eu = f.co.some(c => REGIONS['Europe'].includes(c)), as = f.co.some(c => REGIONS['Asie'].includes(c)), am = f.co.some(c => ['US', 'CA', ...REGIONS['Amérique latine']].includes(c)); const far = [...(!eu ? ['FR', 'IT', 'DE', 'GB'] : []), ...(!as ? ['JP', 'KR'] : []), ...(!am && !eu ? ['US'] : [])]; if (!truth && !far.length) return this.gen(G, r, l); const c = truth ? f.co[0] : pick(far, r); s = `${title(f)} est une production ${({ FR: 'française', US: 'américaine', JP: 'japonaise', IT: 'italienne', GB: 'britannique', KR: 'sud-coréenne', DE: 'allemande', SU: 'soviétique', ES: 'espagnole', HK: 'hongkongaise', TW: 'taïwanaise', CN: 'chinoise', SE: 'suédoise', DK: 'danoise', IR: 'iranienne', MX: 'mexicaine', BR: 'brésilienne', IN: 'indienne', PL: 'polonaise', BE: 'belge', AU: 'australienne', CA: 'canadienne' })[c] || 'de ' + (COUNTRIES[c] || c)}.`; why = `Pays de production : ${f.co.map(c => COUNTRIES[c] || c).join(', ')}.`; if (!c) return this.gen(G, r, l); }
      return { key: 'infointox:' + f.id + ':' + kind, f, kind: 'tf', truth, lead: 'Info ou intox ?', html: `<p class="t-q">${esc(s)}</p>`, why }; } },
  { id: 'plan', t: 'Un plan suffit', d: 'Une seule image du film, qui se précise peu à peu.', sk: 'Mémoire visuelle', dur: '5 min', pl: '1 à 12', th: 'r-photo', ok: hasImg, img: true,
    async gen(G, r, l) { for (let t = 0; t < 6; t++) { const f = pick(fresh(lvlPool(l), 'plan'), r); const L = await getLite(f); if (L?.backdrops?.length >= 2) { const u = L.backdrops[1 + Math.floor(r() * (L.backdrops.length - 1))]; return { key: 'plan:' + f.id, f, kind: l <= 2 ? 'qcm' : 'text', opts: qcmOf(f, r), lead: 'De quel film vient ce plan ?', blur: true, html: `<div class="shot"><img src="${esc(u)}" alt="Image du film à deviner" style="filter:blur(18px);transform:scale(1.1)" data-blur></div>`, hints: ['L\'image se précise.', `Sorti en ${f.y}.`] }; } } return null; } },
  { id: 'detail', t: 'Le détail qui tue', d: 'Un fragment d\'image, très zoomé. Chaque indice recule la caméra.', sk: 'Mémoire visuelle, observation', dur: '5 min', pl: '1 à 12', th: 'r-photo', ok: hasImg, img: true,
    async gen(G, r, l) { for (let t = 0; t < 6; t++) { const f = pick(fresh(lvlPool(l), 'detail'), r); const L = await getLite(f); if (L?.backdrops?.length) { const u = pick(L.backdrops, r); const ox = 20 + Math.round(r() * 60), oy = 25 + Math.round(r() * 50); return { key: 'detail:' + f.id, f, kind: l <= 2 ? 'qcm' : 'text', opts: qcmOf(f, r), lead: 'Quel film ?', zoom: true, html: `<div class="shot"><img src="${esc(u)}" alt="Détail d'une image du film" style="transform-origin:${ox}% ${oy}%;transform:scale(5)" data-zoom></div>`, hints: ['La caméra recule.', 'Encore un peu.', `Réalisé par ${f.d[0]}.`] }; } } return null; } },
  { id: 'palette', t: 'La palette mystère', d: 'Six couleurs, un film. Puis la photographie se révèle.', sk: 'Mémoire visuelle, émotions', dur: '4 min', pl: '1 à 12', th: '', ok: () => S.films.filter(f => PAL_ED[f.id] || (ls.get('pals', {})[f.id])).length >= 6,
    gen(G, r, l) { const pals = ls.get('pals', {}); const L = fresh(S.films.filter(f => PAL_ED[f.id] || pals[f.id]), 'palette'); const f = pick(L, r); const p = palOf(f);
      return { key: 'palette:' + f.id, f, kind: 'qcm', opts: shuffle([f, ...shuffle(L.filter(x => x !== f), r).slice(0, 3)], r).map(x => ({ l: title(x), ok: x === f, f: x })), lead: 'À quel film appartient cette palette ?', html: `<div class="palette">${['deep', 'surf', 'dom', 'sec', 'acc', 'light'].map(k => `<i style="background:${p[k]}"></i>`).join('')}</div><p class="t-ann" style="margin-top:8px">${PAL_ED[f.id] ? 'Palette éditoriale' : 'Palette extraite des photographies'}</p>` }; } },
  { id: 'sanstitre', t: 'Le film sans son titre', d: 'Le vrai synopsis, noms et titre masqués.', sk: 'Reconnaissance', dur: '5 min', pl: '1 à 12', th: 'r-paper', ok: hasImg,
    async gen(G, r, l) { for (let t = 0; t < 6; t++) { const f = pick(fresh(lvlPool(l), 'sanstitre'), r); const L = await getLite(f); if (L?.resume && L.resume.length > 80) { let s = L.resume; const words = [...titleOpts(f), ...f.c, ...f.d, ...(L.cast || []).map(c => c.n), ...(L.cast || []).map(c => c.role).filter(x => x && x.length > 2)].flatMap(x => [x, ...String(x).split(/[\s/]+/).filter(w => w.length > 3 && /^[A-ZÀ-Ý]/.test(w))]); for (const w of words.sort((a, b) => b.length - a.length)) s = s.replace(new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g'), '▇▇▇'); return { key: 'sanstitre:' + f.id, f, kind: l <= 2 ? 'qcm' : 'text', opts: qcmOf(f, r), lead: 'Quel film ?', html: `<p class="t-syn" style="font-size:clamp(18px,1.8vw,24px);max-width:70ch">${esc(s)}</p><p class="t-ann">Synopsis : TMDB</p>`, hints: [`${f.y}.`, `Réalisé par ${f.d[0]}.`] }; } } return null; } },
  { id: 'pitch', t: 'Pitch impossible', d: 'Faites deviner le film sans prononcer les mots interdits.', sk: 'Créativité, rapidité', dur: '10 min', pl: '3 à 12', th: '', party: true, ok: () => !!S.jeux?.pitch?.length,
    gen(G, r) { const it = pick(fresh(S.jeux.pitch.map(x => ({ ...x, f: refFilm(x.f) })).filter(x => x.f), 'pitch', x => x.f.id), r); return { key: 'pitch:' + it.f.id, f: it.f, kind: 'party', secret: `<h2 class="t-col">${esc(title(it.f))}</h2><div class="forbid">${it.m.map(w => `<span>${esc(w)}</span>`).join('')}</div>`, lead: 'Un conteur fait deviner le film aux autres, sans les mots interdits.', secs: 60 }; } },
  { id: 'mime', t: 'Le mime', d: 'Sans un mot, faites deviner le film.', sk: 'Créativité', dur: '10 min', pl: '3 à 12', th: '', party: true, ok: () => !!S.jeux?.mime?.length,
    gen(G, r) { const it = pick(fresh(S.jeux.mime.map(x => ({ ...x, f: refFilm(x.f) })).filter(x => x.f), 'mime', x => x.f.id + ':' + slug(x.v)), r); return { key: 'mime:' + it.f.id + ':' + slug(it.v), f: it.f, kind: 'party', secret: `<h2 class="t-col">${esc(title(it.f))}</h2><p class="t-acc" style="margin-top:12px">${esc(it.v)}</p>`, lead: 'Un mimeur fait deviner le film, sans parler ni écrire.', secs: 60 }; } },
  { id: 'bluff', t: 'Le bluff du cinéphile', d: 'Un film rare. Un seul connaît le vrai synopsis. Les autres inventent.', sk: 'Bluff, connaissance des autres', dur: '10 min', pl: '3 à 10', th: '', party: true, ok: hasImg,
    async gen(G, r) { for (let t = 0; t < 6; t++) { const f = pick(fresh(gbase().filter(f => f.m.pop >= 3), 'bluff'), r); const L = await getLite(f); if (L?.resume?.length > 80) return { key: 'bluff:' + f.id, f, kind: 'party', bluff: true, secret: `<div class="t-meta">Le vrai synopsis (TMDB)</div><p class="t-syn" style="margin-top:10px">${esc(L.resume)}</p>`, lead: `<b>${esc(title(f))}</b> (${f.y}). Un joueur lit le vrai synopsis en secret ; chacun raconte une version, puis tout le monde vote pour la vraie.`, secs: 0 }; } return null; } },
  { id: 'qdlp', t: 'Qui dans la pièce ?', d: 'À trois, tout le monde désigne quelqu\'un. Aucune bonne réponse, beaucoup de révélations.', sk: 'Connaissance des autres', dur: '5 min', pl: '3 à 12', th: '', party: true, ok: () => !!S.jeux?.qdlp?.length,
    gen(G, r) { const q = pick(fresh(S.jeux.qdlp, 'qdlp', slug), r); return { key: 'qdlp:' + slug(q), kind: 'vote', lead: q, html: `<p class="t-q">${esc(q)}</p>` }; } },
  { id: 'proces', t: 'Le procès', d: 'Une accusation, une défense, une minute chacun. La salle tranche.', sk: 'Éloquence', dur: '8 min', pl: '3 à 12', th: '', party: true, ok: () => !!S.jeux?.proces?.length,
    gen(G, r) { const q = pick(fresh(S.jeux.proces, 'proces', slug), r); return { key: 'proces:' + slug(q), kind: 'proces', lead: q, html: `<p class="t-q">${esc(q)}</p>`, secs: 60 }; } },
  { id: 'choix', t: 'Choix impossible', d: 'Deux options, pas d\'échappatoire. Qui pense comme la majorité ?', sk: 'Connaissance des autres', dur: '5 min', pl: '2 à 12', th: '', party: true, ok: () => !!S.jeux?.dilemmes?.length,
    gen(G, r) { const useDuel = r() < .4 && S.jeux.duels?.length; const q = useDuel ? (() => { const d = pick(S.jeux.duels, r); return `${d[0]} ou ${d[1]} ?`; })() : pick(fresh(S.jeux.dilemmes, 'choix', slug), r); return { key: 'choix:' + slug(q), kind: 'choice', lead: 'Choix impossible', html: `<p class="t-q">${esc(q)}</p>` }; } },
  { id: 'culture', t: 'La grande culture', d: 'La banque de questions classiques, vérifiées, par niveau.', sk: 'Culture cinéma', dur: '5 min', pl: '1 à 12', th: '', ok: () => !!S.content?.quiz?.length,
    gen(G, r, l) { const Q = S.content.quiz.map((q, i) => ({ ...q, i })).filter(q => q.l === l || (l === 4 && q.l >= 3)); const q = pick(fresh(Q.map(x => x.i), 'culture').map(i => S.content.quiz[i] && { ...S.content.quiz[i], i }), r);
      const f = (q.q.match(/(?:«\s*)([^»]+?)(?:\s*»)/) || [])[1]; return { key: 'culture:' + q.i, lvl: q.l, kind: 'qcm', lead: q.th, html: `<p class="t-q">${esc(q.q)}</p>`, opts: shuffle(q.a.map((a, k) => ({ l: a, ok: k === 0 })), r), why: q.x, f: f ? findFilm(f) : null }; } },
  { id: 'derniere', t: 'La dernière bobine', d: 'La finale : questions éclair, points doublés, lumière dorée.', sk: 'Tout à la fois', dur: '3 min', pl: '1 à 12', th: 'r-gold', final: true, ok: () => true,
    async gen(G, r, l) { const pool = GAMES.filter(g => ['malresume', 'accroche', 'casting', 'intrus', 'infointox', 'culture', 'quiajoue', ...(hasImg() ? ['plan'] : [])].includes(g.id) && g.ok()); const g = pick(pool, r); const q = await g.gen(G, r, Math.min(4, l + 1)); if (!q) return null; return { ...q, kind: q.kind === 'text' ? 'qcm' : q.kind, opts: q.opts || (q.f ? qcmOf(q.f, r) : null), double: true, from: g.t }; } }
];
window.GAMES = GAMES;
function posters3(F) { return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,2vw,22px);max-width:720px">${F.map((f, i) => `<div class="po" style="animation:stg .6s var(--e) ${i * .15}s both">${posterHTML(f)}</div>`).join('')}</div>`; }
const gameById = id => GAMES.find(g => g.id === id);

/* ---------- programmes ---------- */
const PROGS = [
  { id: 'rapide', t: 'Partie rapide', d: '10 questions variées, environ 8 minutes.', rounds: () => [{ mix: ['malresume', 'accroche', 'casting', 'intrus', 'infointox', 'quiajoue', 'avantapres', ...(hasImg() ? ['plan', 'detail'] : ['palette'])], n: 10 }] },
  { id: 'grande-seance', t: 'La Grande Séance', d: 'La soirée complète : six manches et une finale.', rounds: () => [{ g: 'malresume', n: 3 }, { g: hasImg() ? 'plan' : 'casting', n: 3 }, { g: 'indices', n: 2 }, { g: 'intrus', n: 3 }, { g: 'avantapres', n: 2 }, { g: 'commun', n: 2 }, { g: 'derniere', n: 5 }] },
  { id: 'pop-corn', t: 'Soirée pop-corn', d: 'Accessible et rythmée, pour tous les publics.', lvl: 1, rounds: () => [{ g: 'accroche', n: 3 }, { g: 'casting', n: 3 }, { g: 'infointox', n: 4 }, { g: 'choix', n: 2 }, { g: 'derniere', n: 3 }] },
  { id: 'cine-club', t: 'Ciné-club', d: 'Pour cinéphiles : déduction, chronologie, culture.', lvl: 3, rounds: () => [{ g: 'quisuisje', n: 2 }, { g: 'commun', n: 3 }, { g: 'avantapres', n: 2 }, { g: 'culture', n: 4 }, { g: 'derniere', n: 4 }] },
  { id: 'apero', t: 'Apéro express', d: 'Un quart d\'heure, entre deux verres.', rounds: () => [{ g: 'infointox', n: 4 }, { g: 'qdlp', n: 2 }, { g: 'malresume', n: 3 }] },
  { id: 'party', t: 'Soirée créative', d: 'Pitchs, mimes, bluffs et procès : la scène est à vous.', party: true, rounds: () => [{ g: 'pitch', n: 3 }, { g: 'mime', n: 3 }, { g: 'qdlp', n: 2 }, ...(hasImg() ? [{ g: 'bluff', n: 2 }] : []), { g: 'proces', n: 1 }, { g: 'choix', n: 2 }] }
];

/* ---------- état de partie ---------- */
let G = null;
const JOK = { hint: ['Indice', 'Affiche un indice supplémentaire. Les points de la question sont réduits de moitié.'], fifty: ['50 / 50', 'Retire deux mauvaises propositions. Points réduits de moitié.'], double: ['Double', 'À annoncer avant de répondre : la question vaut le double. Rien n\'est retiré en cas d\'erreur.'], swap: ['Changer', 'Remplace la question par une autre du même jeu, sans pénalité.'], time: ['+15 s', 'Ajoute 15 secondes au chronomètre.'] };
function newGame(opt) {
  const seed = opt.seed ?? (Date.now() >>> 0);
  const rounds = opt.rounds.map(x => ({ ...x }));
  const players = (opt.players?.length ? opt.players : ['Vous']).map(n => ({ n: String(n).slice(0, 24), s: 0, ok: 0, tms: [], streak: 0, best: 0, cat: {}, jok: Object.fromEntries(Object.keys(JOK).map(k => [k, 1])) }));
  G = { v: 1, id: opt.id || 'perso', t: opt.t || 'Partie', seed, rounds, ri: 0, qi: 0, players, lvl: opt.lvl ?? 0, adapt: 0, timer: opt.timer ?? (players.length === 1), coop: !!opt.coop, teams: !!opt.teams, defi: !!opt.defi, log: [], st: 'intro', at: Date.now() };
  saveGame(); document.body.classList.add('ingame'); stage(); roundIntro();
}
function saveGame() { if (!G) return; const { q, tmr, ...rest } = G; ls.set('game', rest); }
const solo = () => G.players.length === 1;
const round = () => G.rounds[G.ri];
function totalQ() { return G.rounds.reduce((a, r) => a + r.n, 0); } function doneQ() { return G.rounds.slice(0, G.ri).reduce((a, r) => a + r.n, 0) + G.qi; }
function stage() {
  let el = $('#gstage'); if (!el) { el = document.createElement('div'); el.id = 'gstage'; el.className = 'gstage'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Partie en cours'); document.body.append(el); }
  el.innerHTML = `<div class="bar"><button class="btn ghost sm" id="gQuit" aria-label="Quitter la partie">✕</button><span id="gRound" class="t-meta"></span><span class="prog"><i id="gProg"></i></span><span class="grow"></span><span id="gPts" class="pts"></span><button class="btn ghost sm" id="gSnd" aria-label="Sons">${S.state.sound === false ? '🔇' : '🔊'}</button></div><div class="main" id="gMain" aria-live="polite"></div>`;
  $('#gQuit').onclick = () => { if (confirm('Quitter la partie ? Elle restera disponible dans « Continuer une partie ».')) endStage(); };
  $('#gSnd').onclick = () => { S.state.sound = S.state.sound === false; saveState(); $('#gSnd').textContent = S.state.sound === false ? '🔇' : '🔊'; };
  document.removeEventListener('keydown', gKeys); document.addEventListener('keydown', gKeys);
}
function endStage() { clearInterval(G?.tmr); $('#gstage')?.remove(); document.body.classList.remove('ingame'); document.removeEventListener('keydown', gKeys); applyDA(null); if (location.hash !== '#jouer') location.hash = 'jouer'; else { current = ''; route(); } }
function gKeys(e) { if (e.key === 'Escape' && $('#gstage') && !$('.dlg')) $('#gQuit').click(); if (/^[1-4]$/.test(e.key) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { const b = $$('#gMain .opt:not([disabled])')[+e.key - 1]; b && b.click(); } }
function setTheme(th, f) { const el = $('#gstage'); el.className = 'gstage ' + (th || ''); if (f && !th) applyPal(palOf(f)); }
function bar() { const R = round(); $('#gRound').textContent = R ? `Manche ${G.ri + 1} / ${G.rounds.length} · ${R.title || ''}` : 'Finale'; $('#gProg').style.width = (doneQ() / totalQ() * 100) + '%'; }

/* Sons sobres, désactivables */
let AC = null;
function snd(k) { if (S.state.sound === false) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); const f = { ok: [660, 880], ko: [220, 180], tick: [880, 880], reveal: [440, 660], win: [523, 784] }[k] || [440, 440]; o.type = 'sine'; o.frequency.setValueAtTime(f[0], AC.currentTime); o.frequency.linearRampToValueAtTime(f[1], AC.currentTime + .18); g.gain.setValueAtTime(.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(.07, AC.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .35); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + .4); } catch { } }

/* ---------- déroulé : annonce de manche → question → réponse → révélation → … → podium ---------- */
function roundIntro() {
  const R = round(); if (!R) return podium();
  const g = R.g ? gameById(R.g) : null; R.title = g ? g.t : 'Mélange';
  G.st = 'intro'; bar(); setTheme(g?.th || '', null); applyDA(null);
  $('#gPts').textContent = '';
  $('#gMain').innerHTML = `<div class="stg" style="text-align:center;max-width:760px;margin:0 auto"><div class="t-meta">Manche ${G.ri + 1}</div><h1 class="t-film" style="--fit:9vw;margin:16px 0">${esc(R.title)}</h1><p class="t-acc">${esc(g ? g.d : 'Un peu de tout : images, résumés, déductions, intrus.')}</p>
   ${g?.final ? '<p class="t-meta" style="margin-top:14px">Points doublés</p>' : ''}${g?.party ? '<p class="mut sm" style="margin-top:14px">Le meneur valide les réponses à l\'écran.</p>' : ''}<button class="btn accent" id="gGo" style="margin-top:28px;min-height:56px;padding:0 32px;font-size:17px">C'est parti</button></div>`;
  snd('reveal'); $('#gGo').focus(); $('#gGo').onclick = () => nextQ();
}
async function nextQ(swap) {
  const R = round(); if (!R) return podium();
  if (G.qi >= R.n) { G.ri++; G.qi = 0; saveGame(); return round() ? roundIntro() : podium(); }
  const r = rng(G.seed + G.ri * 977 + G.qi * 31 + (swap ? 7919 * swap : 0));
  const lvl = drawLvl(G, r);
  const g = R.g ? gameById(R.g) : gameById(pick(R.mix.filter(id => gameById(id)?.ok()), r));
  $('#gMain').innerHTML = '<div style="text-align:center"><span class="ld" style="transform:scale(1.6)"><i></i><i></i></span><p class="mut" style="margin-top:14px">La bobine se charge…</p></div>';
  let q = null; for (let t = 0; t < 4 && !q; t++) { try { q = await g.gen(G, t ? rng(G.seed + t * 13 + G.qi) : r, lvl); } catch (e) { console.warn(e); q = null; } }
  if (!q) { G.qi++; return nextQ(); }
  q.g = g; q.lvl = q.lvl || lvl; q.base = (g.final ? 2 : 1) * PTS(q.lvl); q.mult = 1; q.step = 0; q.t0 = Date.now(); q.secs = q.secs ?? (G.timer && !g.party ? (q.kind === 'order' ? 45 : q.kind === 'text' || g.steps ? 40 : 25) : 0);
  G.q = q; G.st = 'question'; markSeen(q.key); saveState(); bar(); setTheme(g.th, null);
  drawQ();
}
function avail() { const q = G.q; let p = q.base * q.mult; if (q.g.steps) p = Math.round(p * (1 - (q.step) * .18)); if (q.half) p = Math.round(p / 2); return Math.max(100, p); }
function drawQ() {
  const q = G.q; const g = q.g; $('#gPts').textContent = g.party || q.kind === 'vote' || q.kind === 'choice' ? '' : avail() + ' pts';
  const head = `<div class="t-meta" style="margin-bottom:12px">${esc(q.from ? q.from + ' · ' : '')}${esc(LV.find(x => x.k === q.lvl)?.t || '')} · question ${G.qi + 1} / ${round().n}</div><div class="mut" style="font-weight:600;margin-bottom:14px">${q.lead.startsWith('<b>') ? q.lead : esc(q.lead)}</div>`;
  let body = q.html || '';
  if (q.clues) body += `<div class="clues">${q.clues.slice(0, q.step + 1).map(([k, v]) => `<div class="clue"><small>${esc(k)}</small>${esc(v)}</div>`).join('')}</div>`;
  if (q.kind === 'pick') body += `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,44%),1fr));gap:14px;margin-top:8px">${q.films.map((f, i) => `<button class="opt" data-pick="${i}" style="padding:10px;display:grid;gap:8px"><div class="po">${posterHTML(f)}</div><span>${esc(title(f))} <span class="dim">(${f.y})</span></span></button>`).join('')}</div>`;
  if (q.kind === 'order') body += `<ol id="ord" class="board" style="list-style:none;padding:0;margin:0">${q.films.map((f, i) => `<li draggable="true" data-i="${i}" style="display:grid;grid-template-columns:40px 56px 1fr auto;align-items:center;gap:12px;background:var(--veil);border-radius:14px;padding:10px 14px;cursor:grab"><span class="n t-score" style="font-size:22px;color:var(--acc)">${i + 1}</span><div class="po" style="width:56px">${posterHTML(f)}</div><b>${esc(title(f))}</b><span style="display:flex;gap:4px"><button class="btn ghost icon sm" data-mv="-1" aria-label="Monter">↑</button><button class="btn ghost icon sm" data-mv="1" aria-label="Descendre">↓</button></span></li>`).join('')}</ol>`;
  const multi = !solo();
  let ans = '';
  if (g.party || ['vote', 'choice', 'proces', 'party'].includes(q.kind)) ans = partyUI(q);
  else if (multi) ans = `<div class="ansrow"><button class="btn accent" id="gReveal" style="min-height:56px">Révéler la réponse</button>${q.clues && q.step < q.clues.length - 1 ? '<button class="btn ghost" id="gNextClue" style="min-height:56px">Indice suivant</button>' : ''}${q.hints && q.step < q.hints.length ? '<button class="btn ghost" id="gHintM" style="min-height:56px">Indice</button>' : ''}</div>${q.kind === 'qcm' ? optsUI(q, true) : q.kind === 'tf' ? '<div class="opts" style="grid-template-columns:1fr 1fr"><div class="opt" style="text-align:center;font-family:var(--fd);font-size:26px;text-transform:uppercase">Info</div><div class="opt" style="text-align:center;font-family:var(--fd);font-size:26px;text-transform:uppercase">Intox</div></div>' : ''}`;
  else if (q.kind === 'qcm') ans = optsUI(q);
  else if (q.kind === 'tf') ans = `<div class="opts" style="grid-template-columns:1fr 1fr"><button class="opt" data-tf="1" style="min-height:120px;font-size:28px;text-align:center;font-family:var(--fd);text-transform:uppercase">Info</button><button class="opt" data-tf="0" style="min-height:120px;font-size:28px;text-align:center;font-family:var(--fd);text-transform:uppercase">Intox</button></div>`;
  else if (q.kind === 'text') ans = `<form class="ansrow" id="gF"><input id="gI" type="text" autocomplete="off" placeholder="${q.person ? 'Nom' : q.answer && !q.f ? 'Votre réponse' : 'Titre du film (VO ou français)'}" aria-label="Votre réponse"><button class="btn accent" style="min-height:58px">Valider</button>${q.clues && q.step < q.clues.length - 1 ? '<button type="button" class="btn ghost" id="gNextClue" style="min-height:58px">Indice suivant</button>' : ''}<button type="button" class="btn ghost" id="gGive" style="min-height:58px">Je ne sais pas</button></form>`;
  else if (q.kind === 'order') ans = `<div class="ansrow"><button class="btn accent" id="gOrd" style="min-height:56px">Valider l'ordre</button></div>`;
  const jok = !multi && !g.party && !['vote', 'choice', 'proces', 'party'].includes(q.kind) ? jokersUI(q) : '';
  const tm = q.secs && !g.party ? `<div class="timer" aria-hidden="true"><i id="gT"></i></div>` : '';
  $('#gMain').innerHTML = `<div class="stg">${head}${tm}${body}${ans}${jok}</div>`;
  wireQ(); startTimer();
  const inp = $('#gI'); if (inp) inp.focus(); else $('#gMain .opt, #gReveal')?.focus();
}
function optsUI(q, ro) { return `<div class="opts">${q.opts.map((o, i) => `<button class="opt" data-o="${i}" ${ro ? 'tabindex="-1"' : ''} ${o.gone ? 'disabled style="visibility:hidden"' : ''}><span class="dim" style="margin-right:10px">${i + 1}</span>${esc(o.l)}</button>`).join('')}</div>`; }
function jokersUI(q) { const P = G.players[0]; const can = { hint: !!(q.hints?.length || q.clues), fifty: q.kind === 'qcm' && !q.used50, double: !q.mult || q.mult === 1, swap: true, time: !!q.secs }; return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:24px;align-items:center"><span class="t-meta">Jokers</span>${Object.entries(JOK).map(([k, [n, d]]) => `<button class="joker" data-j="${k}" title="${esc(d)}" ${!P.jok[k] || !can[k] ? 'disabled' : ''}>${n}</button>`).join('')}</div><div id="gHint" class="clues"></div>`; }
function wireQ() {
  const q = G.q;
  $$('#gMain [data-o]').forEach(b => b.onclick = () => { if (!solo()) return; answer(q.opts[+b.dataset.o].ok, b); });
  $$('#gMain [data-tf]').forEach(b => b.onclick = () => answer((b.dataset.tf === '1') === q.truth, b));
  $$('#gMain [data-pick]').forEach(b => b.onclick = () => { if (!solo()) return; answer(q.films[+b.dataset.pick] === q.f, b); });
  const F = $('#gF'); if (F) F.onsubmit = e => { e.preventDefault(); const v = $('#gI').value.trim(); if (!v) return; const ok = q.check ? q.check(v) : answerFilm(v, q.f, q.alias || []); q.typed = v; if (!ok && q.clues && q.step < q.clues.length - 1) { $('#gI').value = ''; $('#gI').placeholder = 'Non… encore un essai ?'; snd('ko'); q.step++; drawQ(); return; } answer(ok); };
  $('#gGive') && ($('#gGive').onclick = () => answer(false));
  $('#gNextClue') && ($('#gNextClue').onclick = () => { q.step++; snd('tick'); drawQ(); });
  $('#gHintM') && ($('#gHintM').onclick = () => { const h = q.hints[q.step++]; $('#gHintM').insertAdjacentHTML('afterend', ''); $('#gMain .stg').insertAdjacentHTML('beforeend', `<div class="clue">${esc(h)}</div>`); visualHint(); if (q.step >= q.hints.length) $('#gHintM').remove(); });
  $('#gReveal') && ($('#gReveal').onclick = () => revealQ(null));
  $('#gOrd') && ($('#gOrd').onclick = () => { const ids = $$('#ord li').map(li => q.films[+li.dataset.i]); const good = ids.filter((f, i) => f === q.order[i]).length; q.orderGood = good; answer(good === ids.length, null, good / ids.length); });
  if (q.kind === 'order') wireOrder();
  $$('#gMain [data-j]').forEach(b => b.onclick = () => joker(b.dataset.j, b));
  wireParty();
  if (q.blur || q.zoom) visualProgress();
}
function wireOrder() {
  const ol = $('#ord'); let drag = null;
  const renum = () => $$('#ord li').forEach((li, i) => li.querySelector('.n').textContent = i + 1);
  $$('#ord li').forEach(li => {
    li.ondragstart = () => { drag = li; li.style.opacity = .4; }; li.ondragend = () => { li.style.opacity = 1; drag = null; renum(); };
    li.ondragover = e => { e.preventDefault(); if (!drag || drag === li) return; const b = li.getBoundingClientRect(); ol.insertBefore(drag, e.clientY < b.top + b.height / 2 ? li : li.nextSibling); };
    li.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const d = +b.dataset.mv; if (d < 0 && li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling); if (d > 0 && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li); renum(); b.focus(); });
  });
}
function visualProgress() { const q = G.q; if (!q.secs || !(q.blur || q.zoom)) return; }
function visualHint() { const q = G.q; const im = $('#gMain [data-blur]'); if (im) { const b = Math.max(0, 18 - q.step * 9); im.style.filter = `blur(${b}px)`; im.style.transform = b ? 'scale(1.1)' : 'none'; } const z = $('#gMain [data-zoom]'); if (z) z.style.transform = `scale(${Math.max(1, 5 - q.step * 1.6)})`; }
function joker(k, b) {
  const q = G.q; const P = G.players[0]; const [n, d] = JOK[k];
  dialog(`<h3 class="t-col" style="font-size:30px">Joker : ${esc(n)}</h3><p style="margin:12px 0 20px">${esc(d)}</p><p class="mut sm">Un seul par partie.</p><div style="display:flex;gap:10px"><button class="btn accent" id="jOk">Activer</button><button class="btn ghost" data-close>Annuler</button></div>`, dl => {
    $('#jOk').onclick = () => { dl.remove(); P.jok[k] = 0; b.disabled = true;
      if (k === 'hint') { q.half = true; if (q.clues && q.step < q.clues.length - 1) { q.step++; drawQ(); } else if (q.hints?.length) { $('#gHint').insertAdjacentHTML('beforeend', `<div class="clue">${esc(q.hints[Math.min(q.step, q.hints.length - 1)])}</div>`); q.step++; visualHint(); } }
      if (k === 'fifty') { q.half = true; q.used50 = true; let n = 0; q.opts.forEach(o => { if (!o.ok && n < 2) { o.gone = true; n++; } }); drawQ(); }
      if (k === 'double') { q.mult = 2; }
      if (k === 'swap') { clearInterval(G.tmr); G.q = null; nextQ((Date.now() % 97) + 1); return; }
      if (k === 'time') { q.secs += 15; }
      $('#gPts').textContent = avail() + ' pts'; snd('tick');
    };
  });
}
function startTimer() {
  clearInterval(G.tmr); const q = G.q; if (!q.secs || q.g.party) return; const t0 = Date.now();
  G.tmr = setInterval(() => { if (!G.q || G.q !== q) return clearInterval(G.tmr); const el = (Date.now() - t0) / 1000; const left = Math.max(0, q.secs - el); const bar = $('#gT'); if (bar) bar.style.width = (left / q.secs * 100) + '%';
    if ((q.blur || q.zoom) && el > q.secs * .35 && q.step === 0) { q.step = 1; visualHint(); } if ((q.blur || q.zoom) && el > q.secs * .7 && q.step === 1) { q.step = 2; visualHint(); }
    if (left <= 0) { clearInterval(G.tmr); answer(false, null, 0, true); } }, 100);
}
/* Points : base selon la difficulté, bonus de rapidité ≤ 100 (solo chronométré), bonus de série plafonné à 200. Jamais de points négatifs. */
function award(P, ok, frac = 1) {
  const q = G.q; let pts = 0, speed = 0, ser = 0;
  if (ok || frac > 0) {
    pts = Math.round(avail() * (ok ? 1 : frac * .6));
    if (ok && q.secs && solo()) { const el = (Date.now() - q.t0) / 1000; speed = Math.max(0, Math.round(100 * (1 - el / q.secs))); P.tms.push(el); }
    if (ok) { P.streak++; ser = Math.min(200, Math.max(0, (P.streak - 1) * 50)); P.ok++; P.best = Math.max(P.best, P.streak); P.cat[q.g.id] = (P.cat[q.g.id] || 0) + 1; } else P.streak = 0;
  } else P.streak = 0;
  const tot = pts + speed + ser; P.s += tot;
  G.log.push({ r: G.ri, q: G.qi, key: q.key, p: P.n, base: pts, speed, ser, tot });
  return { pts, speed, ser, tot };
}
function answer(ok, btn, frac = 0, timeout) {
  const q = G.q; if (!q || G.st !== 'question') return; G.st = 'answer'; clearInterval(G.tmr);
  if (q.kind === 'qcm' || q.kind === 'tf' || q.kind === 'pick') { $$('#gMain .opt').forEach(b => { b.disabled = true; const i = b.dataset.o ?? b.dataset.pick; const good = b.dataset.o != null ? q.opts[+i].ok : b.dataset.pick != null ? q.films[+i] === q.f : (b.dataset.tf === '1') === q.truth; if (good) b.classList.add('ok'); else if (b === btn) b.classList.add('ko'); else b.classList.add('dim'); }); }
  const P = G.players[0]; const A = award(P, ok, frac);
  if (G.lvl) { G.hist = [...(G.hist || []), ok].slice(-3); if (G.hist.length === 3 && G.hist.every(Boolean)) { G.adapt = Math.min(1, (G.adapt || 0) + 1); G.hist = []; } if (G.hist.slice(-2).length === 2 && G.hist.slice(-2).every(x => !x)) { G.adapt = Math.max(-1, (G.adapt || 0) - 1); G.hist = []; } }
  snd(ok ? 'ok' : 'ko');
  setTimeout(() => revealQ({ ok, A, timeout }), q.kind === 'text' || q.kind === 'order' ? 0 : 750);
}
function revealQ(res) {
  const q = G.q; G.st = 'reveal'; clearInterval(G.tmr); const f = q.f; if (f) applyPal(palOf(f)); snd('reveal');
  const multi = !solo() && !res;
  const ans = q.answer || (f ? title(f) : '');
  const art = f ? `<div class="flip"><div class="fi"><div class="face-f po">${posterHTML(f, 1)}</div><div class="face-b" aria-hidden="true"></div></div></div>` : q.films ? `<div style="display:flex;gap:8px">${q.films.slice(0, 3).map(x => `<div class="po" style="width:90px">${posterHTML(x)}</div>`).join('')}</div>` : '';
  const exp = q.why || (q.kind === 'order' ? q.order.map(x => `${title(x)} (${x.y})`).join(' → ') : '') || (f ? `${f.y} · ${f.d.join(', ')}${f.co.length ? ' · ' + f.co.map(c => COUNTRIES[c] || c).join(', ') : ''}` : '');
  const verdict = res ? (res.ok ? 'Bonne réponse' : res.timeout ? 'Temps écoulé' : q.kind === 'order' && q.orderGood ? `${q.orderGood} sur ${q.films.length} bien placés` : 'Raté') : 'La réponse';
  const pts = res && res.A.tot ? `<div class="t-score acc" style="font-size:44px;margin-top:10px">+${res.A.tot}</div><div class="t-ann">${res.A.pts} pts${res.A.speed ? ` + ${res.A.speed} rapidité` : ''}${res.A.ser ? ` + ${res.A.ser} série` : ''}${q.mult > 1 ? ' · joker Double' : ''}</div>` : '';
  const dispute = res && !res.ok && q.typed && q.kind === 'text' ? `<button class="btn ghost sm" id="gDisp" style="margin-top:12px">Cette réponse devrait être acceptée</button>` : '';
  $('#gMain').innerHTML = `<div class="reveal">${art}<div><div class="t-meta">${esc(verdict)}</div><div class="ok" style="margin:8px 0">${esc(ans)}</div>${q.typed && res && !res.ok ? `<p class="mut sm">Votre réponse : « ${esc(q.typed)} »</p>` : ''}<p class="mut">${esc(exp)}</p>${f && q.kind !== 'qcm' && q.g.id !== 'culture' && accroche(f) && q.g.id !== 'accroche' ? `<p class="t-acc" style="font-size:20px">${esc(accroche(f))}</p>` : ''}${pts}${dispute}
   ${multi ? `<div class="t-meta" style="margin:18px 0 8px">Qui a trouvé ? <span class="dim" style="text-transform:none;letter-spacing:0">(${avail()} pts chacun)</span></div><div class="who">${G.players.map((p, i) => `<button class="chip" data-w="${i}" aria-pressed="false">${esc(p.n)}</button>`).join('')}</div>` : ''}
   <div class="ansrow"><button class="btn accent" id="gNext" style="min-height:52px">${G.qi + 1 >= round().n && G.ri + 1 >= G.rounds.length ? 'Voir le podium' : 'Suivant'}</button>${f ? `<a class="btn ghost" href="#film-${esc(f.id)}" target="_blank" rel="noopener">Fiche du film ↗</a>` : ''}</div></div></div>`;
  $$('#gMain [data-w]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
  $('#gDisp') && ($('#gDisp').onclick = () => { const P = G.players[0]; const A = award(P, true); G.log.at(-1).note = 'réponse contestée acceptée'; S.state.disputes = [...(S.state.disputes || []), { k: q.key, a: q.typed, d: today() }].slice(-200); saveState(); if (S.db) S.db.doc('disputes/' + Date.now().toString(36)).set({ k: q.key, a: q.typed.slice(0, 120), d: today() }).catch(() => { }); $('#gDisp').outerHTML = `<p class="acc sm" style="margin-top:12px">Acceptée : +${A.tot} pts. Merci, la réponse est enregistrée pour améliorer la validation.</p>`; });
  $('#gNext').onclick = () => {
    if (multi) { $$('#gMain [data-w][aria-pressed=true]').forEach(b => award(G.players[+b.dataset.w], true)); G.players.forEach((p, i) => { if (!$(`#gMain [data-w="${i}"][aria-pressed=true]`)) p.streak = 0; }); }
    G.qi++; G.q = null; saveGame(); showScores(() => nextQ());
  };
  $('#gNext').focus();
}
/* Classement intermédiaire animé (plusieurs joueurs) */
function showScores(then) {
  if (solo() || G.qi < round().n) { if (!solo() && G.qi % 3 === 0) return board(then); return then(); }
  board(then);
}
function ranked() { return [...G.players].map((p, i) => ({ ...p, i, avg: p.tms.length ? p.tms.reduce((a, b) => a + b, 0) / p.tms.length : 999 })).sort((a, b) => b.s - a.s || b.ok - a.ok || a.avg - b.avg); }
function board(then) {
  const R = ranked(); $('#gPts').textContent = '';
  $('#gMain').innerHTML = `<div style="max-width:640px;margin:0 auto;width:100%"><div class="t-meta" style="margin-bottom:14px">${G.coop ? 'Score de l\'équipe' : 'Classement'}</div>${G.coop ? `<div class="t-score acc" style="font-size:80px">${G.players.reduce((a, p) => a + p.s, 0)}</div>` : `<div class="board">${R.map((p, k) => `<div style="animation:stg .5s var(--e) ${k * .08}s both"><span class="n">${k + 1}</span><span>${esc(p.n)}</span><span class="s">${p.s}</span></div>`).join('')}</div>`}<div class="ansrow"><button class="btn accent" id="gB">Continuer</button></div></div>`;
  $('#gB').focus(); $('#gB').onclick = then;
}

/* ---------- jeux de soirée (le meneur valide) ---------- */
function partyUI(q) {
  if (q.kind === 'party') return `<div class="secret" id="gSec"><p class="mut">${q.lead.startsWith('<b>') ? q.lead : esc(q.lead)}</p><p style="margin:14px 0">Passez l'écran au ${q.bluff ? 'lecteur' : 'joueur'} désigné, à l'abri des regards.</p><button class="btn accent" id="gShow">Afficher en secret</button></div>
   <div id="gPlay" hidden><div class="big-timer" id="gBig">${q.secs || ''}</div><div class="ansrow" style="justify-content:center">${q.secs ? '<button class="btn ghost" id="gStart">Lancer le chrono</button>' : ''}<button class="btn accent" id="gEnd">Terminé : attribuer les points</button></div></div>`;
  if (q.kind === 'vote') return `<div class="ansrow"><button class="btn ghost" id="g3">3, 2, 1… désignez !</button></div><div id="gV" hidden><div class="t-meta" style="margin:18px 0 8px">Qui a été le plus désigné ? (pour le plaisir : 0 point)</div><div class="who">${G.players.map((p, i) => `<button class="chip" data-v="${i}">${esc(p.n)}</button>`).join('')}</div></div><div class="ansrow"><button class="btn accent" id="gSkip">Suivant</button></div>`;
  if (q.kind === 'choice') return `<p class="mut" style="margin-top:10px">Chacun choisit en secret, puis révèle à trois. Touchez le choix de chaque joueur.</p><div class="board" style="margin-top:12px">${G.players.map((p, i) => `<div><span class="n">${i + 1}</span><span>${esc(p.n)}</span><span style="display:flex;gap:6px"><button class="chip" data-c="${i}:A" aria-pressed="false">A</button><button class="chip" data-c="${i}:B" aria-pressed="false">B</button></span></div>`).join('')}</div><div class="ansrow"><button class="btn accent" id="gChoice">Révéler la majorité</button></div>`;
  if (q.kind === 'proces') return `<p class="mut" style="margin-top:10px">${G.players.length >= 2 ? (() => { const r = rng(G.seed + G.qi); const s = shuffle(G.players.map(p => p.n), r); q.acc = s[0]; q.def = s[1]; return `Accusation : <b>${esc(s[0])}</b> · Défense : <b>${esc(s[1])}</b>. Une minute chacun, puis la salle vote.`; })() : 'Une minute pour l\'accusation, une pour la défense.'}</p><div class="big-timer" id="gBig">60</div><div class="ansrow" style="justify-content:center"><button class="btn ghost" id="gStart">Lancer le chrono</button></div><div class="t-meta" style="margin:18px 0 8px">Qui a gagné le procès ? (+500)</div><div class="who">${[q.acc, q.def].filter(Boolean).map(n => `<button class="chip" data-pw="${esc(n)}">${esc(n)}</button>`).join('')}<button class="chip" data-pw="">Match nul</button></div>`;
  return '';
}
function wireParty() {
  const q = G.q; if (!q) return;
  $('#gShow') && ($('#gShow').onclick = () => { $('#gSec').innerHTML = `${q.secret}<button class="btn ghost" id="gHide" style="margin-top:20px">J'ai mémorisé : cacher</button>`; $('#gHide').onclick = () => { $('#gSec').hidden = true; $('#gPlay').hidden = false; }; });
  let tm = null; $('#gStart') && ($('#gStart').onclick = () => { let s = q.secs || 60; clearInterval(tm); $('#gStart').disabled = true; tm = setInterval(() => { s--; $('#gBig') && ($('#gBig').textContent = s); if (s <= 5 && s > 0) snd('tick'); if (s <= 0) { clearInterval(tm); snd('ko'); } }, 1000); });
  $('#gEnd') && ($('#gEnd').onclick = () => { clearInterval(tm); partyAward(q); });
  $('#g3') && ($('#g3').onclick = () => { let n = 3; $('#g3').disabled = true; const t = setInterval(() => { $('#g3').textContent = n > 0 ? n + '…' : 'Désignez !'; snd('tick'); if (n-- <= 0) { clearInterval(t); $('#gV').hidden = false; } }, 700); });
  $$('[data-v]').forEach(b => b.onclick = () => { $$('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); G.log.push({ r: G.ri, q: G.qi, key: q.key, p: G.players[+b.dataset.v].n, tot: 0, note: 'le plus désigné' }); G.players[+b.dataset.v].designe = (G.players[+b.dataset.v].designe || 0) + 1; });
  $('#gSkip') && ($('#gSkip').onclick = () => { G.qi++; saveGame(); nextQ(); });
  $$('[data-c]').forEach(b => b.onclick = () => { const [i] = b.dataset.c.split(':'); $$(`[data-c^="${i}:"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#gChoice') && ($('#gChoice').onclick = () => { const v = $$('[data-c][aria-pressed=true]').map(b => b.dataset.c.split(':')); const a = v.filter(x => x[1] === 'A').length, bb = v.filter(x => x[1] === 'B').length; if (!v.length) return toast('Indiquez au moins un choix'); const maj = a === bb ? null : a > bb ? 'A' : 'B';
    v.forEach(([i, c]) => { if (maj && c === maj) { const P = G.players[+i]; P.s += 250; G.log.push({ r: G.ri, q: G.qi, key: q.key, p: P.n, base: 250, tot: 250, note: 'dans la majorité' }); } });
    $('#gChoice').outerHTML = `<div class="split" style="margin-top:16px"><div class="panel"><div class="t-score">${a}</div><div class="t-meta">A</div></div><div class="panel"><div class="t-score">${bb}</div><div class="t-meta">B</div></div></div><p class="mut">${maj ? 'La majorité a choisi ' + maj + ' : +250 pour chacun de ses membres.' : 'Égalité parfaite : personne ne marque.'}</p><button class="btn accent" id="gSkip2">Suivant</button>`; $('#gSkip2').onclick = () => { G.qi++; saveGame(); nextQ(); }; });
  $$('[data-pw]').forEach(b => b.onclick = () => { const n = b.dataset.pw; const P = G.players.find(p => p.n === n); if (P) { P.s += 500; G.log.push({ r: G.ri, q: G.qi, key: q.key, p: P.n, base: 500, tot: 500, note: 'procès gagné' }); } G.qi++; saveGame(); nextQ(); });
}
function partyAward(q) {
  $('#gMain').innerHTML = `<div class="reveal">${q.f ? `<div class="po">${posterHTML(q.f, 1)}</div>` : ''}<div><div class="t-meta">C'était</div><div class="ok">${esc(q.f ? title(q.f) : '')}</div><p class="mut">${q.f ? esc(q.f.y + ' · ' + q.f.d.join(', ')) : ''}</p>
   <div class="t-meta" style="margin:18px 0 8px">${q.bluff ? 'Qui a démasqué la vraie version ? (+500)' : 'Qui a trouvé ? (+500)'}</div><div class="who">${G.players.map((p, i) => `<button class="chip" data-w="${i}" aria-pressed="false">${esc(p.n)}</button>`).join('')}</div>
   <div class="t-meta" style="margin:18px 0 8px">${q.bluff ? 'Bluffeurs qui ont trompé au moins un joueur (+250)' : 'Le conteur ou mimeur, si quelqu\'un a trouvé (+250)'}</div><div class="who">${G.players.map((p, i) => `<button class="chip" data-t2="${i}" aria-pressed="false">${esc(p.n)}</button>`).join('')}</div>
   <div class="ansrow"><button class="btn accent" id="gNext">Suivant</button></div></div></div>`;
  $$('#gMain [data-w],#gMain [data-t2]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
  $('#gNext').onclick = () => { $$('#gMain [data-w][aria-pressed=true]').forEach(b => { const P = G.players[+b.dataset.w]; P.s += 500; P.ok++; G.log.push({ r: G.ri, q: G.qi, key: q.key, p: P.n, base: 500, tot: 500 }); }); $$('#gMain [data-t2][aria-pressed=true]').forEach(b => { const P = G.players[+b.dataset.t2]; P.s += 250; P.storyteller = (P.storyteller || 0) + 1; G.log.push({ r: G.ri, q: G.qi, key: q.key, p: P.n, base: 250, tot: 250, note: q.bluff ? 'bluff réussi' : 'conteur' }); }); G.qi++; saveGame(); showScores(() => nextQ()); };
}

/* ---------- podium, distinctions, départage, récapitulatif ---------- */
function podium() {
  clearInterval(G.tmr); G.st = 'end'; setTheme('r-gold'); bar(); $('#gProg').style.width = '100%'; $('#gPts').textContent = ''; snd('win');
  const R = ranked(); const tie = R.length > 1 && R[0].s === R[1].s && R[0].ok === R[1].ok && Math.abs(R[0].avg - R[1].avg) < .01;
  const vis = ['plan', 'detail', 'palette', 'casting'], cul = ['culture', 'quisuisje', 'commun', 'infointox'];
  const best = (fn, min = 1) => { const x = [...G.players].map(p => [p, fn(p)]).sort((a, b) => b[1] - a[1])[0]; return x && x[1] >= min ? x[0].n : null; };
  const D = [['Œil de lynx', best(p => vis.reduce((a, k) => a + (p.cat[k] || 0), 0)), 'le plus de bonnes réponses visuelles'], ['Encyclopédie', best(p => cul.reduce((a, k) => a + (p.cat[k] || 0), 0)), 'le plus de bonnes réponses de culture'], ['Sur sa lancée', best(p => p.best, 3), 'la plus longue série'], ['Conteur', best(p => p.storyteller || 0), 'le plus de pitchs, mimes ou bluffs réussis'], ['Éclair', solo() ? null : best(p => p.tms.length ? 100 - p.tms.reduce((a, b) => a + b, 0) / p.tms.length : 0, 1), 'réponses les plus rapides']].filter(x => x[1]);
  const top = R.slice(0, 3); const order = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : top; const H = { 0: 190, 1: 140, 2: 100 };
  if (G.defi) { S.state.defi = S.state.defi || {}; S.state.defi[today()] = G.players[0].s; saveState(); }
  ls.set('game', null);
  const recap = `Contrechamp · ${G.t}\n` + R.map((p, k) => `${k + 1}. ${p.n} : ${p.s} pts (${p.ok} bonnes réponses)`).join('\n') + (D.length ? '\n' + D.map(d => `${d[0]} : ${d[1]}`).join(' · ') : '');
  $('#gMain').innerHTML = `<div style="text-align:center;max-width:900px;margin:0 auto;width:100%"><div class="t-meta">Fin de partie · ${esc(G.t)}</div>
   ${solo() ? `<div class="t-score acc" style="font-size:clamp(80px,14vw,160px);margin-top:20px">${R[0].s}</div><p class="t-acc">${R[0].ok} bonnes réponses sur ${totalQ()}${G.defi ? ' · défi du jour enregistré' : ''}</p>` : `<h1 class="t-film" style="--fit:7vw;margin:14px 0">${tie ? 'Égalité !' : esc(R[0].n)}</h1>
   <div class="podium">${order.map(p => { const k = R.indexOf(p); return `<div><b style="display:block;margin-bottom:8px">${esc(p.n)}</b><div class="t-ann" style="margin-bottom:6px">${p.s} pts</div><div class="blk" style="height:${H[k]}px;animation-delay:${(2 - k) * .25}s">${k + 1}</div></div>`; }).join('')}</div>
   ${R.length > 3 ? `<div class="board" style="max-width:520px;margin:0 auto">${R.slice(3).map((p, k) => `<div><span class="n">${k + 4}</span><span>${esc(p.n)}</span><span class="s">${p.s}</span></div>`).join('')}</div>` : ''}`}
   ${tie ? `<div class="panel" style="margin-top:18px"><p style="margin:0 0 10px"><b>Départage</b> : à égalité de points, de bonnes réponses et de rapidité.</p><button class="btn accent" id="gTie">Question de départage</button><div id="gTieOut"></div></div>` : ''}
   ${D.length ? `<div class="chips" style="justify-content:center;margin-top:24px">${D.map(([t, n, d]) => `<span class="tag" style="padding:10px 16px" title="${esc(d)}"><b>${esc(t)}</b>&nbsp;· ${esc(n)}</span>`).join('')}</div>` : ''}
   <div class="ansrow" style="justify-content:center;margin-top:28px"><button class="btn accent" id="gAgain">Rejouer</button><button class="btn ghost" id="gShare">Partager le récapitulatif</button><button class="btn ghost" id="gLog">Détail des points</button><button class="btn ghost" id="gOut">Retour aux jeux</button></div><div id="gLogOut" class="board" style="margin-top:18px;text-align:left"></div></div>`;
  const opts = { id: G.id, t: G.t, rounds: G.rounds.map(({ title, ...r }) => r), players: G.players.map(p => p.n), lvl: G.lvl, timer: G.timer, coop: G.coop, defi: false };
  $('#gAgain').onclick = () => newGame(opts); $('#gOut').onclick = endStage;
  $('#gShare').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Contrechamp', text: recap }); else { await navigator.clipboard.writeText(recap); toast('Récapitulatif copié'); } } catch { } };
  $('#gLog').onclick = () => { $('#gLogOut').innerHTML = G.log.filter(l => l.tot || l.note).map(l => `<div style="grid-template-columns:1fr auto"><span class="sm">Manche ${l.r + 1}, q. ${l.q + 1} · ${esc(l.p)}${l.note ? ' · ' + esc(l.note) : ''}<br><span class="dim">${l.base || 0}${l.speed ? ' + ' + l.speed + ' rapidité' : ''}${l.ser ? ' + ' + l.ser + ' série' : ''}</span></span><span class="s">+${l.tot}</span></div>`).join('') || '<p class="mut">Aucun point marqué.</p>'; };
  $('#gTie') && ($('#gTie').onclick = () => { const f = pick(gbase().filter(f => f.m.pop <= 2)); $('#gTieOut').innerHTML = `<p style="margin:14px 0">En quelle année est sorti <b>${esc(title(f))}</b> ? Chacun annonce une année ; le plus proche l'emporte.</p><button class="btn ghost" id="gTieR">Révéler</button>`; $('#gTieR').onclick = () => { $('#gTieR').outerHTML = `<p class="t-score acc">${f.y}</p>`; }; });
}

/* ---------- page JOUER : 1. comment on joue → 2. à quoi → 3. c'est parti ---------- */
const JX = { mode: ls.get('jmode', 'screen') };
function gameCard(g) {
  const f = gameFilm(g);
  return `<button class="jx-g" data-play="${g.id}"><span class="jx-im po">${f ? posterHTML(f) : ''}</span><span class="jx-tx"><b>${esc(g.t)}</b><span>${esc(g.d)}</span><small>${esc(g.dur)} · ${esc(g.pl)} joueurs${g.party ? ' · jeu de scène' : ''}</small></span></button>`;
}
function gameFilm(g) { const L = { plan: 'lawrence-of-arabia-1962', detail: 'in-the-mood-for-love-2000', palette: 'the-grand-budapest-hotel-2014', casting: 'pulp-fiction-1994', mime: 'singin-in-the-rain-1952', pitch: 'jaws-1975', derniere: 'cinema-paradiso-1988', intrus: 'vertigo-1958', quiajoue: 'heat-1995', quisuisje: 'citizen-kane-1941', commun: 'spirited-away-2001', indices: 'the-third-man-1949', infointox: 'the-truman-show-1998', avantapres: 'back-to-the-future-1985', bluff: 'the-prestige-2006', qdlp: 'the-breakfast-club-1985', proces: '12-angry-men-1957', choix: 'the-matrix-1999', culture: 'citizen-kane-1941', malresume: 'titanic-1997', accroche: 'alien-1979', sanstitre: 'rashomon-1950' }; return S.byId.get(L[g.id]) || S.films.find(f => f.cn && (f.p || posterUrl(f.id))) || S.films[0]; }
function viewJouer() {
  const saved = ls.get('game', null); const defiDone = S.state.defi?.[today()];
  const M = [['solo', 'Seul·e', 'Défi du jour, quiz, parties rapides. La difficulté s\'adapte à vous.'], ['screen', 'Ensemble, sur cet écran', 'Une télé ou un ordinateur pour tous : on joue à tour de rôle, ou en équipes.'], ['phones', 'Chacun sur son téléphone', 'L\'écran principal affiche un QR code ; chacun répond en secret sur son téléphone.']];
  setView(`<div class="wrap pt jx">
   <div class="jx-top"><div><div class="t-meta">Jouer</div><h1 class="t-film" style="--fit:8vw;margin-top:8px">À vous de jouer.</h1></div>
    <form class="jx-join" id="jxJ" autocomplete="off"><label for="jxC">Un code reçu ?</label><div><input id="jxC" maxlength="4" placeholder="ABCD" aria-label="Code de la partie" autocapitalize="characters"><button class="btn sm">Rejoindre</button></div></form></div>
   ${saved ? '<div class="panel jx-cont"><span>Une partie est en cours sur cet appareil.</span><button class="btn accent sm" id="jCont">Reprendre</button></div>' : ''}
   <section class="jx-step"><h2><i>1</i> Comment jouez-vous ?</h2><div class="jx-modes">${M.map(([k, t, d]) => `<button class="jx-m" data-mode="${k}" aria-pressed="${JX.mode === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></section>
   <section class="jx-step"><h2><i>2</i> À quoi ?</h2><div id="jxList"></div></section>
  </div>`, { col: '#2a3f6b' });
  const draw = () => {
    const el = $('#jxList'); const m = JX.mode;
    const avail = GAMES.filter(g => g.ok());
    if (m === 'phones') {
      el.innerHTML = `<div class="jx-ph"><ol class="jx-how"><li>Cet écran ouvre un salon et affiche un <b>QR code</b>.</li><li>Chacun le scanne : pas d'application, pas de compte.</li><li>Les questions s'affichent ici ; chacun répond en secret sur son téléphone. Cet écran compte les points.</li></ol>
       <div class="panel" style="display:grid;gap:14px"><div class="t-meta">Les questions</div><div class="chips" id="jxSrc">${[['jeux', 'Jeux variés : affiches, castings, résumés…'], ['bank', 'Quiz vérifié (125 questions)'], ...(S.sample ? [['ai', 'Quiz inventé par le Critique']] : [])].map(([v, t], i) => `<button class="chip" data-v="${v}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
        <div class="t-meta">Niveau</div><div class="chips" id="jxLv">${LEVELS.map(([v, n]) => `<button class="chip" data-l="${v}" aria-pressed="${v === 0}">${n}</button>`).join('')}</div>
        <div style="display:flex;gap:14px;flex-wrap:wrap"><label>Questions <select id="jxN">${[5, 10, 15, 20].map(n => `<option ${n === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Chrono <select id="jxT">${[[15, '15 s'], [20, '20 s'], [30, '30 s']].map(([v, t]) => `<option value="${v}" ${v === 20 ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <button class="btn accent" id="jxGo" style="min-height:56px;font-size:17px">Ouvrir le salon</button></div>
       <p class="t-ann">Pour choisir un film ensemble avec chacun son téléphone, c'est dans <a href="#soiree">Soirée</a>.</p></div>`;
      $$('#jxSrc .chip').forEach(b => b.onclick = () => $$('#jxSrc .chip').forEach(x => x.setAttribute('aria-pressed', x === b)));
      $$('#jxLv .chip').forEach(b => b.onclick = () => $$('#jxLv .chip').forEach(x => x.setAttribute('aria-pressed', x === b)));
      $('#jxGo').onclick = () => { Object.assign(QZ, { mode: 'live', src: $('#jxSrc [aria-pressed=true]').dataset.v, lvl: +$('#jxLv [aria-pressed=true]').dataset.l, n: +$('#jxN').value, t: +$('#jxT').value, th: 'Tous', topic: '' }); history.replaceState(null, '', '#quiz'); current = 'quiz'; viewQuiz(); startQuiz(); };
      return;
    }
    const solo = m === 'solo';
    const games = avail.filter(g => !g.final && (!solo || !g.party));
    el.innerHTML = `${solo ? `<div class="jx-feat"><button class="jx-f accent" id="jDefi"><b>${defiDone != null ? 'Défi du jour : ' + defiDone + ' pts' : 'Défi du jour'}</b><span>7 questions, les mêmes pour tout le monde aujourd'hui.</span></button><button class="jx-f" data-prog="rapide"><b>Partie rapide</b><span>10 questions variées, environ 8 minutes.</span></button><a class="jx-f" href="#quiz"><b>Quiz vérifié</b><span>125 questions sourcées, 4 niveaux.</span></a></div>`
      : `<div class="t-meta" style="margin:4px 0 10px">Des soirées toutes prêtes</div><div class="jx-feat">${PROGS.map(p => `<button class="jx-f${p.id === 'grande-seance' ? ' accent' : ''}" data-prog="${p.id}"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></button>`).join('')}</div>`}
     <div class="t-meta" style="margin:26px 0 10px">${plural(games.length, 'jeu', 'jeux')}, cinq questions par manche</div><div class="jx-games">${games.map(gameCard).join('')}</div>
     <details class="jx-more"><summary>Plus d'options : partie sur mesure${window.CC_SITE ? ', Maître du jeu' : ''}</summary><div class="split" style="margin-top:14px">
      <div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Partie sur mesure</h3><p class="mut">Choisissez les jeux, le niveau, le nombre de questions, le chronomètre, les équipes ou le coopératif.</p><button class="btn" id="jCustom">Personnaliser</button></div>
      ${window.CC_SITE ? `<div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Le Maître du jeu</h3><p class="mut">Décrivez les joueurs et le temps disponible : la partie est composée pour vous.</p><form id="gmF" class="cv-input"><input id="gmI" type="text" maxlength="400" placeholder="Six amis, deux cinéphiles, 30 minutes, plutôt années 90"><button class="btn accent">Composer</button></form><div id="gmOut" class="mut" style="margin-top:8px"></div></div>` : ''}</div></details>
     ${GAMES.some(g => !g.ok()) ? `<p class="t-ann" style="margin-top:14px">${GAMES.filter(g => !g.ok()).map(g => '« ' + g.t + ' »').join(', ')} : disponibles quand les images TMDB sont branchées.</p>` : ''}`;
    $$('[data-prog]', el).forEach(b => b.onclick = () => setup({ prog: b.dataset.prog, solo, group: !solo }));
    $$('[data-play]', el).forEach(b => b.onclick = () => setup({ game: b.dataset.play, solo, group: !solo }));
    const dj = $('#jDefi'); if (dj) dj.onclick = () => startDefi();
    $('#jCustom').onclick = () => setup({ custom: true, solo, group: !solo });
    const gm = $('#gmF'); if (gm) gm.onsubmit = async e => { e.preventDefault(); const v = $('#gmI').value.trim(); if (!v) return; $('#gmOut').innerHTML = '<span class="ld"><i></i><i></i></span> Le Maître du jeu compose…'; try { const j = await gameMaster(v); if (!j.rounds.length) throw { code: 'ai_error' }; $('#gmOut').textContent = j.why; setTimeout(() => newGame({ id: 'maitre', t: j.title || 'Partie du Maître du jeu', rounds: j.rounds, players: ls.get('players', []), lvl: j.level, timer: j.timer }), 700); } catch (er) { $('#gmOut').textContent = aiDown(er); } };
  };
  $$('[data-mode]').forEach(b => b.onclick = () => { JX.mode = b.dataset.mode; ls.set('jmode', JX.mode); $$('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#jxJ').onsubmit = e => { e.preventDefault(); const c = $('#jxC').value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return toast('Le code fait 4 caractères'); location.hash = '#rejoindre-' + c; };
  $('#jCont') && ($('#jCont').onclick = () => { G = ls.get('game', null); if (!G?.rounds) return toast('Partie introuvable'); document.body.classList.add('ingame'); stage(); G.st === 'intro' || G.qi === 0 ? roundIntro() : nextQ(); });
  draw();
}
function viewJeu(id) { viewJouer(); if (id === 'defi') startDefi(); else if (gameById(id)?.ok()) setup({ game: id }); else if (PROGS.find(p => p.id === id)) setup({ prog: id }); }
function startDefi() {
  const pool = ['malresume', 'accroche', 'casting', 'intrus', 'infointox', 'quiajoue', 'avantapres', 'palette', ...(hasImg() ? ['plan'] : [])];
  newGame({ id: 'defi', t: 'Défi du jour · ' + frDate(today()), rounds: [{ mix: pool, n: 7 }], players: ['Vous'], lvl: 0, seed: hash('defi' + today()), timer: true, defi: true });
}
/* Lancement en deux actions : choix du jeu → joueurs/niveau (pré-remplis) → c'est parti */
function setup(o) {
  const names = ls.get('players', []); const P = PROGS.find(p => p.id === o.prog); const g = o.game ? gameById(o.game) : null;
  const party = g?.party || P?.party;
  dialog(`<div class="t-meta">${esc(g ? 'Jeu' : P ? 'Programme' : 'Sur mesure')}</div><h3 class="t-col" style="font-size:clamp(30px,4vw,44px);margin:8px 0 6px">${esc(g ? g.t : P ? P.t : 'Votre partie')}</h3><p class="mut">${esc(g ? g.d : P ? P.d : 'Composez votre soirée.')}</p>
   ${o.solo && !party ? '' : `<label class="f" for="sP">Joueurs ou équipes <span class="dim">(un nom par ligne ; vide = solo)</span></label><textarea id="sP" rows="3" placeholder="Léa&#10;Hugo&#10;Inès">${esc((o.solo ? [] : party || o.group ? (names.length ? names : []) : names).join('\n'))}</textarea>`}
   ${party ? '' : `<label class="f">Niveau</label><div class="chips" id="sL">${LV.map(l => `<button class="chip" data-l="${l.k}" aria-pressed="${l.k === (P?.lvl ?? 0)}">${esc(l.t)}</button>`).join('')}</div>`}
   ${o.custom ? `<label class="f">Jeux</label><div class="chips" id="sG">${GAMES.filter(x => x.ok() && !x.final).map(x => `<button class="chip" data-g="${x.id}" aria-pressed="${!x.party}">${esc(x.t)}</button>`).join('')}</div><label class="f" for="sN">Nombre de questions</label><input id="sN" type="number" min="3" max="40" value="12">` : g ? `<label class="f" for="sN">Nombre de questions</label><input id="sN" type="number" min="1" max="20" value="${g.party ? 3 : 5}">` : ''}
   <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:16px">${party ? '' : '<label class="toggle"><input type="checkbox" id="sT"> Chronomètre</label>'}<label class="toggle"><input type="checkbox" id="sC"> Coopératif (score commun)</label>${o.custom ? '<label class="toggle"><input type="checkbox" id="sF" checked> Finale « Dernière bobine »</label>' : ''}</div>
   <div style="display:flex;gap:10px;margin-top:22px"><button class="btn accent" id="sGo" style="min-height:52px">C'est parti</button><button class="btn ghost" data-close>Annuler</button></div>`, dl => {
    const upd = () => { if (!$('#sP')) { if ($('#sT')) $('#sT').checked = true; return; } const n = $('#sP').value.split('\n').map(s => s.trim()).filter(Boolean); if ($('#sT')) $('#sT').checked = n.length <= 1; };
    $('#sP') && ($('#sP').oninput = upd); upd();
    $$('#sL [data-l]').forEach(b => b.onclick = () => $$('#sL [data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)));
    $$('#sG [data-g]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
    $('#sGo').onclick = () => {
      const players = [...new Set(($('#sP')?.value || '').split('\n').map(s => s.trim().slice(0, 24)).filter(Boolean))].slice(0, 12);
      if (party && players.length < 2) return toast('Ce jeu se joue à plusieurs : indiquez au moins deux noms');
      if (players.length) ls.set('players', players);
      const lvl = +($('#sL [aria-pressed=true]')?.dataset.l ?? 0); const n = Math.max(1, Math.min(40, +($('#sN')?.value || 5)));
      let rounds; if (o.custom) { const ids = $$('#sG [aria-pressed=true]').map(b => b.dataset.g); if (!ids.length) return toast('Choisissez au moins un jeu'); const per = Math.max(1, Math.round(n / ids.length)); rounds = ids.map(id => ({ g: id, n: per })); if ($('#sF')?.checked) rounds.push({ g: 'derniere', n: 3 }); }
      else if (g) rounds = [{ g: g.id, n }]; else rounds = P.rounds();
      const timer = $('#sT')?.checked ?? false, coop = !!$('#sC')?.checked; dl.remove(); newGame({ id: g?.id || P?.id || 'perso', t: g ? g.t : P ? P.t : 'Partie sur mesure', rounds, players, lvl, timer, coop });
    };
  });
}
