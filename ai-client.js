/* Contrechamp — interfaces de l'intelligence : Concierge conversationnel, « J'ai oublié le titre », Critique, Programmateur, Maître du jeu.
   Toutes passent par /api/ai : une IA gratuite (si configurée) ou le moteur maison de Contrechamp, côté serveur.
   L'interface indique toujours qui a compris la demande et qui a choisi les films. */
const AIS = { ok: null };
async function aiPost(body, signal) {
  const r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Erreur ' + r.status), { code: j.code || 'ai_error', status: r.status });
  AIS.ok = true; return j;
}
const aiDown = e => e.code === 'no_ai' ? (e.message || 'Cette fonction a besoin d\'une IA gratuite, qui n\'est pas configurée sur ce site.') : e.code === 'rate_limited' ? 'Trop de demandes en peu de temps : réessayez dans un moment.' : e.code === 'timeout' ? 'Le mode intelligent a mis trop de temps à répondre.' : e.code === 'no_catalog' ? 'La base de films n\'est pas encore importée sur ce site.' : 'Le mode intelligent est temporairement indisponible.';
function tasteForAI() {
  const W = taste(); const top = (o, n, pos = true) => Object.entries(o).filter(x => pos ? x[1] > 0 : x[1] < 0).sort((a, b) => pos ? b[1] - a[1] : a[1] - b[1]).slice(0, n).map(x => x[0]);
  const prefs = { moods: top(W.mo, 6), genres: top(W.g, 5), avoid: top(W.mo, 4, false) };
  const fav = likedFilms().slice(0, 8).map(f => `${f.t} (${f.y})`);
  const txt = [fav.length && 'Films aimés : ' + fav.join(', '), prefs.moods.length && 'ambiances appréciées : ' + prefs.moods.map(k => MOODS[k]).join(', '), prefs.avoid.length && 'à éviter : ' + prefs.avoid.map(k => MOODS[k]).join(', '), S.state.manual?.free && 'en ses mots : ' + S.state.manual.free].filter(Boolean).join(' ; ');
  return { prefs, prefsText: txt.slice(0, 600) };
}
const seenTm = () => S.films.filter(f => f.tm && isSeen(f.id)).map(f => f.tm).slice(0, 6000);
const ROLE = { evident: ['Le choix évident', 'Le plus sûr pour ce soir'], pepite: ['La pépite', 'Moins connu, tout aussi juste'], pari: ['Le pari', 'Plus inattendu, toujours fidèle à votre envie'] };
function filmFromBrief(b) { let f = (b.id && S.byId.get(b.id)) || CAT.byTm.get(b.tm); if (f) return f; f = addFilm({ id: b.id || undefined, t: b.t, fr: b.fr, y: b.y, d: b.d || [], c: b.c || [], g: b.g || [], co: b.co || [], k: b.k || 'f', src: 'ai' }); Object.assign(f, { tm: b.tm, p: b.p, b: b.b, rt: b.rt, v: b.v, vc: b.vc }); if (!f.m && b.e) f.m = { pop: popBucket(b.vc || 0), rt: b.rt, d: [...String(b.e)].map(Number), mo: b.m || [], ae: [], cx: '', auto: true }; CAT.byTm.set(b.tm, f); return f; }

/* ---------- critères actifs : affichage et retrait ---------- */
const CRIT_LABEL = {
  positiveGenres: v => GENRES[v]?.n, negativeGenres: v => 'Sans ' + (GENRES[v]?.n || v).toLowerCase(), desiredEmotions: v => MOODS[v], undesiredEmotions: v => 'Pas ' + (MOODS[v] || v).toLowerCase(),
  positiveThemes: v => v, negativeThemes: v => 'Sans : ' + v, requiredElements: v => v, excludedElements: v => 'Sans : ' + v, visualStyle: v => 'Esthétique : ' + v, preferredAspects: v => v,
  providers: v => 'Sur ' + v, countries: v => COUNTRIES[v] || v, languages: v => 'Langue : ' + v, referenceMovies: v => 'Comme ' + v.title + (v.aspect ? ' (' + v.aspect + ')' : '')
};
function critList(I) {
  if (!I) return []; const L = [];
  for (const [k, fn] of Object.entries(CRIT_LABEL)) (I[k] || []).forEach((v, i) => { const t = fn(v); if (t) L.push([k, i, t]); });
  const sc = [['maxRuntime', I.maxRuntime && 'Moins de ' + rtLabel(I.maxRuntime)], ['minRuntime', I.minRuntime && 'Plus de ' + rtLabel(I.minRuntime)], ['minYear', I.minYear && 'Après ' + I.minYear], ['maxYear', I.maxYear && 'Avant ' + I.maxYear], ['pace', I.pace && 'Rythme ' + { lent: 'lent', modere: 'modéré', rapide: 'rapide' }[I.pace]], ['complexity', I.complexity && 'Complexité ' + { faible: 'faible', moderee: 'modérée', elevee: 'élevée' }[I.complexity]], ['violenceTolerance', I.violenceTolerance && I.violenceTolerance !== 'elevee' && 'Violence ' + { aucune: 'exclue', faible: 'faible au plus', moderee: 'modérée au plus' }[I.violenceTolerance]], ['viewingContext', I.viewingContext && { seul: 'Seul', couple: 'À deux', amis: 'Entre amis', famille: 'En famille' }[I.viewingContext]], ['familiarity', I.familiarity && (I.familiarity === 'connu' ? 'Films connus' : 'Films méconnus')], ['attention', I.attention === 'faible' && 'Sans trop d\'attention']];
  sc.forEach(([k, t]) => t && L.push([k, -1, t]));
  if (I.excludeWatched === false) L.push(['excludeWatched', -1, 'Revoir des films déjà vus']);
  return L;
}
function critDrop(I, k, i) { if (i >= 0) I[k].splice(i, 1); else if (k === 'excludeWatched') I[k] = true; else I[k] = typeof I[k] === 'number' ? 0 : ''; }

/* ---------- Concierge ---------- */
let CONV = null;
function convLoad() { CONV = CONV || ls.get('conv', null) || { msgs: [], criteria: null, shown: [], snaps: [], result: null, mode: '' }; return CONV; }
function convSave() { ls.set('conv', { ...CONV, snaps: CONV.snaps.slice(-6) }); }
function viewConcierge() {
  const C = convLoad(); const start = S.wish; S.wish = '';
  setView(`<div class="wrap pt concierge">
   <div class="sech"><div><div class="t-meta">Le Concierge</div><h1 class="t-film" style="--fit:7vw;margin-top:10px">Qu'est-ce qu'on regarde ?</h1></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="#oublie">J'ai oublié un titre</a><button class="btn ghost sm" id="cvReset">Nouvelle conversation</button></div></div>
   <div class="cv-grid"><div class="cv-main">
    <div class="cv-msgs" id="cvMsgs" aria-live="polite"></div>
    <form id="cvF" class="cv-input mat-glass"><textarea id="cvI" rows="1" maxlength="1200" placeholder="Décrivez votre envie…" aria-label="Votre demande"></textarea><button class="btn accent" id="cvGo">Envoyer</button></form>
    <div class="chips" id="cvEx" style="margin-top:10px">${['Un thriller qui met mal à l\'aise comme Nocturnal Animals, mais pas d\'horreur', 'Un film qui fait pleurer, sans maladie ni animal qui meurt', 'Une esthétique de vacances en Italie, nostalgique', 'Un film intelligent devant lequel on peut manger et discuter'].map(x => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div id="cvOut"></div>
   </div>
   <aside class="cv-side mat-satin"><div class="t-meta">Critères actifs</div><div id="cvCrit" class="chips" style="margin-top:10px"></div>
    <div class="cv-tools"><button class="btn ghost sm" id="cvUndo">Sélection précédente</button><button class="btn ghost sm" id="cvSave">Enregistrer la recherche</button><button class="btn ghost sm" id="cvKeep">Ajouter à mes goûts permanents</button></div>
    <p class="t-ann" id="cvMode"></p>
    ${(S.state.savedSearches || []).length ? `<div class="t-meta" style="margin-top:18px">Recherches enregistrées</div><div class="chips" style="margin-top:8px">${S.state.savedSearches.map((s, i) => `<button class="chip" data-ss="${i}">${esc(s.label)}</button>`).join('')}</div>` : ''}
   </aside></div></div>`);
  drawConv();
  const send = v => { v = String(v || '').trim(); if (!v) return; $('#cvI').value = ''; convTurn(v); };
  $('#cvF').onsubmit = e => { e.preventDefault(); send($('#cvI').value); };
  $('#cvI').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('#cvI').value); } };
  $('#cvI').oninput = e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(180, e.target.scrollHeight) + 'px'; };
  $$('#cvEx [data-ex]').forEach(b => b.onclick = () => send(b.dataset.ex));
  $('#cvReset').onclick = () => { CONV = { msgs: [], criteria: null, shown: [], snaps: [], result: null, mode: '' }; convSave(); drawConv(); };
  $('#cvUndo').onclick = () => { const s = CONV.snaps.pop(); if (!s) return toast('Aucune sélection précédente'); Object.assign(CONV, s); convSave(); drawConv(); };
  $('#cvSave').onclick = () => { if (!CONV.criteria) return toast('Faites d\'abord une recherche'); S.state.savedSearches = [{ label: (CONV.msgs.find(m => m.role === 'user')?.content || 'Recherche').slice(0, 40), criteria: CONV.criteria, msgs: CONV.msgs.slice(-6) }, ...(S.state.savedSearches || [])].slice(0, 12); saveState(); toast('Recherche enregistrée'); };
  $('#cvKeep').onclick = () => { const I = CONV.criteria; if (!I) return; const M = S.state.manual = S.state.manual || { love: [], hate: [], moods: {}, genres: {} }; (I.desiredEmotions || []).forEach(k => M.moods[k] = 1); (I.undesiredEmotions || []).forEach(k => M.moods[k] = -1); (I.positiveGenres || []).forEach(k => M.genres[k] = 1); (I.negativeGenres || []).forEach(k => M.genres[k] = -1); saveState(); TASTE = null; toast('Ces préférences sont désormais dans votre profil'); };
  $$('[data-ss]').forEach(b => b.onclick = () => { const s = S.state.savedSearches[+b.dataset.ss]; CONV = { msgs: s.msgs, criteria: s.criteria, shown: [], snaps: [], result: null, mode: '' }; convTurn('Relance cette recherche.', true); });
  if (start) send(start); else $('#cvI').focus({ preventScroll: true });
}
function drawConv() {
  const C = CONV;
  $('#cvMsgs').innerHTML = C.msgs.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? esc(m.content) : md(m.content)}</div>`).join('');
  const L = critList(C.criteria);
  $('#cvCrit').innerHTML = L.length ? L.map(([k, i, t]) => `<button class="chip" data-ck="${k}" data-ci="${i}" aria-label="Retirer le critère ${esc(t)}">${esc(t)} <span class="x">✕</span></button>`).join('') : '<span class="mut sm">Les critères compris s\'afficheront ici, modifiables d\'un toucher.</span>';
  $$('#cvCrit [data-ck]').forEach(b => b.onclick = () => { const k = b.dataset.ck, i = +b.dataset.ci; const t = b.textContent.replace('✕', '').trim(); critDrop(C.criteria, k, i); convTurn(`(Retirez le critère « ${t} ».)`, true); });
  $('.cv-side')?.classList.toggle('empty', !L.length);
  $('#cvMode').textContent = C.mode ? `Demande comprise par : ${C.mode}. Films vérifiés dans la base Contrechamp.` : '';
  drawResult();
}
function drawResult() {
  const R = CONV.result; const out = $('#cvOut'); if (!out) return;
  if (!R) { out.innerHTML = ''; return; }
  if (R.wait) { out.innerHTML = `<div class="cv-wait"><span class="ld"><i></i><i></i></span><span>${esc(R.wait)}</span></div>`; return; }
  if (R.relaxed) { out.innerHTML = `<div class="empty"><p>Aucun film ne respecte toutes ces contraintes à la fois.</p>${R.relaxed.length ? `<p>Pour élargir : ${R.relaxed.slice(0, 3).map(x => `<button class="chip" data-relax="${esc(x.constraint)}">lever « ${esc(x.constraint)} » (${x.wouldGive} films)</button>`).join(' ')}</p>` : ''}</div>`; $$('[data-relax]').forEach(b => b.onclick = () => convTurn(`Assouplis la contrainte « ${b.dataset.relax} ».`)); return; }
  if (!R.picks?.length) { out.innerHTML = ''; return; }
  out.innerHTML = `${R.summary ? `<p class="t-acc" style="margin:26px 0 14px">${esc(R.summary)}</p>` : ''}${R.unmet ? `<p class="t-ann">${esc(R.unmet)}</p>` : ''}
   <div class="picks">${R.picks.map((p, i) => aiPick(p, i)).join('')}</div>
   ${R.others?.length ? `<section class="sec">${secH('Autres pistes', 'Toujours dans vos critères')}${rowOf(R.others.map(filmFromBrief))}</section>` : ''}
   <p class="t-ann" style="margin-top:16px">${R.source === 'local' ? 'Recherche locale dans votre navigateur (le serveur était injoignable).' : `Demande comprise par : ${esc(R.understoodBy || R.provider || '')}. Sélection et justifications : ${esc(R.pickedBy || R.provider || '')}${/Moteur/.test(R.pickedBy || R.provider || '') ? ' (faits tirés des fiches ; ambiances estimées automatiquement pour la plupart des films)' : ''}. Tous les films proposés existent dans la base.`}</p>`;
  $$('[data-pk]', out).forEach(b => b.onclick = () => { const [a, id] = b.dataset.pk.split('|'); const f = S.byId.get(id);
    if (a === 'wl') { const on = toggleWL(id); b.textContent = on ? '✓ À voir' : '+ À voir'; }
    if (a === 'seen') { toggleSeen(id); convTurn(`J'ai déjà vu ${title(f)}, remplace-le.`); }
    if (a === 'no') { nope(id); convTurn(`Pas ${title(f)}, propose autre chose à la place.`); }
  });
}
function aiPick(p, i) {
  const f = filmFromBrief(p.film); const [lab, sub] = ROLE[p.role] || ROLE.evident; const acc = accroche(f); const rt = f.rt || durOf(f);
  const prov = p.prov && [...(p.prov.sub || []), ...(p.prov.free || [])].slice(0, 4);
  return `<article class="pick mat-tint" style="--d:${i * .08}s">
   <a class="pick-ph" href="#film-${esc(f.id)}" aria-label="${esc(title(f))}">${backHTML(f, '(max-width:600px) 92vw, 420px')}<span class="pick-po po">${posterHTML(f)}</span></a>
   <div class="pick-in"><div class="t-meta acc">${esc(lab)}</div><div class="sm dim">${esc(sub)}</div>
    <h3><a href="#film-${esc(f.id)}">${tt(f)}</a></h3>
    <div class="t-meta seps"><span>${f.y}</span>${f.d[0] ? `<button class="lnk" data-pn="${esc(f.d[0])}">${esc(f.d[0])}</button>` : ''}${rt ? `<span>${rtLabel(rt)}</span>` : ''}</div>
    ${acc ? `<p class="t-acc" style="font-size:20px">${esc(acc)}</p>` : ''}
    ${p.ov ? `<p class="sm mut clamp4">${esc(p.ov)}</p>` : ''}
    ${f.m?.mo?.length ? `<div class="chips">${f.m.mo.slice(0, 3).map(k => `<span class="tag">${esc(MOODS[k])}</span>`).join('')}</div>` : ''}
    ${p.why ? `<p class="pick-why">${esc(p.why)}</p>` : p.match?.length ? `<ul class="why sm">${p.match.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${p.caution ? `<p class="pick-warn"><b>À savoir :</b> ${esc(p.caution)}</p>` : ''}
    ${prov?.length ? `<div class="plogos" title="Disponibilités en France (JustWatch via TMDB)">${prov.map(([n, l]) => l && window.CC_SITE ? `<span class="plogo" title="${esc(n)}"><img src="${TMI(l, 'w92')}" alt="${esc(n)}" loading="lazy"></span>` : `<span class="plogo txt">${esc(n)}</span>`).join('')}</div>` : ''}
    <div class="pick-acts"><a class="btn sm" href="#film-${esc(f.id)}">Découvrir</a><button class="btn ghost sm" data-pk="wl|${esc(f.id)}">${seenInfo(f).wl ? '✓ À voir' : '+ À voir'}</button><button class="btn ghost sm" data-pk="seen|${esc(f.id)}">Déjà vu</button><button class="btn ghost sm" data-pk="no|${esc(f.id)}">Pas celui-ci</button></div>
   </div></article>`;
}
let CV_CTL = null;
async function convTurn(text, silent) {
  const C = CONV; if (C.result?.picks) C.snaps.push({ msgs: C.msgs.slice(), criteria: JSON.parse(JSON.stringify(C.criteria)), shown: C.shown.slice(), result: C.result, mode: C.mode });
  C.msgs.push({ role: 'user', content: text }); C.result = { wait: 'Le Concierge réfléchit à votre demande…' }; drawConv();
  CV_CTL?.abort(); const ctl = CV_CTL = new AbortController();
  if (CAT.state !== 'ready') await loadCatalog();
  const T = tasteForAI();
  try {
    const j = await aiPost({ mode: 'concierge', messages: C.msgs.filter(m => !m.local).slice(-10), criteria: C.criteria, shown: C.shown, seen: seenTm(), prefs: T.prefs, prefsText: T.prefsText }, ctl.signal);
    C.criteria = j.criteria; C.mode = j.understoodBy || j.provider || '';
    if (j.clarify) { C.msgs.push({ role: 'assistant', content: j.clarify }); C.result = null; }
    else if (j.empty) { C.msgs.push({ role: 'assistant', content: (j.understood ? j.understood + ' ' : '') + 'Aucun film de la base ne respecte toutes ces contraintes.' }); C.result = { relaxed: j.relaxed || [] }; }
    else { C.shown = j.picks.map(p => ({ tm: p.film.tm, t: p.film.t, y: p.film.y, rt: p.film.rt })); C.msgs.push({ role: 'assistant', content: (j.understood || '') + (j.picks.length ? ' Je vous propose ' + j.picks.map(p => `[[${p.film.t}|${p.film.y}]]`).join(', ') + '.' : '') }); C.result = j; }
  } catch (e) {
    if (e.name === 'AbortError') return;
    // serveur injoignable (hors ligne…) : recherche locale dans le navigateur, signalée comme telle
    const W = parseWish(C.msgs.filter(m => m.role === 'user').map(m => m.content).join('. '));
    const R = concierge(W); C.mode = 'recherche locale du navigateur'; C.criteria = null;
    C.msgs.push({ role: 'assistant', local: true, content: `${aiDown(e)} Voici une recherche algorithmique à partir des mots reconnus${critChips(W).length ? ' : ' + critChips(W).map(x => x[2].toLowerCase()).join(', ') : ''}.` });
    C.result = R.picks.length ? { source: 'local', picks: R.picks.map((p, i) => ({ role: ['evident', 'pepite', 'pari'][i], why: '', caution: '', match: p.why, film: { ...p.f, id: p.f.id } })), others: R.all.slice(3, 14).map(x => x.f) } : { relaxed: [] };
  }
  convSave(); if (current === 'concierge') drawConv();
}

/* ---------- J'ai oublié le titre ---------- */
let FG = { msgs: [], res: null };
function viewForgot() {
  const start = S.forgot; S.forgot = '';
  setView(`<div class="wrap pt"><div class="t-meta">Retrouver un film</div><h1 class="t-film" style="--fit:7vw;margin-top:10px">J'ai oublié le titre</h1>
   <p class="t-syn" style="margin-top:10px">Racontez tout ce dont vous vous souvenez : une scène, un acteur, un lieu, une époque, une couleur. Plusieurs hypothèses vous seront proposées, avec ce qui correspond et ce qui reste incertain.</p>
   <form id="fgF" class="cv-input mat-glass" style="margin-top:20px"><textarea id="fgI" rows="3" maxlength="1500" placeholder="Ex. une personne découvre que sa vie est filmée depuis qu'elle est petite…">${esc(start || '')}</textarea><button class="btn accent">Chercher</button></form>
   <div id="fgMsgs" class="cv-msgs" style="margin-top:14px"></div><div id="fgOut" style="margin-top:20px"></div></div>`);
  $('#fgF').onsubmit = e => { e.preventDefault(); const v = $('#fgI').value.trim(); if (!v) return; $('#fgI').value = ''; forgotTurn(v); };
  if (start) { $('#fgI').value = ''; forgotTurn(start); }
  else if (FG.res) drawForgot();
}
async function forgotTurn(v) {
  FG.msgs.push({ role: 'user', content: v }); FG.res = { wait: true }; drawForgot();
  try { const j = await aiPost({ mode: 'forgot', messages: FG.msgs.slice(-6) }); FG.res = j; if (j.question) FG.msgs.push({ role: 'assistant', content: j.question }); }
  catch (e) {
    let alt = [];
    if (window.CC_SITE && e.code !== 'no_catalog') { try { const r = await fetch('/api/search?mode=text&q=' + encodeURIComponent(FG.msgs.filter(m => m.role === 'user').map(m => m.content).join(' '))); alt = r.ok ? (await r.json()).text || [] : []; } catch { } }
    FG.res = { down: aiDown(e), alt };
  }
  drawForgot();
}
function drawForgot() {
  const out = $('#fgOut'); if (!out) return; const R = FG.res;
  $('#fgMsgs').innerHTML = FG.msgs.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.content)}</div>`).join('');
  if (R?.wait) { out.innerHTML = '<div class="cv-wait"><span class="ld"><i></i><i></i></span><span>Recherche dans vos souvenirs…</span></div>'; return; }
  if (R?.down) { out.innerHTML = `<div class="empty"><p>${esc(R.down)}</p>${R.alt?.length ? `<p class="sm">Correspondances trouvées par simple recherche dans les synopsis (sans interprétation) :</p><div class="sh-grid">${R.alt.map(x => { const f = S.byId.get(x.id) || CAT.byTm.get(x.tm); return f ? `<button class="sh-mini" data-film="${esc(f.id)}"><div class="po">${posterHTML(f)}</div><span>${esc(title(f))}</span><small>${f.y}</small></button>` : ''; }).join('')}</div>` : ''}</div>`; return; }
  if (!R?.hypotheses) { out.innerHTML = ''; return; }
  out.innerHTML = R.hypotheses.length ? `<div class="hyps">${R.hypotheses.map(h => { const f = filmFromBrief(h.film); return `<article class="hyp mat-satin"><button class="hyp-po po" data-film="${esc(f.id)}" aria-label="${esc(title(f))}">${posterHTML(f)}</button><div><div class="t-meta"><span class="conf conf-${h.confidence.replace(' ', '-')}">${esc(h.confidence === 'probable' ? 'Hypothèse probable' : h.confidence === 'possible' ? 'Hypothèse possible' : 'Hypothèse peu probable')}</span>${h.inBase ? '' : ' · hors base'}</div><h3><button class="lnk" data-film="${esc(f.id)}">${esc(title(f))}</button> <span class="dim">(${f.y})</span></h3>${h.matches.length ? `<ul class="hy-ok">${h.matches.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}${h.uncertain.length ? `<ul class="hy-q">${h.uncertain.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}</div></article>`; }).join('')}</div>${R.question ? `<p class="t-acc" style="margin-top:18px">${esc(R.question)}</p><p class="t-ann">Répondez dans le champ ci-dessus pour affiner.</p>` : ''}}<p class="t-ann">Hypothèses : ${esc(R.provider || '')}${/Moteur/.test(R.provider || '') ? ' — correspondances entre vos souvenirs et les fiches (synopsis, mots-clés, distribution)' : ''}.</p>`
    : '<div class="empty">Aucune hypothèse n\'a pu être vérifiée. Ajoutez un détail : une époque, un acteur, un pays, une scène.</div>';
}

/* ---------- Critique sur la fiche ---------- */
function criticBox(f) {
  return `<section class="sec rv" id="critS">${secH('Le Critique', 'Une question sur ce film ?')}<div class="mat-satin" style="padding:20px;border-radius:var(--r2)"><div class="chips" id="crMode"><button class="chip" data-sp="0" aria-pressed="true">Avant de le voir (sans spoiler)</button><button class="chip" data-sp="1" aria-pressed="false">Je l'ai vu (révélations autorisées)</button></div>
   <form id="crF" class="cv-input" style="margin-top:12px"><input id="crI" type="text" maxlength="500" placeholder="Est-il vraiment réussi ? Que signifie la fin ? Pourquoi ce choix de mise en scène ?"><button class="btn accent">Demander</button></form><div id="crOut" class="prose" style="margin-top:14px"></div></div></section>`;
}
function wireCritic(f) {
  let sp = false; $$('#crMode [data-sp]').forEach(b => b.onclick = () => { sp = b.dataset.sp === '1'; $$('#crMode [data-sp]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#crF').onsubmit = async e => { e.preventDefault(); const q = $('#crI').value.trim(); if (!q) return; const out = $('#crOut'); out.innerHTML = '<div class="cv-wait"><span class="ld"><i></i><i></i></span><span>Le Critique réfléchit…</span></div>';
    try { const j = await aiPost({ mode: 'critic', spoilers: sp, film: { tm: f.tm || 0, t: f.t, y: f.y, d: f.d }, messages: [{ role: 'user', content: q }] }); out.innerHTML = `<div class="t-ann">${sp ? 'Réponse avec révélations' : 'Réponse sans spoiler'} · texte rédigé par ${esc(j.provider || 'une IA')} ; les titres cités sont vérifiés</div>` + mdLinks(j.text, j.links); }
    catch (err) { out.innerHTML = `<p class="mut">${esc(aiDown(err))}</p>`; } };
}
/* Texte de l'IA avec liens vérifiés : un titre non identifié reste en texte simple */
function mdLinks(text, links = {}) {
  const t = String(text || '').replace(/\[\[([^\]|]{1,120})(?:\|(\d{4}))?\]\]/g, (m, a, y) => { const L = links[a + '|' + (y || '')]; if (!L) return '__P__' + a + (y ? ` (${y})` : '') + '__E__'; const f = L.id && S.byId.get(L.id) ? S.byId.get(L.id) : filmFromBrief({ ...L, d: [], c: [], g: [], co: [] }); return `[[${f.t}|${f.y}]]`; });
  return md(t).replace(/__P__(.*?)__E__/g, '<i>$1</i>');
}

/* ---------- Programmateur (dans les Univers) ---------- */
function programmerBox() {
  return `<section class="sec rv"><div class="mat-tint prog-box">${secH('Le Programmateur', 'Composez votre propre parcours', 'Un pays, un cinéaste, un genre, un week-end : un programme progressif de films réels, avec le suivi de vos visionnages.')}
   <form id="pgF" class="cv-input"><input id="pgI" type="text" maxlength="300" placeholder="Découvrir le cinéma italien en dix films · Comprendre Christopher Nolan · Un week-end de thrillers psychologiques"><button class="btn accent">Composer</button></form><div id="pgOut" style="margin-top:16px"></div>
   ${(S.state.programs || []).length ? `<div class="t-meta" style="margin-top:18px">Vos parcours</div><div class="chips" style="margin-top:8px">${S.state.programs.map((p, i) => `<button class="chip" data-prg="${i}">${esc(p.title)} · ${p.ids.filter(id => isSeen(id)).length}/${p.ids.length}</button>`).join('')}</div>` : ''}</div></section>`;
}
function wireProgrammer() {
  const show = P => { $('#pgOut').innerHTML = `<h3 class="t-col" style="font-size:30px">${esc(P.title)}</h3>${P.intro ? `<p class="mut">${esc(P.intro)}</p>` : ''}<ol class="prog-list">${P.items.map((it, i) => { const f = filmFromBrief(it.film); return `<li><button class="sh-mini" data-film="${esc(f.id)}"><div class="po">${posterHTML(f)}</div></button><div><b>${i + 1}. <button class="lnk" data-film="${esc(f.id)}">${esc(title(f))}</button></b> <span class="dim">${f.y}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}</span>${it.why ? `<p class="sm mut" style="margin:4px 0 0">${esc(it.why)}</p>` : ''}</div><span class="tag">${isSeen(f.id) ? '✓ Vu' : 'À voir'}</span></li>`; }).join('')}</ol>${P.dropped ? `<p class="t-ann">${P.dropped} titre(s) proposé(s) n'ont pas pu être vérifiés et ont été retirés.</p>` : ''}<button class="btn sm" id="pgSave">Enregistrer ce parcours</button>`;
    $('#pgSave').onclick = () => { S.state.programs = [{ title: P.title, ids: P.items.map(it => filmFromBrief(it.film).id), items: P.items, intro: P.intro }, ...(S.state.programs || [])].slice(0, 20); saveState(); toast('Parcours enregistré : votre progression sera suivie'); }; };
  $('#pgF').onsubmit = async e => { e.preventDefault(); const q = $('#pgI').value.trim(); if (!q) return; $('#pgOut').innerHTML = '<div class="cv-wait"><span class="ld"><i></i><i></i></span><span>Le Programmateur compose…</span></div>';
    try { show(await aiPost({ mode: 'program', messages: [{ role: 'user', content: q }] })); } catch (err) { $('#pgOut').innerHTML = `<p class="mut">${esc(aiDown(err))} Les Univers ci-dessous restent disponibles.</p>`; } };
  $$('[data-prg]').forEach(b => b.onclick = () => { const p = S.state.programs[+b.dataset.prg]; show({ title: p.title, intro: p.intro, items: p.items, dropped: 0 }); });
}
/* ---------- Conseiller de culture (profil) ---------- */
async function cultureAdvice(el) {
  const cu = culture(); const txt = `Époques vues : ${cu.eras.map(e => e.n + ' ' + e.p + ' %').join(', ')} ; régions : ${cu.regs.map(r => r.n + ' ' + r.p + ' %').join(', ')}.`;
  el.innerHTML = '<div class="cv-wait"><span class="ld"><i></i><i></i></span><span>Analyse de vos angles morts…</span></div>';
  const seen = S.films.filter(f => f.tm && isSeen(f.id)).map(f => f.tm).slice(0, 4000);
  try { const j = await aiPost({ mode: 'culture', profileText: txt, profile: { seen }, messages: [{ role: 'user', content: 'Quels sont mes angles morts, et par où commencer ?' }] }); el.innerHTML = `<p>${esc(j.intro)}</p><div class="sh-grid">${j.items.map(it => { const f = filmFromBrief(it.film); return `<button class="sh-mini" data-film="${esc(f.id)}" title="${esc(it.why)}"><div class="po">${posterHTML(f)}</div><span>${esc(title(f))}</span><small>${f.y}</small></button>`; }).join('')}</div><p class="t-ann">Suggestions : ${esc(j.provider || '')} ; titres vérifiés dans la base.</p>`; }
  catch (e) { el.innerHTML = `<p class="mut">${esc(aiDown(e))}</p>`; }
}
/* ---------- Maître du jeu (Jouer) ---------- */
async function gameMaster(desc) {
  const games = GAMES.filter(g => g.ok()).map(g => g.id);
  const j = await aiPost({ mode: 'gamemaster', games, gamesText: GAMES.filter(g => g.ok()).map(g => `${g.id} : ${g.t} (${g.d})`).join(' ; '), messages: [{ role: 'user', content: desc }] });
  return j;
}
