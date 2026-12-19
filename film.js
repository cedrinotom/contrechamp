/* Contrechamp — fiche d'une œuvre. Premier écran : photographie, titre, repères, accroche, synopsis visible, émotions, actions.
   Chaque section suivante n'apparaît que si elle a un contenu réel. */
async function viewFilm(id) {
  let f = S.byId.get(id);
  if (!f) {
    setView(`<div class="wrap pt"><h1 class="t-col">Un instant…</h1><p class="mut"><span class="ld"><i></i><i></i></span> Recherche de cette œuvre.</p></div>`);
    const m = id.match(/^(.*)-(\d{4})$/); const guess = (m ? m[1] : id).replace(/-/g, ' ');
    try { f = S.sample ? await ensureFilm(guess, m ? +m[2] : 0) : (m ? addFilm({ t: guess.replace(/\b\w/g, c => c.toUpperCase()), y: +m[2], g: ['dr'], src: 'stub' }) : null); } catch (e) { }
    if (!f) { setView(`<div class="wrap pt"><h1 class="t-col">Œuvre introuvable</h1><p class="mut">Essayez la recherche.</p><a class="btn" href="#explorer">Découvrir</a></div>`); return; }
    if (f.id !== id) { history.replaceState(null, '', '#film-' + f.id); current = 'film-' + f.id; }
  }
  S.state.recent = [f.id, ...(S.state.recent || []).filter(x => x !== f.id)].slice(0, 24); saveState();
  const si = seenInfo(f); const acc = accroche(f); const syn = synopsisOf(f); const rt = durOf(f);
  const alt = titleOpts(f).slice(1); const why = whyFor(f); const warn = beforeYouStart(f);
  const enc = encodeURIComponent;
  const links = [['Letterboxd', `https://letterboxd.com/search/films/${enc(f.t)}/`], ['IMDb', `https://www.imdb.com/find/?q=${enc(f.t + (f.y ? ' ' + f.y : ''))}`], ['AlloCiné', `https://www.allocine.fr/rechercher/?q=${enc(f.fr || f.t)}`], ['JustWatch', `https://www.justwatch.com/fr/recherche?q=${enc(f.fr || f.t)}`]];
  const pair = (S.jeux?.contrechamps || []).map(c => [refFilm(c.a), refFilm(c.b), c.t]).find(([a, b]) => a === f || b === f);
  const unis = (window.UNIVERS.length ? window.UNIVERS : (buildUnivers(), window.UNIVERS)).filter(u => u.films.includes(f));
  const friends = (S.others || []).map(p => [p, p.map.get(f.id)]).filter(x => x[1]);
  const sim = similar(f, 16);
  setView(`
  <section class="hero" style="min-height:min(100vh,940px)">${heroBd(f)}<div class="hin">
   <div class="stg">
    ${genreLine(f)}
    <h1 class="t-film" style="--fit:${fitTitle(title(f))};margin-top:14px">${tt(f)}</h1>
    ${alt.length ? `<div class="mut sm" style="margin-top:10px">${alt.map(esc).join(' · ')} <span class="dim">· touchez le titre pour le traduire</span></div>` : ''}
    <div class="t-meta seps" style="margin-top:16px"><span><b>${esc(f.y)}</b></span>${f.d.length ? `<span>${f.k === 's' ? 'Création' : 'Réalisation'} <b>${f.d.slice(0, 2).map(d => `<a href="#personne-${slug(d)}" style="text-decoration:none">${esc(d)}</a>`).join(', ')}</b></span>` : ''}<span id="fRt">${rt ? '<b>' + rtLabel(rt) + '</b>' + (f.k === 's' ? ' / épisode' : '') : ''}</span>${f.co.length ? `<span>${esc(f.co.map(c => COUNTRIES[c] || c).slice(0, 2).join(', '))}</span>` : ''}</div>
    <p class="t-acc" id="fAcc" style="margin:22px 0 12px;max-width:30ch" ${acc ? '' : 'hidden'}>${esc(acc)}</p>
    <p class="t-syn" id="fSyn" ${syn ? '' : 'hidden'}>${esc(syn)}</p>
    <div class="t-ann" id="fSynSrc"></div>
    ${f.m ? `<div class="moods">${moodsOf(f, 4).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="acts">
     ${window.CC_SITE ? `<button class="btn" id="fTr">${PLAY} Bande-annonce</button>` : ''}
     <button class="btn ${window.CC_SITE ? 'ghost' : ''}" id="fWl" aria-pressed="${si.wl}">${si.wl ? '✓ Dans ma liste' : PLUS + ' Ma liste'}</button>
     ${S.me?.map.has(f.id) ? `<span class="tag" style="min-height:44px;padding:0 16px">Vu sur Letterboxd${si.r ? ' · ' + stars(si.r) : ''}${si.liked ? ' · ♥' : ''}</span>` : `<button class="btn ghost" id="fSeen" aria-pressed="${!!S.state.seen[f.id]}">${S.state.seen[f.id] ? '✓ Déjà vu' : 'Déjà vu'}</button>`}
     <a class="btn ghost" href="#where-anchor" id="fWhereBtn">Où le regarder</a>
    </div>
    <div id="fProvMini" style="margin-top:14px"></div>
   </div>
   <a class="fposter" href="#where-anchor" tabindex="-1" aria-hidden="true"><div class="po" id="fPo" style="view-transition-name:poster">${posterHTML(f, 1)}</div></a>
  </div></section>
  <div class="wrap">
   ${why.length || warn ? `<section class="sec split rv">${why.length ? `<div class="panel"><div class="t-meta" style="margin-bottom:12px">Pourquoi ce film pourrait vous plaire</div><ul class="why">${why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}${warn ? `<div class="panel"><div class="t-meta" style="margin-bottom:12px">À savoir avant de commencer</div><p style="margin:0">${esc(warn)}</p></div>` : ''}</section>` : ''}
   ${f.m ? `<section class="sec rv split"><div>${secH('L\'expérience', 'Profil émotionnel')}<div class="dims">${DIMS.map((n, i) => `<div class="dim"><span>${n}</span><span class="bar" role="img" aria-label="${n} : ${['nulle', 'faible', 'marquée', 'très forte'][f.m.d[i]]}">${[1, 2, 3].map(k => `<i class="${f.m.d[i] >= k ? 'on' : ''}"></i>`).join('')}</span></div>`).join('')}</div></div>
     <div style="padding-top:clamp(0px,4vw,58px)"><div class="t-meta" style="margin:0 0 12px">Indications pratiques</div><div class="chips">${practical(f).map(x => `<span class="tag" style="padding:8px 14px;font-size:14px">${esc(x)}</span>`).join('')}</div>
     ${f.m.mo.length ? `<div class="t-meta" style="margin:22px 0 12px">Ambiances</div><div class="chips">${f.m.mo.map(k => `<span class="tag">${esc(MOODS[k])}</span>`).join('')}</div>` : ''}
     <p class="t-ann" style="margin-top:22px">Évaluation éditoriale Contrechamp (échelle de 0 à 3), et non une donnée communautaire.</p></div></section>` : ''}
   <span id="where-anchor"></span>
   <section class="sec rv" id="whereS" hidden>${secH('<span id="wDate">En France</span>', 'Où le regarder', '', `<a class="btn ghost sm" href="${links[3][1]}" target="_blank" rel="noopener">JustWatch ↗</a>`)}<div class="prov" id="where"></div><p class="mut sm" id="wSubs" hidden></p></section>
   <section class="sec rv" id="awS" hidden>${secH('Prix et nominations', 'Palmarès')}<div id="aw"></div></section>
   <section class="sec rv" id="notesS" hidden>${secH('<span id="nDate">Notes</span>', 'Notes et critiques')}<div class="notes" id="notes"></div><div class="srcs" id="nSrc"></div></section>
   ${window.CC_SITE ? criticBox(f) : ''}
   <section class="sec rv" id="ediS" hidden><div class="split"><div id="edito"></div><div id="perso"></div></div></section>
   <section class="sec rv" id="castS">${secH('Devant et derrière la caméra', 'Distribution')}<div class="cast" id="cast">${[...f.d.map(n => ({ n, role: f.k === 's' ? 'Création' : 'Réalisation' })), ...f.c.map(n => ({ n }))].map(castItem).join('')}</div></section>
   <section class="sec rv">${secH('Couleurs, lieux, lumière', 'Univers visuel')}<div class="split"><div><div class="swatches" aria-label="Palette du film">${['deep', 'surf', 'dom', 'sec', 'acc', 'light'].map(k => `<i style="background:${palOf(f)[k]}"></i>`).join('')}</div><p class="t-ann" style="margin-top:8px">${PAL_ED[f.id] ? 'Palette éditoriale.' : (ls.get('pals', {})[f.id] ? 'Palette extraite des photographies du film.' : 'Palette dérivée de la couleur clé du film.')}</p>
     ${f.m?.ae.length ? `<div class="chips" style="margin-top:16px">${f.m.ae.map(a => `<button class="chip" data-ae="${a}">${esc(AES[a])}</button>`).join('')}</div>` : ''}
     ${unis.length ? `<div class="t-meta" style="margin:22px 0 10px">Présent dans les Univers</div><div class="chips">${unis.map(u => `<a class="chip" href="#univers-${esc(u.id)}">${esc(u.t)}</a>`).join('')}</div>` : ''}</div>
     <div class="gallery" id="gal" hidden></div></div></section>
   <section class="sec rv" id="prodS" hidden>${secH('Source : TMDB', 'Production')}<div class="facts" id="prod"></div></section>
   ${window.CC_SITE ? '' : `<section class="sec rv ai-only" id="anecS">${secH('Recherchées sur le web, avec leurs sources', 'Anecdotes vérifiées')}<div id="anec"><button class="btn ghost" id="anecGo">Chercher des anecdotes sourcées</button><p class="t-ann" style="margin-top:8px">La recherche est faite par l'IA (fournisseur Anthropic) ; seules les anecdotes accompagnées d'une source sont affichées.</p></div></section>`}
   ${sim.length ? `<section class="sec rv">${secH('Même profil, mêmes ambiances', 'Films similaires', '', `<a class="btn ghost sm" href="#comme-${esc(f.id)}">Tout voir</a>`)}${rowOf(sim)}</section>` : ''}
   <div id="tmdbReco"></div>
   ${pair ? (() => { const o = pair[0] === f ? pair[1] : pair[0]; return `<section class="sec rv">${secH('Le Contrechamp', 'Regarder ' + esc(title(f)) + ' avec ' + esc(title(o)))}<div class="pairs"><a href="#film-${esc(f.id)}">${backHTML(f)}<span>${esc(title(f))}</span></a><a href="#film-${esc(o.id)}" data-pv="${esc(o.id)}">${backHTML(o)}<span>${esc(title(o))}</span></a></div><p class="t-acc" style="margin-top:18px;max-width:44ch">${esc(pair[2])}</p></section>`; })() : `<section class="sec rv ai-only" id="pairS">${secH('Le Contrechamp', 'Le film qui lui répond')}<div id="pairOut"><button class="btn ghost" id="pairGo">Proposer un Contrechamp</button><p class="t-ann" style="margin-top:8px">Proposition générée par l'IA, à partir d'une œuvre réelle.</p></div></section>`}
   ${friends.length ? `<section class="sec rv">${secH('Vos amis', 'Ils l\'ont vu')}<div class="chips">${friends.map(([p, x]) => `<span class="tag">${esc(p.name)} · ${x.r ? stars(x.r) : 'vu'}${x.l ? ' ♥' : ''}</span>`).join('')}</div></section>` : ''}
   <section class="sec rv" id="finS" hidden>${secH('Réservé à ceux qui l\'ont vu', 'La fin')}<div id="fin"></div></section>
   <section class="sec rv ai-only">${secH('Réservé à ceux qui l\'ont vu', 'Après le générique')}<div class="spoil panel" style="min-height:180px"><div class="veil" id="afterV"><div><p style="margin:0 0 12px">Cette partie révèle l'intrigue et la fin.</p><button class="btn" id="afterGo">Afficher l'analyse</button></div></div><div class="prose" id="after" style="padding:6px"><p class="mut">…</p></div></div></section>
   <section class="sec"><div class="chips">${links.map(([n, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div></section>
  </div>`, f);

  upgradeBack(f); setAmb(ambFor(f));
  $('#fWl').onclick = () => { const on = toggleWL(f.id); $('#fWl').innerHTML = on ? '✓ Dans ma liste' : PLUS + ' Ma liste'; $('#fWl').setAttribute('aria-pressed', on); toast(on ? 'Ajouté à votre liste' : 'Retiré de votre liste'); };
  const sb = $('#fSeen'); if (sb) sb.onclick = () => { const on = toggleSeen(f.id); sb.textContent = on ? '✓ Déjà vu' : 'Déjà vu'; sb.setAttribute('aria-pressed', on); };
  $('#fWhereBtn').onclick = e => { e.preventDefault(); const w = $('#whereS'); (w.hidden ? $('#where-anchor') : w).scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' }); if (w.hidden) toast('Recherche des plateformes en cours…'); };
  $('#fTr') && ($('#fTr').onclick = () => playTrailer(f));
  $$('[data-ae]').forEach(b => b.onclick = () => { Object.assign(XF, { ae: b.dataset.ae }); location.hash = 'explorer'; });
  $('#anecGo') && ($('#anecGo').onclick = () => genAnec(f));
  $('#pairGo') && ($('#pairGo').onclick = () => genPair(f));
  $('#afterGo') && ($('#afterGo').onclick = () => genAfter(f));
  finMount(f); awMountFilm(f);
  if (window.CC_SITE) wireCritic(f);

  getLite(f).then(L => { if (current !== 'film-' + f.id || !L) return; fillHeroSyn(f, L); gallery(L.backdrops); if (L.cast?.length) $('#cast').innerHTML = castMerge(f, L.cast); });
  const fiche = await getFiche(f.id) || {};
  if (current !== 'film-' + f.id) return;
  if (fiche.live) { renderLive(f, fiche.live); if (window.CC_SITE) renderSite(f, fiche.live); }
  if (fiche.edito) renderEdito(f, fiche.edito); else genEdito(f);
  if (fiche.anec) renderAnec(fiche.anec); if (fiche.pair) renderPair(fiche.pair);
  if (!synopsisOf(f) && !window.CC_SITE) fillSynopsis(f, $('#fSyn'), $('#fRt')).then(() => { if (S.fiches.get(f.id)?.synSrc === 'ia') $('#fSynSrc').textContent = 'Synopsis rédigé par l\'IA de Contrechamp.'; });
  const fresh = fiche.live && (Date.now() - new Date(fiche.live.at || 0).getTime()) < 7 * 864e5 && (!window.CC_SITE || fiche.live.v === 3);
  if (!fresh) genLive(f, !!fiche.live);
  if (S.me && S.sample) renderPerso(f);
}
function castItem(x) { return `<a href="#personne-${slug(x.n)}"><div class="ph">${safeUrl(x.photo) ? `<img src="${esc(x.photo)}" alt="${esc(x.n)}" loading="lazy">` : esc((x.n || '?')[0])}</div><b>${esc(x.n)}</b><small>${esc(x.role || '')}</small></a>`; }
function castMerge(f, cast, dirs) { const D = (dirs?.length ? dirs : f.d.map(n => ({ n }))).map(x => ({ ...x, role: f.k === 's' ? 'Création' : 'Réalisation' })); return [...D, ...cast].map(castItem).join(''); }
function gallery(L) { const g = $('#gal'); if (!g || !L?.length) return; const im = L.slice(1, 6); if (im.length < 3) return; g.hidden = false; g.innerHTML = im.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join(''); }
function fillHeroSyn(f, L) {
  if (L.resume) { const s = $('#fSyn'); if (s) { s.textContent = L.resume; s.hidden = false; $('#fSynSrc').textContent = 'Synopsis : TMDB.'; } }
  if (L.duree && $('#fRt') && !$('#fRt').textContent) $('#fRt').innerHTML = '<b>' + rtLabel(L.duree) + '</b>' + (f.k === 's' ? ' / épisode' : '');
  if (L.backdrops?.[0] && S.daFilm === f.id) extractPal(f, L.backdrops[0]);
}

/* ---------- le regard du Critique (IA, si disponible) ---------- */
async function genEdito(f) {
  const el = $('#edito'); if (!el || !S.sample) return;
  $('#ediS').hidden = false; el.innerHTML = '<div class="t-meta">Le regard du Critique</div><div class="skel" style="height:40px;width:80%;margin-top:14px"></div><div class="skel"></div><div class="skel" style="width:70%"></div>';
  try {
    const v = await askJSON(`${CRITIC}\n\nÉcris la fiche de l'œuvre suivante pour donner envie de la voir, sans rien divulgâcher : ${f.t} (${f.y})${f.fr ? ', titre français ' + f.fr : ''}${f.d.length ? ', de ' + f.d.join(' et ') : ''}${f.c.length ? ', avec ' + f.c.join(', ') : ''}. Type : ${KINDS[f.k]}. Si tu ne connais pas précisément cette œuvre, laisse les champs vides plutôt que d'inventer.\nRéponds en JSON : {"accroche": une question, une situation ou un dilemme en une phrase de 20 mots max (pas une citation), "synopsis": 3 à 5 phrases, situation de départ seulement, "raisons": [3 raisons précises de le regarder, chacune {"t": titre court, "d": 1 phrase concrète}], "contexte": 1 paragraphe sur sa place dans l'histoire du cinéma}`);
    const ed = { accroche: String(v.accroche || '').slice(0, 220), synopsis: String(v.synopsis || '').slice(0, 1200), raisons: (v.raisons || []).slice(0, 4).map(r => ({ t: String(r.t || ''), d: String(r.d || '') })), contexte: String(v.contexte || ''), at: today() };
    await putFiche(f.id, { edito: ed, ...(ed.accroche && !ACC.has(f.id) ? { accroche: ed.accroche } : {}), ...(ed.synopsis && !S.fiches.get(f.id)?.synopsis ? { synopsis: ed.synopsis, synSrc: 'ia' } : {}) });
    if (current === 'film-' + f.id) renderEdito(f, ed);
  } catch (e) { el.innerHTML = `<div class="t-meta">Le regard du Critique</div><p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" id="eTry">Réessayer</button>`; $('#eTry').onclick = () => genEdito(f); }
}
function renderEdito(f, e) {
  const el = $('#edito'); if (!el) return;
  if (!e.raisons?.length && !e.contexte) return; $('#ediS').hidden = false;
  if (!ACC.has(f.id) && e.accroche && $('#fAcc')?.hidden) { const a = $('#fAcc'); a.textContent = e.accroche; a.hidden = false; a.insertAdjacentHTML('afterend', '<div class="t-ann" style="margin:-6px 0 10px">Accroche proposée par l\'IA.</div>'); }
  if (e.synopsis && $('#fSyn')?.hidden) { $('#fSyn').textContent = e.synopsis; $('#fSyn').hidden = false; $('#fSynSrc').textContent = 'Synopsis rédigé par l\'IA de Contrechamp.'; }
  el.innerHTML = `<div class="t-meta" style="margin-bottom:12px">Le regard du Critique</div>${e.raisons.length ? `<ul class="why" style="gap:14px">${e.raisons.map(r => `<li><b>${esc(r.t)}</b><br><span class="mut">${esc(r.d)}</span></li>`).join('')}</ul>` : ''}${e.contexte ? `<div class="t-meta" style="margin:24px 0 8px">Dans l'histoire</div><div class="prose">${md(e.contexte)}</div>` : ''}<p class="t-ann">Texte généré par l'IA (Le Critique), ${esc(frDate(e.at))}.</p>`;
}
async function renderPerso(f) {
  const el = $('#perso'); if (!el) return; $('#ediS').hidden = false;
  const si = seenInfo(f); const k = 'perso:' + f.id + ':' + S.me.n; const c = ls.get(k, null);
  if (c) { el.innerHTML = `<div class="t-meta" style="margin-bottom:12px">Pour vous</div><div class="crit prose">${md(c)}${citedRow(c)}</div>`; return; }
  el.innerHTML = `<div class="t-meta" style="margin-bottom:12px">Pour vous</div><div class="crit"><p class="mut" style="margin:0 0 12px">${si.seen ? 'Ce que ce film dit de vos goûts.' : 'Le Critique compare avec vos notes Letterboxd.'}</p><button class="btn sm" id="pGo">${si.seen ? 'Analyser' : 'Est-ce un film pour moi ?'}</button><p class="t-ann" style="margin-top:8px">Un résumé de vos notes est envoyé au fournisseur d'IA configuré.</p></div>`;
  $('#pGo').onclick = async () => {
    const box = el.querySelector('.crit'); box.innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> Le Critique compare avec vos goûts…</p>';
    try { const { text } = await ask(`${CRITIC}\n\n${profileDigest(S.me, 30)}\n\nŒuvre : ${f.t} (${f.y}) de ${f.d.join(', ')}.${si.seen ? ` Cette personne l'a vue${si.r ? ' et notée ' + si.r + '/5' : ''}. En 1 paragraphe, dis ce que cela révèle de ses goûts, puis conseille 2 œuvres à voir ensuite avec [[Titre|année]].` : ` En 1 paragraphe, dis franchement si elle va l'aimer et pourquoi, en citant ses propres films (avec [[Titre|année]]).`}`, { onText: ({ text }) => { box.innerHTML = md(text); } }); ls.set(k, text); box.classList.add('prose'); box.innerHTML = md(text) + citedRow(text); }
    catch (e) { box.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
  };
}
/* Anecdotes : uniquement celles qui ont une source consultable */
async function genAnec(f) {
  const el = $('#anec'); el.innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> Recherche d\'anecdotes sourcées…</p>';
  try {
    const v = await askJSON(`Cherche sur le web 3 à 5 anecdotes de tournage ou de production vérifiables sur « ${f.t} » (${f.y}${f.d[0] ? ', ' + f.d[0] : ''}). Pour chacune, donne l'URL précise de la page qui l'atteste. Pas de spoiler. N'inclus aucune anecdote sans source. JSON : {"anec": [{"t": anecdote en français en 1 ou 2 phrases, "src": titre de la page, "u": url}]}`, { webSearch: true });
    const A = (v?.anec || []).filter(a => a && a.t && safeUrl(a.u)).slice(0, 5).map(a => ({ t: String(a.t).slice(0, 400), src: String(a.src || a.u).slice(0, 90), u: a.u })); const val = { at: today(), list: A };
    await putFiche(f.id, { anec: val }); if (current === 'film-' + f.id) renderAnec(val);
  } catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}
function renderAnec(a) { const el = $('#anec'); if (!el) return; el.innerHTML = a.list.length ? `<div style="display:grid;gap:10px">${a.list.map(x => `<div class="panel" style="padding:16px 18px"><p style="margin:0 0 6px">${esc(x.t)}</p><a class="t-ann" href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.src)} ↗</a></div>`).join('')}</div><p class="t-ann" style="margin-top:10px">Relevées par recherche web le ${esc(frDate(a.at))}.</p>` : '<p class="mut">Aucune anecdote suffisamment sourcée n\'a été trouvée.</p>'; }
async function genPair(f) {
  const el = $('#pairOut'); el.innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> Le Critique cherche le film qui lui répond…</p>';
  try {
    const v = await askJSON(`${CRITIC}\n\nPropose « le Contrechamp » de ${f.t} (${f.y}) : une œuvre réelle, d'un autre cinéaste, qui lui répond (même thème vu autrement, influence, opposition). JSON : {"t": titre international, "y": année, "txt": 1 à 2 phrases qui expliquent le dialogue entre les deux, sans spoiler}`);
    const o = v?.t ? await ensureFilm(String(v.t), +v.y || 0) : null; if (!o || o === f) throw { code: 'invalid_json' };
    const val = { id: o.id, txt: String(v.txt || '').slice(0, 400) }; await putFiche(f.id, { pair: val }); if (current === 'film-' + f.id) renderPair(val);
  } catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}
function renderPair(p) { const el = $('#pairOut'); const o = S.byId.get(p.id); const f = S.byId.get(current.slice(5)); if (!el || !o || !f) return; el.innerHTML = `<div class="pairs"><a href="#film-${esc(f.id)}">${backHTML(f)}<span>${esc(title(f))}</span></a><a href="#film-${esc(o.id)}">${backHTML(o)}<span>${esc(title(o))}</span></a></div><p class="t-acc" style="margin-top:18px;max-width:44ch">${esc(p.txt)}</p><p class="t-ann">Proposition de l'IA.</p>`; }
async function genAfter(f) {
  $('#afterV').remove(); const el = $('#after'); const c = (await getFiche(f.id))?.after;
  if (c) { el.innerHTML = md(c) + '<p class="t-ann">Analyse générée par l\'IA.</p>'; return; }
  el.innerHTML = '<p class="mut"><span class="ld"><i></i><i></i></span> Le Critique rassemble ses pensées…</p>';
  try { const { text } = await ask(`${CRITIC}\n\nLe spectateur vient de terminer ${f.t} (${f.y}) de ${f.d.join(', ')}. En 3 paragraphes, avec spoilers assumés : ce que signifie la fin, les détails qui prennent sens à la seconde vision, et une question à débattre. Si tu ne connais pas précisément l'œuvre, dis-le en une phrase.`, { onText: ({ text }) => el.innerHTML = md(text) }); putFiche(f.id, { after: text }); el.innerHTML = md(text) + '<p class="t-ann">Analyse générée par l\'IA.</p>'; }
  catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}

/* ---------- notes et plateformes ---------- */
const NOTES = [['imdb', 'IMDb', 10], ['rt', 'Rotten Tomatoes', 100], ['mc', 'Metacritic', 100], ['allo_presse', 'AlloCiné presse', 5], ['allo_spect', 'AlloCiné spectateurs', 5], ['lb', 'Letterboxd', 5]];
async function genLive(f, quiet) { if (window.CC_SITE && window.siteFilm) return siteLive(f, quiet); return genLiveAI(f, quiet); }
async function siteLive(f, quiet) {
  try {
    const d = await window.siteFilm(f);
    if (!d.tmdb && Object.values(d.notes || {}).every(v => v == null) && S.sample) return genLiveAI(f, quiet);
    const T = d.tmdb || {};
    const live = { v: 3, notes: d.notes, abonnement: d.abonnement, gratuit: d.gratuit, location: d.location, salles: '', sources: (d.sources || []).filter(s => safeUrl(s.u)), at: d.at, poster: T.poster || null, backdrop: T.backdrop || null, backdrops: (T.backdrops || []).filter(safeUrl), duree: T.duree || null, saisons: T.saisons || null, resumeTmdb: T.resume || '', cast: T.cast || [], dirs: T.dirs || [], reco: T.reco || [], trailer: safeUrl(T.trailer), prod: T.prod || null };
    if (T.film) { const x = T.film; if (!f.d.length && live.dirs.length) f.d = live.dirs.map(z => z.n); if (!f.c.length && live.cast.length) f.c = live.cast.slice(0, 5).map(z => z.n); if (f.src !== 'base') { if (!f.fr && x.fr) f.fr = x.fr; if ((!f.g.length || (f.g.length === 1 && f.g[0] === 'dr')) && x.g?.length) f.g = x.g; if (!f.co.length && x.co?.length) f.co = x.co; if (f.src === 'stub') f.src = 'tmdb'; persistFilm(f); } }
    if (live.poster) setPoster(f.id, live.poster); if (live.backdrop) setBack(f.id, live.backdrop);
    if (!LITE.has(f.id) && (live.resumeTmdb || live.backdrops.length)) LITE.set(f.id, { v: 2, resume: live.resumeTmdb, duree: live.duree || 0, backdrops: live.backdrops, cast: live.cast.slice(0, 8), trailer: live.trailer });
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) { renderLive(f, live); renderSite(f, live); }
  } catch (e) { if (S.sample) return genLiveAI(f, quiet); }
}
async function genLiveAI(f, quiet) {
  if (!S.sample || window.CC_SITE) return; // sur le site, les IA gratuites n'ont pas accès au web : on ne leur demande jamais de notes ni de disponibilités
  try {
    const v = await askJSON(`Cherche sur le web, pour l'œuvre « ${f.t} » (${f.y})${f.fr ? ', titre français « ' + f.fr + ' »' : ''}${f.d[0] ? ', de ' + f.d[0] : ''} :\n1. ses notes actuelles : IMDb (sur 10), Rotten Tomatoes (Tomatometer en %), Metacritic (Metascore sur 100), AlloCiné presse (sur 5), AlloCiné spectateurs (sur 5), moyenne Letterboxd (sur 5) ;\n2. où la regarder en France aujourd'hui : abonnements SVOD, gratuit, location ou achat numérique, et si elle est en salles.\nNe donne que ce que tu as trouvé ; mets null quand tu ne sais pas.\nRéponds uniquement en JSON : {"notes": {"imdb": nombre|null, "rt": nombre|null, "mc": nombre|null, "allo_presse": nombre|null, "allo_spect": nombre|null, "lb": nombre|null}, "abonnement": [noms], "gratuit": [noms], "location": [noms], "salles": phrase courte ou "", "sources": [{"t": titre de la page, "u": url}]}`, { webSearch: true });
    const num = x => (x === null || x === undefined || x === '' || isNaN(parseFloat(String(x).replace(',', '.')))) ? null : parseFloat(String(x).replace(',', '.'));
    const arr = x => (Array.isArray(x) ? x : []).map(s => String(s).slice(0, 40)).filter(Boolean).slice(0, 10).map(n => ({ n }));
    const sources = (v.sources || []).filter(s => safeUrl(s?.u)).slice(0, 8).map(s => ({ t: String(s.t || s.u).slice(0, 90), u: s.u }));
    const live = { notes: sources.length ? Object.fromEntries(NOTES.map(([k]) => [k, num(v.notes?.[k])])) : {}, abonnement: sources.length ? arr(v.abonnement) : [], gratuit: sources.length ? arr(v.gratuit) : [], location: sources.length ? arr(v.location) : [], salles: String(v.salles || '').slice(0, 200), sources, at: new Date().toISOString(), web: true };
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) renderLive(f, live);
  } catch (e) { }
}
const fmtN = (v, m) => m === 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10).replace('.', ',');
function provItem(p) { const o = typeof p === 'string' ? { n: p } : p; return safeUrl(o.logo) ? `<span class="plogo" title="${esc(o.n)}"><img src="${esc(o.logo)}" alt="${esc(o.n)}" loading="lazy"></span>` : `<span class="plogo txt">${esc(o.n)}</span>`; }
function renderLive(f, L) {
  const vals = NOTES.map(([k, n, m]) => [k, n, m, L.notes?.[k]]).filter(x => x[3] != null);
  const nS = $('#notesS'); if (!nS) return;
  const when = frDate(String(L.at).slice(0, 10)) + (L.web ? ' par recherche web' : '');
  if (vals.length) {
    nS.hidden = false; const me = seenInfo(f).r;
    $('#notes').innerHTML = vals.map(([k, n, m, v]) => `<div class="score"><small>${esc(n)}</small><b>${fmtN(v, m)}<span>${m === 100 ? (k === 'rt' ? '%' : '/100') : '/' + m}</span></b></div>`).join('') + (me ? `<div class="score" style="background:color-mix(in srgb,var(--acc) 18%,transparent)"><small>Vous</small><b>${String(me).replace('.', ',')}<span>/5</span></b></div>` : '');
    $('#nDate').textContent = 'Relevé le ' + when;
    $('#nSrc').innerHTML = L.sources?.length ? 'Sources : ' + L.sources.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(' · ') : '';
  } else nS.hidden = true;
  const groups = [['Abonnement', L.abonnement], ['Gratuit', L.gratuit], ['Location et achat', L.location]].filter(g => g[1]?.length);
  const wS = $('#whereS');
  if (groups.length || L.salles) {
    wS.hidden = false;
    $('#where').innerHTML = groups.map(([t, a]) => `<div class="pgrp"><h3>${t}</h3><div class="plogos">${a.map(provItem).join('')}</div></div>`).join('') + (L.salles ? `<div class="pgrp"><h3>En salles</h3><p style="margin:0" class="sm">${esc(L.salles)}</p></div>` : '');
    $('#wDate').textContent = 'En France · relevé le ' + when;
    const mini = (L.abonnement?.length ? L.abonnement : L.gratuit || []).slice(0, 5);
    if (mini.length && $('#fProvMini')) $('#fProvMini').innerHTML = `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="t-meta">${L.abonnement?.length ? 'Inclus sur' : 'Gratuit sur'}</span><div class="plogos">${mini.map(provItem).join('')}</div></div>`;
    const ab = (L.abonnement || []).map(p => typeof p === 'string' ? p : p.n);
    if (S.state.subs?.length && ab.length) { const ok = ab.some(a => S.state.subs.some(s => norm(s) === norm(a) || norm(a).includes(norm(s)))); const w = $('#wSubs'); w.hidden = false; w.innerHTML = ok ? '<b class="acc">Inclus dans un de vos abonnements.</b>' : 'Pas inclus dans vos abonnements.'; }
  } else { wS.hidden = true; }
}
function renderSite(f, L) {
  if (L.poster) { const el = $('#fPo'); if (el && !el.querySelector('img')) el.innerHTML = imgTag(L.poster, title(f)); }
  if (L.backdrop) $$(`[data-bd="${CSS.escape(f.id)}"]`).forEach(el => { if (!el.querySelector('img')) { el.classList.remove('soft'); el.innerHTML = imgTag(L.backdrop, ''); } });
  if (L.cast?.length || L.dirs?.length) $('#cast').innerHTML = castMerge(f, L.cast || [], L.dirs);
  if (L.backdrops?.length) gallery(L.backdrops);
  if (L.resumeTmdb && $('#fSyn')?.hidden) fillHeroSyn(f, { resume: L.resumeTmdb, duree: L.duree });
  if (L.duree && $('#fRt') && !$('#fRt').textContent) $('#fRt').innerHTML = f.k === 's' ? (L.saisons ? '<b>' + plural(L.saisons, 'saison') + '</b>' : '') : '<b>' + rtLabel(L.duree) + '</b>';
  const P = L.prod; if (P && (P.studios?.length || P.sortie)) {
    const fx = [P.sortie && ['Sortie', frDate(P.sortie)], P.studios?.length && ['Production', P.studios.join(', ')], P.langue && ['Langue originale', (new Intl.DisplayNames(['fr'], { type: 'language' }).of(P.langue) || P.langue)], P.budget && ['Budget', new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(P.budget)], P.recettes && ['Recettes mondiales', new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(P.recettes)], P.episodes && ['Épisodes', P.episodes]].filter(Boolean);
    $('#prodS').hidden = false; $('#prod').innerHTML = fx.map(([k, v]) => `<div class="panel" style="padding:14px 18px"><small>${k}</small><b>${esc(v)}</b></div>`).join('');
  }
  const R = (L.reco || []).filter(x => x.t && x.y).map(x => tmdbToFilm(x)).filter(x => x !== f);
  if (R.length && $('#tmdbReco')) { $('#tmdbReco').innerHTML = `<section class="sec">${secH('D\'après les spectateurs de TMDB', 'Souvent regardés ensuite')}${rowOf(R)}</section>`; R.forEach(x => x.src === 'tmdb' && persistFilm(x)); }
}

/* ---------- La fin : explication rédigée par Contrechamp, sinon fin de l'intrigue d'après Wikipédia ----------
   Le bouton n'apparaît que si un texte existe vraiment. Il faut le toucher deux fois : la première arme, la seconde révèle. */
let FINS = null;
const finsP = () => FINS || (FINS = fetch('fins.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
async function finMount(f) {
  const sec = $('#finS'); if (!sec || !f) return;
  const E = f.tm ? (await finsP())[f.tm] : null;
  let kind = E ? 'edito' : null;
  if (!kind && window.CC_SITE && f.tm && f.k !== 's') { try { const j = await fetch('/api/wiki?check=1&tm=' + f.tm).then(r => r.ok ? r.json() : {}); if (j.ok) kind = 'wiki'; } catch { } }
  if (!kind || !sec.isConnected || current !== 'film-' + f.id) return;
  sec.hidden = false;
  if (kind === 'edito') $('#afterV')?.closest('section')?.remove();
  const label = kind === 'edito' ? 'Découvrir l\'explication de la fin' : 'Découvrir la fin (résumé Wikipédia)';
  const box = $('#fin');
  box.innerHTML = `<div class="fin panel"><p class="mut" style="margin:0 0 14px">${kind === 'edito' ? 'Ce que montre la dernière partie du film, et les lectures possibles. Analyse de la rédaction.' : 'La fin de l\'intrigue telle que la résume Wikipédia.'}</p><button class="btn fin-b" id="finB">${label}</button><div class="fin-bar" aria-hidden="true"><i></i></div><div id="finT" aria-live="polite"></div></div>`;
  const b = $('#finB'), wrap = $('.fin', box); let armed = false, T = null;
  const disarm = () => { armed = false; wrap.classList.remove('arm'); b.textContent = label; };
  b.onclick = async () => {
    if (!armed) { armed = true; wrap.classList.add('arm'); b.textContent = '⚠ Attention, cela dévoile la fin. Touchez encore pour lire.'; navigator.vibrate?.(20); clearTimeout(T); T = setTimeout(disarm, 4000); return; }
    clearTimeout(T); b.remove(); $('.fin-bar', box)?.remove(); const out = $('#finT');
    if (kind === 'edito') { out.innerHTML = `<div class="fin-tx"><h3>Ce qui se passe</h3><p>${esc(E.q)}</p><h3>Ce que ça veut dire</h3><p>${esc(E.a)}</p><p class="t-ann">Analyse de la rédaction de Contrechamp. D'autres lectures existent : c'est aussi le plaisir d'une fin ouverte.</p></div>`; return; }
    out.innerHTML = '<span class="spin"></span>';
    try {
      const j = await fetch('/api/wiki?tm=' + f.tm).then(r => r.json()); if (!j.ok) throw 0;
      const P = a => a.map(x => `<p>${esc(x)}</p>`).join('');
      out.innerHTML = `<div class="fin-tx" ${j.lang === 'en' ? 'lang="en"' : ''}>${j.lang === 'en' ? '<p class="t-ann" lang="fr">Wikipédia en français ne résume pas l\'intrigue de ce film : voici le résumé en anglais.</p>' : ''}<h3>${j.lang === 'en' ? 'How it ends' : 'Comment ça se termine'}</h3>${P(j.ending)}${j.paras.length ? `<details><summary lang="fr">Lire tout le résumé de l'intrigue</summary>${P(j.paras)}${P(j.ending)}</details>` : ''}
        <p class="t-ann" lang="fr">Extrait de l'article « <a href="${esc(j.url)}" target="_blank" rel="noopener">${esc(j.title)}</a> » de Wikipédia, section « ${esc(j.section)} », sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Ce n'est pas une analyse : c'est le récit des événements.</p></div>`;
    } catch { out.innerHTML = '<p class="mut">Wikipédia ne répond pas pour le moment. Réessayez plus tard.</p>'; }
  };
}
