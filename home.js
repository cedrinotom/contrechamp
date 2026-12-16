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
  return `<section class="hero" id="hero">${heroBd(f)}<div class="hin">
   <div class="stg">
    <div class="t-meta">Le film du jour${hasTaste() ? ' · choisi d\'après vos goûts' : ''}</div>
    <h1 class="t-film" style="--fit:${fitTitle(title(f))};margin-top:14px">${tt(f)}</h1>
    <div class="t-meta seps" style="margin-top:16px"><span><b>${esc(f.y)}</b></span>${f.d[0] ? `<span>${f.k === 's' ? 'Création' : 'Réalisation'} <b><a href="#personne-${slug(f.d[0])}" style="text-decoration:none">${esc(f.d[0])}</a></b></span>` : ''}<span id="hRt">${rt ? '<b>' + rtLabel(rt) + '</b>' + (f.k === 's' ? ' / épisode' : '') : ''}</span></div>
    ${acc ? `<p class="t-acc" style="margin:22px 0 12px;max-width:30ch">${esc(acc)}</p>` : ''}
    <p class="t-syn" id="hSyn" ${syn ? '' : 'hidden'}>${esc(syn)}</p>
    ${f.m ? `<div class="moods">${moodsOf(f).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="acts"><a class="btn" href="#film-${esc(f.id)}">Découvrir le film</a>${window.CC_SITE ? `<button class="btn ghost" id="hTr">${PLAY} Bande-annonce</button>` : ''}<button class="btn ghost" id="hWl">${si.wl ? '✓ Dans ma liste' : PLUS + ' Ma liste'}</button><button class="btn ghost" id="hNext">Surprends-moi</button></div>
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
  upgradeBack(f); fillSynopsis(f, $('#hSyn'), $('#hRt'));
  $('#hTr') && ($('#hTr').onclick = () => playTrailer(f));
  $('#hWl').onclick = () => { const on = toggleWL(f.id); $('#hWl').innerHTML = on ? '✓ Dans ma liste' : PLUS + ' Ma liste'; toast(on ? 'Ajouté à votre liste' : 'Retiré de votre liste'); };
  $('#hNext').onclick = () => { const n = pickHero(true); const h = $('#hero'); h.outerHTML = heroBlock(n); applyDA(n); wireHero(n); };
}

/* ---------- accueil ---------- */
const WISH_EX = ['Un film mélancolique mais pas déprimant', 'Quelque chose de drôle à deux, moins de 2 h', 'Un thriller japonais peu connu', 'Un film qui ressemble à Her et Lost in Translation', 'Un classique en noir et blanc', 'Un film réconfortant après une longue journée'];
function tileFeel(e) {
  const f = S.films.filter(x => x.m && e.m.some(k => x.m.mo[0] === k) && x.m.pop <= 2).sort((a, b) => hash(a.id + today()) - hash(b.id + today()))[0] || S.films[0];
  return `<a class="tile" href="#explorer" data-feel="${e.k}"><div class="bd">${backHTML(f)}</div><div><b>${esc(e.t)}</b><small>${esc(e.d)}</small></div></a>`;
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
    ${mix ? `<div class="pairs" style="margin-bottom:18px"><a href="#film-${esc(mix[0].id)}">${backHTML(mix[0])}<span>${esc(title(mix[0]))}</span></a><a href="#film-${esc(mix[1].id)}">${backHTML(mix[1])}<span>${esc(title(mix[1]))}</span></a></div>${rowOf(blend(mix[0], mix[1], 14))}` : `<a class="band" href="#melange" style="text-decoration:none;min-height:260px"><div class="bd">${backHTML(S.byId.get('her-2013') || S.films[0])}</div><div><div class="t-acc">Her × Lost in Translation, Alien × The Thing, Amélie × Paddington…</div><span class="btn" style="margin-top:14px">Essayer</span></div></a>`}</section>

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
   <p class="t-meta" id="xn" style="margin:8px 0 18px"></p><div class="grid" id="xgrid"></div><div style="text-align:center;margin-top:30px"><button class="btn ghost" id="xmore">Voir plus</button></div></div>`);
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
  lab(); drawExplore(true, true);
}
let xList = [], xShown = 0;
function drawExplore(reset, restore) {
  if (reset) {
    xList = xFilter(); xShown = 0; $('#xgrid').innerHTML = '';
    $('#xn').textContent = plural(xList.length, 'œuvre') + (S.me ? ' · ' + xList.filter(f => isSeen(f.id)).length + ' vues' : '');
    const A = xActive(); $('#xact').innerHTML = A.length ? A.map(([k, n]) => `<button class="chip" data-x="${esc(k)}" aria-label="Retirer ${esc(n)}">${esc(n)} <span class="x">✕</span></button>`).join('') + `<button class="chip" data-x="*">Tout effacer</button>` : '';
    $$('#xact [data-x]').forEach(b => b.onclick = () => { const k = b.dataset.x; if (k === '*') { Object.assign(XF, { k: '', feel: '', dur: '', st: '', g: new Set(), era: '', reg: '', vio: 3, con: 3, ae: '', cx: '', cn: false, pop: '' }); } else xClear(k); current = ''; viewExplore(); });
  }
  const n = restore && xScroll ? Math.max(60, Math.ceil(xScroll / 300) * 6 + 30) : 60;
  const next = xList.slice(xShown, xShown + n); xShown += next.length;
  $('#xgrid').insertAdjacentHTML('beforeend', next.map(f => card(f)).join(''));
  $('#xmore').hidden = xShown >= xList.length;
  if (!xList.length) $('#xgrid').innerHTML = '<div class="empty" style="grid-column:1/-1">Aucune œuvre ne réunit tous ces critères. Retirez-en un ci-dessus.</div>';
  if (restore && xScroll) requestAnimationFrame(() => scrollTo({ top: xScroll, behavior: 'instant' }));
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

/* ---------- Concierge ---------- */
let WISHC = null;
function viewConcierge() {
  const q = S.wish || ''; WISHC = q ? parseWish(q) : null;
  setView(`<div class="wrap pt">
   <div class="t-meta">Le Concierge</div><h1 class="t-film" style="--fit:7vw;margin-top:10px">Qu'est-ce qu'on regarde ?</h1>
   <form id="cqF" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><input id="cqI" type="text" maxlength="300" value="${esc(q)}" placeholder="Ex. un film mélancolique mais pas déprimant, moins de 2 h, à deux" style="flex:1;min-width:240px;min-height:56px;font-size:18px"><button class="btn" style="min-height:56px">Proposer</button></form>
   <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-top:12px">
    <span class="t-ann" id="cqMode">Interprétation locale, sans IA.</span>
    <label class="toggle ai-only"><input type="checkbox" id="cqAI" ${ls.get('cqAI', false) ? 'checked' : ''}> Affiner l'interprétation avec l'IA <span class="t-ann">(votre phrase est envoyée au fournisseur IA, Anthropic)</span></label>
   </div>
   <div id="cqCrit" style="margin-top:22px"></div>
   <div id="cqOut" style="margin-top:28px"></div>
  </div>`);
  $('#cqF').onsubmit = e => { e.preventDefault(); S.wish = $('#cqI').value.trim(); if (S.wish) runWish(); };
  $('#cqAI') && ($('#cqAI').onchange = e => ls.set('cqAI', e.target.checked));
  if (q) runWish(); else $('#cqOut').innerHTML = `<div class="chips">${WISH_EX.map(x => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  $$('[data-ex]').forEach(b => b.onclick = () => { $('#cqI').value = b.dataset.ex; S.wish = b.dataset.ex; runWish(); });
}
async function runWish() {
  WISHC = parseWish(S.wish); const useAI = S.sample && $('#cqAI')?.checked;
  $('#cqMode').textContent = useAI ? 'Interprétation : analyse locale + IA (les films proposés viennent toujours du catalogue).' : 'Interprétation locale, sans IA.';
  if (useAI) { $('#cqOut').innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> L\'IA précise votre demande…</p>'; try { const r = await aiCriteria(S.wish); if (r) mergeAI(WISHC, r); } catch (e) { toast(aiMsg(e)); } }
  drawWish();
}
function drawWish() {
  const C = WISHC; const chips = critChips(C);
  $('#cqCrit').innerHTML = `<div class="t-meta" style="margin-bottom:8px">Critères compris · touchez pour retirer</div><div class="chips">${chips.length ? chips.map(([p, v, n]) => `<button class="chip" data-cp="${esc(p)}" data-cv="${esc(Array.isArray(v) ? '' : v)}">${esc(n)} <span class="x">✕</span></button>`).join('') : '<span class="mut sm">Aucun critère précis reconnu : voici des propositions selon vos goûts.</span>'}</div>
   <div class="chips" style="margin-top:10px">${[['maxRt', 100, 'Moins de 1 h 40'], ['ctx', 'd', 'À deux'], ['ctx', 'a', 'Entre amis'], ['pop', 'rare', 'Peu connu'], ['neg.hi', 6, 'Peu de violence'], ['pos.mo', 'dro', 'Drôle'], ['pos.mo', 'emo', 'Bouleversant']].filter(([p, v]) => !chips.some(c => c[0] === p && String(c[1]) === String(v))).map(([p, v, n]) => `<button class="chip" data-ap="${p}" data-av="${v}">+ ${esc(n)}</button>`).join('')}</div>`;
  $$('[data-cp]').forEach(b => b.onclick = () => { const p = b.dataset.cp; const v = /hi$|^low$/.test(p) ? +b.dataset.cv : b.dataset.cv; critRemove(C, p, v); drawWish(); });
  $$('[data-ap]').forEach(b => b.onclick = () => { const p = b.dataset.ap, v = b.dataset.av; if (p.includes('.')) { const [a, k] = p.split('.'); C[a][k].add(/hi$/.test(p) ? +v : v); } else C[p] = p === 'maxRt' ? +v : v; drawWish(); });
  const { all, picks } = concierge(C);
  if (!picks.length) { $('#cqOut').innerHTML = `<div class="empty">Aucune œuvre du catalogue ne respecte toutes ces contraintes. Retirez un critère ci-dessus pour élargir.</div>`; return; }
  $('#cqOut').innerHTML = `<div class="split" style="grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))">${picks.map(p => pickCard(p)).join('')}</div>
   ${all.length > 3 ? `<section class="sec">${secH('Autres pistes', 'Toujours dans vos critères')}${rowOf(all.filter(x => !picks.some(p => p.f === x.f)).slice(0, 16).map(x => x.f))}</section>` : ''}
   <div class="ai-only" style="margin-top:28px"><button class="btn ghost" id="cqCrit2">Demander l'avis du Critique sur ces trois films</button><div id="cqCritOut" class="crit prose" style="margin-top:14px" hidden></div></div>`;
  picks.forEach(p => { getLite(p.f).then(L => { const el = $(`[data-syn="${CSS.escape(p.f.id)}"]`); if (L?.resume && el && !el.textContent) { el.textContent = L.resume; el.hidden = false; } }); });
  $$('[data-nope]').forEach(b => b.onclick = () => { nope(b.dataset.nope); drawWish(); });
  $$('[data-wl]').forEach(b => b.onclick = () => { const on = toggleWL(b.dataset.wl); b.textContent = on ? '✓ Ma liste' : '+ Ma liste'; });
  $('#cqCrit2') && ($('#cqCrit2').onclick = async () => {
    const out = $('#cqCritOut'); out.hidden = false; out.innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> Le Critique réfléchit…</p>';
    try { await ask(`${CRITIC}\n\nUn spectateur demande : « ${S.wish} ». Contrechamp lui propose : ${picks.map(p => `${p.label} : [[${p.f.t}|${p.f.y}]] de ${p.f.d.join(', ')}`).join(' ; ')}.\nEn 3 courts paragraphes, sans spoiler, dis pour chacun ce qui correspond à sa demande et ce qui pourrait le surprendre. Si l'un te semble mal choisi, dis-le franchement.${S.me ? '\n\nSes goûts :\n' + profileDigest(S.me, 15) : ''}`, { onText: ({ text }) => out.innerHTML = '<div class="t-ann" style="margin-bottom:8px">Texte généré par l\'IA</div>' + md(text) }); } catch (e) { out.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
  });
}
function pickCard(p) {
  const f = p.f; const acc = accroche(f); const syn = synopsisOf(f); const si = seenInfo(f); const rt = durOf(f);
  return `<article class="panel stg" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
   <a href="#film-${esc(f.id)}" style="position:relative;display:block;aspect-ratio:16/9;overflow:hidden" data-bd="${esc(f.id)}">${backHTML(f)}</a>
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
    $('#mOut').innerHTML = `<div class="pairs" style="margin-bottom:24px"><a href="#film-${esc(A.id)}">${backHTML(A)}<span>${esc(title(A))}</span></a><a href="#film-${esc(B.id)}">${backHTML(B)}<span>${esc(title(B))}</span></a></div><div class="grid">${blend(A, B, 24).map(f => card(f)).join('')}</div>`; };
  $('#mF').onsubmit = e => { e.preventDefault(); draw(); }; draw();
}
