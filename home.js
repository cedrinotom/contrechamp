/* Contrechamp — accueil (12 sections), Découvrir, Concierge, « Plus comme celui-ci », Mélange */

/* ---------- film du jour ---------- */
function heroCandidates() {
  const withAcc = S.films.filter(f => ACC.has(f.id) && !isNope(f.id));
  if (hasTaste()) { const r = recoFor(60).filter(f => f.m); const both = r.filter(f => ACC.has(f.id)); return both.length >= 3 ? both : r.slice(0, 20); }
  return withAcc.filter(f => !isSeen(f.id)).length ? withAcc.filter(f => !isSeen(f.id)) : withAcc;
}
function pickHero(force) {
  const st = S.state; st.heroSeen = st.heroSeen || [];
  if (!force && st.hero?.d === today() && S.byId.has(st.hero.id) && !isNope(st.hero.id)) return S.byId.get(st.hero.id);
  const pool = heroCandidates().filter(f => !st.heroSeen.includes(f.id)); const L = pool.length ? pool : heroCandidates();
  const r = force ? Math.random : rng(hash(today() + (S.uid || '')));
  const f = hasTaste() ? L[Math.floor(r() * Math.min(8, L.length))] : pick(L, r);
  st.hero = { d: today(), id: f.id }; st.heroSeen = [f.id, ...st.heroSeen.filter(x => x !== f.id)].slice(0, 14); saveState();
  return f;
}
function heroBlock(f) {
  const si = seenInfo(f); const acc = accroche(f); const syn = synopsisOf(f); const rt = durOf(f);
  return `<section class="hero h3d" id="hero">${heroBd(f)}<div class="arches" aria-hidden="true"></div><canvas class="scene3d" aria-hidden="true"></canvas><div class="hin">
   <div class="stg">
    <div class="t-meta">Le film du jour${hasTaste() ? ' · choisi d\'après vos goûts' : ''}</div>
    <h1 class="t-film" style="--fit:${fitTitle(title(f))};margin-top:14px">${tt(f)}</h1>
    <div class="t-meta seps" style="margin-top:16px"><span><b>${esc(f.y)}</b></span>${f.d[0] ? `<span>${f.k === 's' ? 'Création' : 'Réalisation'} <b><a href="#personne-${slug(f.d[0])}" style="text-decoration:none">${esc(f.d[0])}</a></b></span>` : ''}<span id="hRt">${rt ? '<b>' + rtLabel(rt) + '</b>' + (f.k === 's' ? ' / épisode' : '') : ''}</span></div>
    ${acc ? `<p class="t-acc" style="margin:22px 0 12px;max-width:30ch">${esc(acc)}</p>` : ''}
    <p class="t-syn" id="hSyn" ${syn ? '' : 'hidden'}>${esc(syn)}</p>
    ${f.m ? `<div class="moods">${moodsOf(f).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="acts"><a class="btn" href="#film-${esc(f.id)}" data-full>Découvrir le film</a>${window.CC_SITE ? `<button class="btn ghost" id="hTr">${PLAY} Bande-annonce</button>` : ''}<button class="btn ghost" id="hWl">${si.wl ? '✓ Dans ma liste' : PLUS + ' Ma liste'}</button><button class="btn ghost" id="hNext">Surprends-moi</button></div>
    <form class="ask mat-glass" id="hAsk" role="search"><input id="hAskI" type="text" maxlength="300" placeholder="De quoi avez-vous envie ce soir ?" aria-label="Décrire votre envie au Concierge"><button class="btn accent sm">Demander</button></form>
   </div>
   <a class="fposter card" href="#film-${esc(f.id)}" aria-hidden="true" tabindex="-1"><div class="po">${posterHTML(f, 1)}</div></a>
  </div></section>`;
}
async function fillSynopsis(f, el, rtEl) {
  const L = await getLite(f);
  if (L?.duree && rtEl && !rtEl.textContent) rtEl.innerHTML = '<b>' + rtLabel(L.duree) + '</b>' + (f.k === 's' ? ' / épisode' : '');
  let syn = L?.resume || S.fiches.get(f.id)?.synopsis || (await getFiche(f.id))?.synopsis || '';
  if (!syn && S.sample) { try { const v = await askJSON(`${CRITIC}\n\nÉcris le synopsis de « ${f.t} » (${f.y}${f.d[0] ? ', ' + f.d[0] : ''}) en français : 3 à 4 phrases claires, l'intrigue de départ seulement, sans aucun spoiler. Si tu ne connais pas précisément cette œuvre, réponds {"synopsis":""}. JSON : {"synopsis": "..."}`, { modelTier: 'quick' }); syn = String(v?.synopsis || '').slice(0, 900); if (syn) putFiche(f.id, { synopsis: syn, synSrc: 'ia' }); } catch { } }
  if (syn && el && document.body.contains(el)) { el.textContent = syn; el.hidden = false; }
}
function wireHero(f) {
  upgradeBack(f); mountHero3D(f);
  $('#hAsk').onsubmit = e => { e.preventDefault(); const v = $('#hAskI').value.trim(); if (!v) return $('#hAskI').focus(); S.wish = v; location.hash = 'concierge'; }; fillSynopsis(f, $('#hSyn'), $('#hRt'));
  $('#hTr') && ($('#hTr').onclick = () => playTrailer(f));
  $('#hWl').onclick = () => { const on = toggleWL(f.id); $('#hWl').innerHTML = on ? '✓ Dans ma liste' : PLUS + ' Ma liste'; toast(on ? 'Ajouté à votre liste' : 'Retiré de votre liste'); };
  $('#hNext').onclick = () => { const n = pickHero(true); window.SCENE?.dispose(); window.SCENE = null; const h = $('#hero'); h.outerHTML = heroBlock(n); applyDA(n); wireHero(n); };
}

/* ---------- accueil ---------- */
const WISH_EX = ['Un film mélancolique mais pas déprimant', 'Quelque chose de drôle à deux, moins de 2 h', 'Un thriller japonais peu connu', 'Un film qui ressemble à Her et Lost in Translation', 'Un classique en noir et blanc', 'Un film réconfortant après une longue journée'];
function tileFeel(e) {
  const f = S.films.filter(x => x.m && e.m.some(k => x.m.mo[0] === k) && x.m.pop <= 2).sort((a, b) => hash(a.id + today()) - hash(b.id + today()))[0] || S.films[0];
  return `<a class="tile" href="#explorer" data-feel="${e.k}"><div class="bd">${backHTML(f, '(max-width:600px) 92vw, 420px')}</div><div><b>${esc(e.t)}</b><small>${esc(e.d)}</small></div></a>`;
}
function likedFilms() {
  const L = []; if (S.me?.map) for (const [id, x] of S.me.map) if (x.r >= 4.5 || x.l) L.push([S.byId.get(id), x.r + (x.l ? .5 : 0)]);
  (S.state.manual?.love || []).forEach(id => S.byId.get(id) && L.push([S.byId.get(id), 6]));
  return L.filter(x => x[0]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function viewHome() {
  const f = pickHero(false);
  const liked = likedFilms(); const tasteOn = hasTaste();
  const reco = recoFor(18);
  const late = (tasteOn ? recoFor(60).filter(x => x.y < 2000) : S.films.filter(x => x.cn && x.y < 1995 && !isSeen(x.id))).sort((a, b) => hash(a.id + today()) - hash(b.id + today())).slice(0, 14);
  const ref = liked.length ? liked[Math.floor(rng(hash(today()))() * Math.min(5, liked.length))] : pick(S.films.filter(x => x.m?.pop === 1 && ACC.has(x.id)), rng(hash(today() + 'r')));
  const mix = liked.length >= 2 ? [liked[0], liked[1]] : null;
  const unis = (window.UNIVERS || []).slice().sort((a, b) => hash(a.id + today()) - hash(b.id + today())).slice(0, 6);
  const cu = culture();
  const recent = (S.state.recent || []).map(id => S.byId.get(id)).filter(x => x && x.id !== f.id).slice(0, 14);
  const wl = S.films.filter(x => seenInfo(x).wl && !isSeen(x.id)).slice(0, 14);
  const rare = S.films.filter(x => x.m?.pop === 4 && !isSeen(x.id) && !isNope(x.id)).sort((a, b) => hash(a.id + today()) - hash(b.id + today())).slice(0, 14);
  const games = (window.GAMES || []).filter(g => g.ok()).sort((a, b) => hash(a.id + today()) - hash(b.id + today())).slice(0, 3);
  setView(`${heroBlock(f)}
  <div class="wrap">
   <section class="sec rv ivory panel" style="padding:clamp(24px,4vw,56px)">
    <div class="t-meta">Le Concierge</div><h2 class="t-col" style="margin:10px 0 6px">De quoi avez-vous envie ce soir ?</h2>
    <p class="mut" style="max-width:60ch">Décrivez une humeur, une durée, une compagnie ou un film de référence. Trois propositions réelles du catalogue, chacune expliquée.</p>
    <form id="wishF" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><input id="wishI" type="text" maxlength="300" placeholder="${esc(WISH_EX[hash(today()) % WISH_EX.length])}" style="flex:1;min-width:240px;min-height:56px;font-size:18px;background:#fff;color:#1b1714;border:1px solid rgb(27 23 20/.15)"><button class="btn" style="min-height:56px">Trouver</button></form>
    <div class="chips" style="margin-top:14px">${['J\'ai 1 h 30', 'Un film à deux', 'Entre amis', 'Une pépite peu connue', 'Je veux pleurer', 'Rien de violent'].map(x => `<button class="chip" data-w="${esc(x)}">${esc(x)}</button>`).join('')}</div>
   </section>

   <section class="sec rv">${secH(tasteOn ? 'D\'après vos notes et vos réactions' : 'En attendant de connaître vos goûts', tasteOn ? 'Pour vous' : 'Les incontournables', tasteOn ? '' : 'Indiquez quelques films aimés ou importez Letterboxd pour des recommandations personnelles.', `<a class="btn ghost sm" href="#profil">${tasteOn ? 'Affiner mes goûts' : 'Indiquer mes goûts'}</a>`)}${rowOf(reco)}</section>

   <section class="sec rv">${secH('Explorer par émotion', 'Je veux ressentir…')}<div class="tiles">${FEEL.slice(0, 8).map(tileFeel).join('')}</div></section>

   <section class="sec rv">${secH(tasteOn ? 'Des classiques faits pour vous' : 'On les découvre souvent trop tard', 'Les films que vous auriez aimé découvrir plus tôt')}<div id="lateCf"></div><div class="cfbar"><button class="btn ghost icon" id="lateP" aria-label="Précédent">${ARW('l')}</button><button class="btn ghost icon" id="lateN" aria-label="Suivant">${ARW('r')}</button></div></section>

   ${ref ? `<section class="sec rv"><div class="band"><div class="bd">${backHTML(ref)}</div><div style="width:100%">${secH(liked.length ? 'Parce que vous avez aimé' : 'Si vous avez aimé', esc(title(ref)), '', `<a class="btn ghost sm" href="#comme-${esc(ref.id)}">Tout voir</a>`)}${rowOf(similar(ref, 14).filter(x => !isSeen(x.id)))}</div></div></section>` : ''}

   <section class="sec rv">${secH('Collections éditoriales', 'Les Univers Contrechamp', 'Des familles de films reliées par une émotion, une esthétique, une obsession ou une histoire.', '<a class="btn ghost sm" href="#univers">Tous les Univers</a>')}<div class="tiles">${unis.map(u => uniTile(u)).join('')}</div></section>

   <section class="sec rv">${secH(mix ? 'Entre ' + esc(title(mix[0])) + ' et ' + esc(title(mix[1])) : 'Composez votre propre croisement', 'Un mélange de vos films préférés', mix ? 'Des films qui partagent l\'ADN de vos deux coups de cœur.' : 'Choisissez deux films : Contrechamp cherche ceux qui se situent entre les deux.', '<a class="btn ghost sm" href="#melange">Composer un mélange</a>')}
    ${mix ? `<div class="pairs" style="margin-bottom:18px"><a href="#film-${esc(mix[0].id)}">${backHTML(mix[0], '(max-width:600px) 92vw, 420px')}<span>${esc(title(mix[0]))}</span></a><a href="#film-${esc(mix[1].id)}">${backHTML(mix[1], '(max-width:600px) 92vw, 420px')}<span>${esc(title(mix[1]))}</span></a></div>${rowOf(blend(mix[0], mix[1], 14))}` : `<a class="band" href="#melange" style="text-decoration:none;min-height:260px"><div class="bd">${backHTML(S.byId.get('her-2013') || S.films[0])}</div><div><div class="t-acc">Her × Lost in Translation, Alien × The Thing, Amélie × Paddington…</div><span class="btn" style="margin-top:14px">Essayer</span></div></a>`}</section>

   <section class="sec rv split">
    <div class="panel">${secH('Votre culture cinéma', cu.seenCanon ? cu.seenCanon + ' sur ' + cu.canonN : 'À découvrir')}
     ${cu.seenCanon ? `<div class="t-score acc">${cu.score} %</div><p class="mut sm">des ${cu.canonN} incontournables du catalogue vus${S.me ? ' (Letterboxd et vos marques « Déjà vu »)' : ' (vos marques « Déjà vu »)'}.</p><div class="bars">${cu.eras.map(e => `<div class="b"><span>${esc(e.n)}</span><span class="t"><i style="width:${e.p}%"></i></span><b>${e.p} %</b></div>`).join('')}</div>` : `<p class="mut">Importez votre historique Letterboxd ou marquez les films vus : vous verrez vos époques et vos régions fortes, et les angles morts à explorer.</p><a class="btn" href="#profil">Commencer</a>`}
    </div>
    <div>${secH('Les jeux du moment', 'À vous de jouer', '', '<a class="btn ghost sm" href="#jouer">Tous les jeux</a>')}<div class="gcards" style="grid-template-columns:1fr">${games.map(g => gameCard(g, true)).join('')}</div></div>
   </section>

   <section class="sec rv"><a class="band" href="#soiree" style="text-decoration:none;min-height:380px"><div class="bd" style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;opacity:.4;filter:saturate(.8)">${mosaic(shuffle(S.films.filter(x => x.cn)), 12)}</div><div style="max-width:640px"><div class="t-meta">Trouver un film ensemble</div><h2 class="t-col" style="margin:10px 0">Ce soir, on regarde quoi ?</h2><p class="mut">Chacun indique ses envies et ses limites ; Contrechamp croise les goûts et propose les films qui réunissent tout le monde. Les historiques personnels restent privés.</p><span class="btn" style="margin-top:12px">Organiser une soirée</span></div></a></section>

   <section class="sec rv">${recent.length ? secH('Reprendre où vous en étiez', 'Continuer vos découvertes') + rowOf(recent) : wl.length ? secH('Votre liste', 'Continuer vos découvertes') + rowOf(wl) : secH('Pour continuer', 'Des pépites confidentielles', 'Des œuvres rares, choisies pour être découvertes.') + rowOf(rare)}
    ${recent.length && wl.length ? `<div style="margin-top:28px">${secH('', 'Votre liste')}${rowOf(wl)}</div>` : ''}</section>
  </div>`, f);
  wireHero(f);
  const cf = coverflow($('#lateCf'), late, { gap: 58 }); $('#lateP').onclick = () => cf?.prev(); $('#lateN').onclick = () => cf?.next();
  $('#wishF').onsubmit = e => { e.preventDefault(); const v = $('#wishI').value.trim() || $('#wishI').placeholder; S.wish = v; location.hash = 'concierge'; };
  $$('[data-w]').forEach(b => b.onclick = () => { $('#wishI').value = ($('#wishI').value ? $('#wishI').value + ', ' : '') + b.dataset.w.toLowerCase(); $('#wishI').focus(); });
  $$('[data-feel]').forEach(a => a.onclick = () => { XF.feel = a.dataset.feel; });
}

/* ---------- Découvrir ---------- */
const XF = { k: '', feel: '', dur: '', st: '', sort: 'pop', g: new Set(), era: '', reg: '', vio: 3, con: 3, ae: '', cx: '', cn: false, pop: '' };
let xScroll = 0;
addEventListener('hashchange', e => { if (/#explorer$/.test(e.oldURL)) xScroll = scrollY; });
function xFilter() {
  let L = S.films.filter(f => (!XF.k || f.k === XF.k) && !isNope(f.id));
  if (XF.feel) { const fe = FEEL.find(x => x.k === XF.feel); L = L.filter(f => f.m && fe.m.some(k => f.m.mo.includes(k))); }
  if (XF.dur) L = L.filter(f => { const r = durOf(f); if (!r) return false; return XF.dur === 's' ? r <= 95 : XF.dur === 'm' ? r <= 120 : r > 120; });
  if (XF.g.size) L = L.filter(f => [...XF.g].every(g => f.g.includes(g)));
  if (XF.era !== '') { const [, a, b] = ERAS[+XF.era]; L = L.filter(f => f.y >= a && f.y <= b); }
  if (XF.reg) L = L.filter(f => f.co.some(c => REGIONS[XF.reg].includes(c)));
  if (XF.vio < 3) L = L.filter(f => f.m && f.m.d[6] <= XF.vio); if (XF.con < 3) L = L.filter(f => f.m && f.m.d[7] <= XF.con);
  if (XF.ae) L = L.filter(f => f.m?.ae.includes(XF.ae)); if (XF.cx) L = L.filter(f => f.m?.cx.includes(XF.cx));
  if (XF.cn) L = L.filter(f => f.cn); if (XF.pop === 'c') L = L.filter(f => (f.m?.pop || 3) <= 2); if (XF.pop === 'r') L = L.filter(f => (f.m?.pop || 0) >= 3);
  if (XF.st === 'no') L = L.filter(f => !isSeen(f.id)); else if (XF.st === 'yes') L = L.filter(f => isSeen(f.id)); else if (XF.st === 'wl') L = L.filter(f => seenInfo(f).wl);
  const s = XF.sort;
  if (s === 'reco') { const sc = new Map(L.map(f => [f.id, persoScore(f)])); L.sort((a, b) => sc.get(b.id) - sc.get(a.id)); }
  else if (s === 'new') L.sort((a, b) => b.y - a.y); else if (s === 'old') L.sort((a, b) => a.y - b.y); else if (s === 'az') L.sort((a, b) => title(a).localeCompare(title(b), 'fr')); else if (s === 'short') L.sort((a, b) => (durOf(a) || 999) - (durOf(b) || 999)); else if (s === 'rnd') L = shuffle(L, rng(hash(today())));
  else L.sort((a, b) => (b.cn - a.cn) || ((a.m?.pop || 3) - (b.m?.pop || 3)) || (hash(a.id) % 97 - hash(b.id) % 97));
  return L;
}
function xActive() {
  const A = [];
  if (XF.k) A.push(['k', KINDS[XF.k] + 's']); if (XF.feel) A.push(['feel', FEEL.find(x => x.k === XF.feel).t]); if (XF.dur) A.push(['dur', { s: 'Moins de 1 h 35', m: 'Moins de 2 h', l: 'Plus de 2 h' }[XF.dur]]);
  XF.g.forEach(g => A.push(['g:' + g, GENRES[g].n])); if (XF.era !== '') A.push(['era', ERAS[+XF.era][0]]); if (XF.reg) A.push(['reg', XF.reg]);
  if (XF.vio < 3) A.push(['vio', 'Violence ≤ ' + ['aucune', 'faible', 'modérée'][XF.vio]]); if (XF.con < 3) A.push(['con', 'Concentration ≤ ' + ['minime', 'faible', 'moyenne'][XF.con]]);
  if (XF.ae) A.push(['ae', AES[XF.ae]]); if (XF.cx) A.push(['cx', CTX[XF.cx]]); if (XF.cn) A.push(['cn', 'Incontournables']); if (XF.pop) A.push(['pop', XF.pop === 'c' ? 'Connus' : 'Confidentiels']);
  if (XF.st) A.push(['st', { no: 'Pas encore vus', yes: 'Déjà vus', wl: 'Ma liste' }[XF.st]]);
  return A;
}
function xClear(k) { if (k.startsWith('g:')) XF.g.delete(k.slice(2)); else if (k === 'vio' || k === 'con') XF[k] = 3; else if (k === 'cn') XF.cn = false; else XF[k] = ''; }
function viewExplore() {
  const opt = (id, lab, list, val) => `<label class="f" for="${id}">${lab}</label><select id="${id}">${list.map(([v, n]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  setView(`<div class="wrap pt">
   <div class="sech"><div><div class="t-meta">${S.films.length} œuvres · films, séries, documentaires</div><h1 class="t-film" style="--fit:9vw;margin-top:10px">Découvrir</h1></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="#concierge">Décrire une envie</a><a class="btn ghost sm" href="#personnes">Cinéastes et interprètes</a></div></div>
   <div class="panel" style="display:grid;gap:16px">
    <div class="chips" id="xk" role="group" aria-label="Type">${[['', 'Tout'], ['f', 'Films'], ['s', 'Séries'], ['d', 'Documentaires']].map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${XF.k === v}">${n}</button>`).join('')}</div>
    <div><div class="t-meta" style="margin-bottom:8px">Émotion</div><div class="chips" id="xfeel">${FEEL.map(e => `<button class="chip" data-v="${e.k}" aria-pressed="${XF.feel === e.k}">${esc(e.t)}</button>`).join('')}</div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px">
     <div>${opt('xdur', 'Durée', [['', 'Peu importe'], ['s', 'Moins de 1 h 35'], ['m', 'Moins de 2 h'], ['l', 'Plus de 2 h']], XF.dur)}</div>
     <div>${opt('xst', 'Statut', [['', 'Vus et pas vus'], ['no', 'Pas encore vus'], ['yes', 'Déjà vus'], ['wl', 'Dans ma liste']], XF.st)}</div>
     <div>${opt('xo', 'Tri', [['pop', 'Pertinence'], ['reco', 'Selon mes goûts'], ['new', 'Plus récents'], ['old', 'Plus anciens'], ['short', 'Plus courts'], ['az', 'Titre A→Z'], ['rnd', 'Au hasard']], XF.sort)}</div>
    </div>
    <details id="xadv" ${ls.get('xadv', false) ? 'open' : ''}><summary class="t-meta" style="cursor:pointer;padding:6px 0">Filtres avancés</summary>
     <div style="display:grid;gap:14px;margin-top:12px">
      <div class="chips" id="xg">${Object.entries(GENRES).map(([k, g]) => `<button class="chip" data-v="${k}" aria-pressed="${XF.g.has(k)}">${esc(g.n)}</button>`).join('')}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px">
       <div>${opt('xe', 'Époque', [['', 'Toutes'], ...ERAS.map(([n], i) => [i, n])], XF.era)}</div>
       <div>${opt('xr', 'Région', [['', 'Toutes'], ...Object.keys(REGIONS).map(r => [r, r])], XF.reg)}</div>
       <div>${opt('xae', 'Univers visuel', [['', 'Tous'], ...Object.entries(AES).sort((a, b) => a[1].localeCompare(b[1], 'fr'))], XF.ae)}</div>
       <div>${opt('xcx', 'Pour regarder', [['', 'Peu importe'], ['s', 'Seul'], ['d', 'À deux'], ['a', 'Entre amis'], ['x', 'Pour en débattre']], XF.cx)}</div>
       <div>${opt('xpop', 'Notoriété', [['', 'Toutes'], ['c', 'Films connus'], ['r', 'Films confidentiels']], XF.pop)}</div>
       <div><label class="f" for="xvio">Violence maximale : <b id="xvioL"></b></label><input type="range" id="xvio" min="0" max="3" value="${XF.vio}"></div>
       <div><label class="f" for="xcon">Concentration maximale : <b id="xconL"></b></label><input type="range" id="xcon" min="0" max="3" value="${XF.con}"></div>
      </div>
      <label class="toggle"><input type="checkbox" id="xc" ${XF.cn ? 'checked' : ''}> Seulement les incontournables</label>
      <p class="t-ann">Émotions, intensités, durées et contextes sont des estimations éditoriales de Contrechamp.</p>
     </div></details>
   </div>
   <div id="xact" class="chips" style="margin:22px 0 6px"></div>
   <p class="t-meta" id="xn" style="margin:8px 0 18px"></p><div class="grid" id="xgrid"></div><div style="text-align:center;margin-top:30px"><button class="btn ghost" id="xmore">Voir plus</button></div>
   <section class="sec" id="xext" hidden aria-labelledby="xextH"><div class="mat-satin" style="padding:22px;border-radius:var(--r2)"><div class="t-meta">Au-delà de la sélection</div><h2 class="t-col" id="xextH" style="font-size:clamp(26px,4vw,40px);margin:8px 0">Toute la base TMDB</h2><p class="mut" id="xextP"></p><button class="btn accent" id="xextGo">Afficher les films correspondants</button><p class="t-meta" id="xextN" style="margin:18px 0 12px"></p><div class="sh-grid" id="xextG"></div><div style="text-align:center;margin-top:18px"><button class="btn ghost" id="xextMore" hidden>Voir plus</button></div></div></section></div>`);
  const upd = () => drawExplore(true);
  const lab = () => { $('#xvioL').textContent = ['aucune', 'faible', 'modérée', 'peu importe'][XF.vio]; $('#xconL').textContent = ['minime', 'faible', 'moyenne', 'peu importe'][XF.con]; };
  const chipset = (sel, fn) => $$(sel + ' .chip').forEach(b => b.onclick = () => { fn(b.dataset.v, b); upd(); });
  chipset('#xk', v => { XF.k = v; $$('#xk .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); });
  chipset('#xfeel', v => { XF.feel = XF.feel === v ? '' : v; $$('#xfeel .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === XF.feel)); });
  chipset('#xg', (v, b) => { XF.g.has(v) ? XF.g.delete(v) : XF.g.add(v); b.setAttribute('aria-pressed', XF.g.has(v)); });
  [['#xdur', 'dur'], ['#xst', 'st'], ['#xo', 'sort'], ['#xe', 'era'], ['#xr', 'reg'], ['#xae', 'ae'], ['#xcx', 'cx'], ['#xpop', 'pop']].forEach(([s, k]) => $(s).onchange = e => { XF[k] = e.target.value; upd(); });
  $('#xvio').oninput = e => { XF.vio = +e.target.value; lab(); upd(); }; $('#xcon').oninput = e => { XF.con = +e.target.value; lab(); upd(); };
  $('#xc').onchange = e => { XF.cn = e.target.checked; upd(); }; $('#xadv').ontoggle = e => ls.set('xadv', e.target.open);
  $('#xmore').onclick = () => drawExplore(false);
  $('#xextGo').onclick = () => extLoad(true); $('#xextMore').onclick = () => extLoad(false);
  lab(); drawExplore(true, true);
}
let xList = [], xShown = 0;
function drawExplore(reset, restore) {
  if (reset) {
    xList = xFilter(); xShown = 0; $('#xgrid').innerHTML = '';
    $('#xn').textContent = plural(xList.length, 'œuvre') + (S.me ? ' · ' + xList.filter(f => isSeen(f.id)).length + ' vues' : '');
    const A = xActive(); $('#xact').innerHTML = A.length ? A.map(([k, n]) => `<button class="chip" data-x="${esc(k)}" aria-label="Retirer ${esc(n)}">${esc(n)} <span class="x">✕</span></button>`).join('') + `<button class="chip" data-x="*">Tout effacer</button>` : '';
    extPanel();
    $$('#xact [data-x]').forEach(b => b.onclick = () => { const k = b.dataset.x; if (k === '*') { Object.assign(XF, { k: '', feel: '', dur: '', st: '', g: new Set(), era: '', reg: '', vio: 3, con: 3, ae: '', cx: '', cn: false, pop: '' }); } else xClear(k); current = ''; viewExplore(); });
  }
  const n = restore && xScroll ? Math.max(60, Math.ceil(xScroll / 300) * 6 + 30) : 60;
  const next = xList.slice(xShown, xShown + n); xShown += next.length;
  $('#xgrid').insertAdjacentHTML('beforeend', next.map(f => card(f)).join(''));
  $('#xmore').hidden = xShown >= xList.length;
  if (!xList.length) $('#xgrid').innerHTML = '<div class="empty" style="grid-column:1/-1">Aucune œuvre ne réunit tous ces critères. Retirez-en un ci-dessus.</div>';
  if (restore && xScroll) requestAnimationFrame(() => scrollTo({ top: xScroll, behavior: 'instant' }));
}
/* ---------- catalogue étendu : toute la base TMDB importée (site uniquement) ---------- */
const XE = { page: 0, man: undefined, ctl: null };
async function extInfo() { if (XE.man !== undefined) return XE.man; XE.man = window.CC_SITE ? await fetch('data/cat/ext/manifest.json').then(r => r.ok ? r.json() : null).catch(() => null) : null; return XE.man; }
function extParams() {
  const p = new URLSearchParams(); const g = new Set(XF.g); if (XF.k === 'd') g.add('do');
  if (g.size) p.set('g', [...g].join(',')); if (XF.era !== '') { const [, a, b] = ERAS[+XF.era]; p.set('y1', a); p.set('y2', b); }
  if (XF.reg) p.set('co', REGIONS[XF.reg].join(',')); if (XF.dur) XF.dur === 'l' ? p.set('rt1', 121) : p.set('rt2', XF.dur === 's' ? 95 : 120);
  if (XF.pop === 'c') p.set('minv', 1000); if (XF.pop === 'r') p.set('maxv', 300);
  p.set('sort', { new: 'recent', old: 'ancien', short: 'court', az: 'az' }[XF.sort] || 'pop'); return p;
}
async function extPanel() {
  const el = $('#xext'); if (!el) return; const m = await extInfo(); if (!m?.total || XF.k === 's' || XF.st) { el.hidden = true; return; }
  el.hidden = false; const ign = [XF.feel && 'émotion', (XF.vio < 3 || XF.con < 3) && 'violence et concentration', XF.ae && 'univers visuel', XF.cx && 'contexte', XF.cn && 'incontournables'].filter(Boolean);
  $('#xextP').textContent = `${m.total.toLocaleString('fr-FR')} films de plus, importés depuis TMDB (mise à jour du ${new Date(m.changesAt || m.at).toLocaleDateString('fr-FR')}) : affiche, genres, année, pays, langue et durée. Les fiches complètes s'ouvrent en direct.${ign.length ? ` Les filtres suivants ne s'y appliquent pas : ${ign.join(', ')}.` : ''}`;
  $('#xextG').innerHTML = ''; $('#xextN').textContent = ''; $('#xextMore').hidden = true; XE.page = 0;
}
async function extLoad(reset) {
  if (reset) { XE.page = 0; $('#xextG').innerHTML = ''; } XE.ctl?.abort(); const ctl = XE.ctl = new AbortController();
  const b = reset ? $('#xextGo') : $('#xextMore'); b.setAttribute('aria-busy', 'true');
  try {
    const p = extParams(); p.set('page', XE.page); const j = await fetch('/api/browse?' + p, { signal: ctl.signal }).then(r => r.json());
    $('#xextN').textContent = `${j.total.toLocaleString('fr-FR')} films correspondent dans toute la base`;
    $('#xextG').insertAdjacentHTML('beforeend', j.rows.map(r => `<button class="sh-mini" data-tm="${r.tm}" aria-label="${esc((r.fr || r.t) + ' (' + r.y + ')')}"><div class="po">${r.p ? `<img src="${TMI(r.p, 'w185')}" alt="" loading="lazy" decoding="async">` : ''}</div><span>${esc(r.fr || r.t)}</span><small>${r.y || ''}${r.rt ? ' · ' + rtLabel(r.rt) : ''}</small></button>`).join(''));
    XE.page++; $('#xextMore').hidden = XE.page * j.per >= j.total;
  } catch (e) { if (e.name !== 'AbortError') $('#xextN').textContent = 'Le catalogue étendu est momentanément indisponible.'; }
  finally { b.removeAttribute('aria-busy'); }
}

/* ---------- Plus comme celui-ci ---------- */
function viewComme(id) {
  const f = S.byId.get(id); if (!f) return viewExplore();
  const L = similar(f, 30);
  const shared = x => { const a = (f.m?.mo || []).filter(k => x.m?.mo.includes(k)).map(k => MOODS[k].toLowerCase()); const d = x.d.some(n => f.d.includes(n)) ? 'même cinéaste' : ''; return [d, ...a.slice(0, 2)].filter(Boolean).join(' · '); };
  setView(`<section class="hero" style="min-height:min(62vh,600px)">${heroBd(f)}<div class="hin one"><div><div class="t-meta">Plus comme celui-ci</div><h1 class="t-film" style="--fit:${fitTitle(title(f))};margin-top:12px">${tt(f)}</h1>${f.m ? `<p class="t-acc" style="margin-top:14px">${esc(moodsOf(f, 4).join(', '))}</p>` : ''}<div class="acts"><a class="btn ghost" href="#film-${esc(f.id)}">Revenir à la fiche</a></div></div></div></section>
  <div class="wrap"><section class="sec"><p class="t-ann" style="margin-bottom:16px">Proximité calculée sur le profil émotionnel, les ambiances, l'esthétique, les genres et les cinéastes (estimations éditoriales).</p><div class="grid">${L.map(x => card(x, `<div class="cm">${esc(shared(x))}</div>`)).join('')}</div></section></div>`, f);
  upgradeBack(f);
}

/* Concierge : voir ai-client.js (IA gratuites ou moteur maison, côté serveur) */
function pickCard(p) {
  const f = p.f; const acc = accroche(f); const syn = synopsisOf(f); const si = seenInfo(f); const rt = durOf(f);
  return `<article class="panel stg" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
   <a href="#film-${esc(f.id)}" style="position:relative;display:block;aspect-ratio:16/9;overflow:hidden" data-bd="${esc(f.id)}">${backHTML(f, '(max-width:600px) 92vw, 420px')}</a>
   <div style="padding:20px;display:flex;flex-direction:column;gap:10px;flex:1">
    <div><div class="t-meta acc">${esc(p.label)}</div><div class="sm dim">${esc(p.sub)}</div></div>
    <h3 style="font-size:clamp(28px,2.6vw,38px)"><a href="#film-${esc(f.id)}" style="text-decoration:none">${tt(f)}</a></h3>
    <div class="t-meta seps"><span>${esc(f.y)}</span>${f.d[0] ? `<span>${esc(f.d[0])}</span>` : ''}${rt ? `<span>${rtLabel(rt)}</span>` : ''}</div>
    ${acc ? `<p class="t-acc" style="font-size:21px">${esc(acc)}</p>` : ''}
    <p class="sm mut" data-syn="${esc(f.id)}" ${syn ? '' : 'hidden'}>${esc(syn)}</p>
    ${p.why.length ? `<ul class="why sm">${p.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:8px"><a class="btn sm" href="#film-${esc(f.id)}">Découvrir</a><button class="btn ghost sm" data-wl="${esc(f.id)}">${si.wl ? '✓ Ma liste' : '+ Ma liste'}</button><button class="btn ghost sm" data-nope="${esc(f.id)}">Pas celui-ci</button></div>
   </div></article>`;
}

/* ---------- Mélange de… ---------- */
S.mel = S.mel || [];
function viewMelange() {
  const liked = likedFilms(); const [a, b] = S.mel.length === 2 ? S.mel.map(id => S.byId.get(id)) : [liked[0] || S.byId.get('her-2013'), liked[1] || S.byId.get('lost-in-translation-2003')];
  const opts = S.films.slice().sort((x, y) => title(x).localeCompare(title(y), 'fr')).map(f => `<option value="${esc(title(f))} (${f.y})"></option>`).join('');
  setView(`<div class="wrap pt"><div class="t-meta">Mélange de…</div><h1 class="t-film" style="--fit:8vw;margin-top:10px">Entre deux films</h1>
   <p class="t-syn" style="margin-top:10px">Choisissez deux œuvres : Contrechamp cherche celles qui partagent un peu de l'une et un peu de l'autre (profil émotionnel, ambiances, esthétique, genres, cinéastes).</p>
   <form id="mF" class="split" style="margin-top:20px;grid-template-columns:1fr 1fr auto;align-items:end"><div><label class="f" for="mA">Premier film</label><input id="mA" list="mL" value="${a ? esc(title(a)) + ' (' + a.y + ')' : ''}"></div><div><label class="f" for="mB">Second film</label><input id="mB" list="mL" value="${b ? esc(title(b)) + ' (' + b.y + ')' : ''}"></div><button class="btn" style="min-height:46px">Mélanger</button><datalist id="mL">${opts}</datalist></form>
   <div id="mOut" style="margin-top:28px"></div></div>`, a);
  const find = v => { const m = String(v).match(/^(.*)\s\((\d{4})\)$/); return m ? (S.films.find(f => title(f) === m[1] && f.y === +m[2]) || findFilm(m[1], +m[2])) : findFilm(v); };
  const draw = () => { const A = find($('#mA').value), B = find($('#mB').value); if (!A || !B || A === B) { $('#mOut').innerHTML = '<div class="empty">Choisissez deux œuvres différentes du catalogue.</div>'; return; } S.mel = [A.id, B.id]; applyDA(A);
    $('#mOut').innerHTML = `<div class="pairs" style="margin-bottom:24px"><a href="#film-${esc(A.id)}">${backHTML(A, '(max-width:600px) 92vw, 420px')}<span>${esc(title(A))}</span></a><a href="#film-${esc(B.id)}">${backHTML(B, '(max-width:600px) 92vw, 420px')}<span>${esc(title(B))}</span></a></div><div class="grid">${blend(A, B, 24).map(f => card(f)).join('')}</div>`; };
  $('#mF').onsubmit = e => { e.preventDefault(); draw(); }; draw();
}

/* Scène 3D de l'accueil : chargée après le contenu, seulement sur les appareils capables ; décor CSS sinon */
function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
function mountHero3D(f) {
  const cv = $('#hero .scene3d'); if (!cv || document.documentElement.classList.contains('lite') || !webglOK()) return;
  const imgs = [backUrl(f.id), ...similar(f, 8).map(x => x.b ? TMI(x.b, 'w780') : posterUrl(x.id))].filter(Boolean);
  const go = () => import('./scene.js').then(m => {
    if (!document.body.contains(cv)) return; window.SCENE?.dispose();
    window.SCENE = m.mountScene(cv, { palette: palOf(f), images: window.CC_SITE ? imgs : [], still: RM.matches, lite: (navigator.hardwareConcurrency || 8) <= 4 });
    requestAnimationFrame(() => { cv.classList.add('on'); $('#hero')?.classList.add('ready'); });
  }).catch(() => { });
  ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 1800 }) : setTimeout(go, 900);
}
