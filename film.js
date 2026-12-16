/* Contrechamp — fiche d'une œuvre : chaque section n'apparaît que si elle a du contenu */
async function viewFilm(id) {
  let f = S.byId.get(id);
  if (!f) {
    setView(`<div class="wrap pt"><h1 style="font-size:64px">Un instant…</h1><p class="mut"><span class="spin"></span> Recherche de cette œuvre.</p></div>`);
    const m = id.match(/^(.*)-(\d{4})$/); const guess = (m ? m[1] : id).replace(/-/g, ' ');
    try { f = S.sample ? await ensureFilm(guess, m ? +m[2] : 0) : (m ? addFilm({ t: guess.replace(/\b\w/g, c => c.toUpperCase()), y: +m[2], g: ['dr'], src: 'stub' }) : null); } catch (e) { }
    if (!f) { setView(`<div class="wrap pt"><h1 style="font-size:64px">Œuvre introuvable</h1><p class="mut">Essayez la recherche.</p><a class="btn" href="#explorer">Découvrir</a></div>`); return; }
    if (f.id !== id) { history.replaceState(null, '', '#film-' + f.id); current = 'film-' + f.id; }
  }
  const si = seenInfo(f);
  const enc = encodeURIComponent;
  const links = [['Letterboxd', `https://letterboxd.com/search/films/${enc(f.t)}/`], ['IMDb', `https://www.imdb.com/find/?q=${enc(f.t + (f.y ? ' ' + f.y : ''))}`], ['AlloCiné', `https://www.allocine.fr/rechercher/?q=${enc(f.fr || f.t)}`], ['JustWatch', `https://www.justwatch.com/fr/recherche?q=${enc(f.fr || f.t)}`]];
  const friends = (S.others || []).map(p => [p, p.map.get(f.id)]).filter(x => x[1]);
  const alt = titleOpts(f).slice(1);
  setView(`
  <section class="hero" style="min-height:min(96vh,900px)">${heroBd(f)}<div class="hin">
   <div>${genreLine(f)}
    <h1>${tt(f)}</h1>
    ${alt.length ? `<div class="mut sm" style="margin:-6px 0 14px">${alt.map(esc).join(' · ')} <span class="note">· touchez le titre pour le traduire</span></div>` : ''}
    ${metaLine(f)}
    <div id="fRate" style="margin-top:14px"></div>
    <p class="lead" id="fLead" hidden></p>
    <div class="acts" style="margin-top:22px">
     <button class="btn" id="fTr" hidden>${PLAY} Bande-annonce</button>
     ${S.me?.map.has(f.id) ? `<span class="pill on">Vu sur Letterboxd${si.r ? ' · ' + stars(si.r) : ''}${si.liked ? ' · ♥' : ''}</span>` : `<button class="btn gl" id="fSeen">${S.state.seen[f.id] ? '✓ Vu' : 'J\'ai vu'}</button>`}
     ${S.me?.wlset.has(f.id) ? '<span class="pill">Dans votre watchlist</span>' : `<button class="btn gl" id="fWl">${S.state.wl[f.id] ? '✓ À voir' : PLUS + ' À voir'}</button>`}
     <a class="btn gl ai-only" href="#critique" id="fAsk">Le Critique</a>
    </div>
    <div class="chips" style="margin-top:18px">${links.map(([n, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener" style="min-height:34px;font-size:13px">${n} ↗</a>`).join('')}</div>
   </div>
   <div class="fposter" id="fPoWrap"><div class="po" id="fPo">${posterHTML(f, 1)}</div></div>
  </div></section>
  <div class="wrap">
   <section class="sec" id="notesS" hidden><div class="sech"><div><div class="lab" id="nDate">Notes</div><h2>Ce qu'on en pense</h2></div></div><div class="notes" id="notes"></div><div class="srcs" id="nSrc"></div></section>
   <section class="sec" id="whereS" hidden><div class="sech"><div><div class="lab" id="wDate">En France</div><h2>Où le regarder</h2></div><a class="btn gl sm" href="${links[3][1]}" target="_blank" rel="noopener">JustWatch ↗</a></div><div class="prov" id="where"></div><p class="mut sm" id="wSubs" hidden></p></section>
   <section class="sec" id="castS" hidden><div class="sech"><div><div class="lab">Devant et derrière la caméra</div><h2>Distribution</h2></div></div><div class="cast" id="cast"></div></section>
   <section class="sec two" id="whyS" hidden><div id="edito"></div><div><div id="persoW" class="ai-only" hidden><div class="lab" style="margin-bottom:10px">Pour vous</div><div id="perso" class="glass panel"></div></div>
     ${friends.length ? `<div style="margin-top:22px"><div class="lab" style="margin-bottom:10px">Vos amis</div><div class="friends">${friends.map(([p, x]) => `<span class="pill">${esc(p.name)} · ${x.r ? stars(x.r) : 'vu'}${x.l ? ' ♥' : ''}</span>`).join('')}</div></div>` : ''}
     <div id="savoir"></div></div></section>
   <div id="more"></div>
  </div>`, daFilm(f));

  tilt3d($('#fPoWrap'), $('#fPo'), 14);
  const sb = $('#fSeen'); if (sb) sb.onclick = () => { S.state.seen[f.id] ? delete S.state.seen[f.id] : (S.state.seen[f.id] = 1); saveState(); sb.textContent = S.state.seen[f.id] ? '✓ Vu' : 'J\'ai vu'; };
  const wb = $('#fWl'); if (wb) wb.onclick = () => { S.state.wl[f.id] ? delete S.state.wl[f.id] : (S.state.wl[f.id] = 1); saveState(); wb.innerHTML = S.state.wl[f.id] ? '✓ À voir' : PLUS + ' À voir'; };
  $('#fAsk').onclick = () => { pendingAsk = `Parle-moi de ${f.t} (${f.y}) : ce qui le rend important, ce que je dois regarder, et ce que je devrais voir ensuite.`; };
  if (S.me && S.sample) { $('#persoW').hidden = false; $('#whyS').hidden = false; renderPerso(f); }
  if (friends.length) $('#whyS').hidden = false;

  const fiche = await getFiche(f.id) || {};
  if (current !== 'film-' + f.id) return;
  if (fiche.live) { renderLive(f, fiche.live); if (window.CC_SITE) renderSite(f, fiche.live); }
  if (fiche.edito) renderEdito(f, fiche.edito); else genEdito(f);
  const fresh = fiche.live && (Date.now() - new Date(fiche.live.at || 0).getTime()) < 7 * 864e5 && (!window.CC_SITE || fiche.live.v === 2);
  if (!fresh) genLive(f, !!fiche.live);
}

/* ---------- texte du Critique ---------- */
async function genEdito(f) {
  const el = $('#edito'); if (!el || !S.sample) return;
  $('#whyS').hidden = false; el.innerHTML = '<div class="lab">Pourquoi le voir</div><div class="skel" style="height:40px;width:80%;margin-top:14px"></div><div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div>';
  try {
    const v = await askJSON(`${CRITIC}\n\nÉcris la fiche de l'œuvre suivante pour donner furieusement envie de la voir, sans divulgâcher : ${f.t} (${f.y})${f.fr ? ', titre français ' + f.fr : ''}${f.d.length ? ', de ' + f.d.join(' et ') : ''}${f.c.length ? ', avec ' + f.c.join(', ') : ''}. Type : ${KINDS[f.k]}.\nRéponds en JSON : {"accroche": une phrase-choc de 20 mots max, "resume": 2 paragraphes de synopsis vivant et sans spoiler, "raisons": [4 raisons précises de le regarder, chacune {"t": titre court, "d": 1-2 phrases concrètes}], "contexte": 1 paragraphe sur sa place dans l'histoire du cinéma, "savoir": [3 anecdotes vérifiables], "avertissement": contenus sensibles en une phrase, ou "", "duree": durée en minutes (nombre) ou pour une série "N saisons", "langue": langue(s) originale(s), "proches": [6 œuvres proches, {"t": titre international, "y": année}], "ensuite": [4 œuvres pour aller plus loin, plus exigeantes ou méconnues, {"t","y"}]}`);
    const ed = { accroche: String(v.accroche || ''), resume: String(v.resume || ''), raisons: (v.raisons || []).slice(0, 6).map(r => ({ t: String(r.t || ''), d: String(r.d || '') })), contexte: String(v.contexte || ''), savoir: (v.savoir || []).slice(0, 5).map(String), avertissement: String(v.avertissement || ''), duree: String(v.duree || ''), langue: String(v.langue || ''), proches: (v.proches || []).slice(0, 8).map(x => ({ t: String(x.t || ''), y: parseInt(x.y) || 0 })), ensuite: (v.ensuite || []).slice(0, 6).map(x => ({ t: String(x.t || ''), y: parseInt(x.y) || 0 })), at: today() };
    await putFiche(f.id, { edito: ed });
    if (current === 'film-' + f.id) renderEdito(f, ed);
  } catch (e) { el.innerHTML = `<div class="lab">Pourquoi le voir</div><p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" id="eTry">Réessayer</button>`; $('#eTry').onclick = () => genEdito(f); }
}
function filmsFrom(L) { return L.filter(x => x.t && x.y).map(x => findFilm(x.t, x.y) || addFilm({ t: x.t, y: x.y, g: ['dr'], src: 'stub' })); }
function renderEdito(f, e) {
  const el = $('#edito'); if (!el) return; $('#whyS').hidden = false;
  if (e.accroche) { const l = $('#fLead'); l.hidden = false; l.innerHTML = `<span class="serif" style="font-size:1.45em;line-height:1.2">${esc(e.accroche)}</span>`; }
  el.innerHTML = `<div class="lab" style="margin-bottom:12px">Pourquoi le voir</div><div class="prose" style="font-size:17px">${md(e.resume)}</div>
   <ul class="reasons">${e.raisons.map(r => `<li class="glass"><b>${esc(r.t)}</b><span class="mut">${esc(r.d)}</span></li>`).join('')}</ul>
   ${e.contexte ? `<div class="lab" style="margin:28px 0 10px">Dans l'histoire</div><div class="prose">${md(e.contexte)}</div>` : ''}
   <p class="note">Texte du Critique, ${esc(frDate(e.at))}${e.avertissement ? ' · ⚠ ' + esc(e.avertissement) : ''}</p>`;
  if (e.savoir?.length) $('#savoir').innerHTML = `<div class="lab" style="margin:22px 0 10px">À savoir</div><div style="display:grid;gap:10px">${e.savoir.map(s => `<div class="glass panel" style="padding:16px 18px;font-size:15px">${esc(s)}</div>`).join('')}</div>`;
  const more = $('#more'); if (!more) return;
  const P = filmsFrom(e.proches || []), N = filmsFrom(e.ensuite || []);
  more.innerHTML = `${P.length ? `<section class="sec"><div class="sech"><div><div class="lab">Même veine</div><h2>Si vous aimez</h2></div></div>${rowOf(P)}</section>` : ''}${N.length ? `<section class="sec"><div class="sech"><div><div class="lab">Le chemin du connaisseur</div><h2>Pour aller plus loin</h2></div></div>${rowOf(N)}</section>` : ''}`;
}

/* ---------- notes et plateformes ---------- */
const NOTES = [['imdb', 'IMDb', 10], ['rt', 'Rotten Tomatoes', 100], ['mc', 'Metacritic', 100], ['allo_presse', 'AlloCiné presse', 5], ['allo_spect', 'AlloCiné public', 5], ['lb', 'Letterboxd', 5]];
async function genLive(f, quiet) { if (window.CC_SITE && window.siteFilm) return siteLive(f, quiet); return genLiveAI(f, quiet); }
async function siteLive(f, quiet) {
  try {
    const d = await window.siteFilm(f);
    if (!d.tmdb && Object.values(d.notes || {}).every(v => v == null) && S.sample) return genLiveAI(f, quiet);
    const T = d.tmdb || {};
    const live = { v: 2, notes: d.notes, abonnement: d.abonnement, gratuit: d.gratuit, location: d.location, salles: '', sources: (d.sources || []).filter(s => safeUrl(s.u)), at: d.at, poster: T.poster || null, backdrop: T.backdrop || null, duree: T.duree || null, saisons: T.saisons || null, resumeTmdb: T.resume || '', tagline: T.tagline || '', cast: T.cast || [], dirs: T.dirs || [], reco: T.reco || [], trailer: safeUrl(T.trailer) };
    if (T.film) { const x = T.film; if (!f.d.length && live.dirs.length) f.d = live.dirs.map(z => z.n); if (!f.c.length && live.cast.length) f.c = live.cast.slice(0, 5).map(z => z.n); if (f.src !== 'base') { if (!f.fr && x.fr) f.fr = x.fr; if ((!f.g.length || (f.g.length === 1 && f.g[0] === 'dr')) && x.g?.length) f.g = x.g; if (!f.co.length && x.co?.length) f.co = x.co; if (f.src === 'stub') f.src = 'tmdb'; persistFilm(f); } }
    if (live.poster) setPoster(f.id, live.poster); if (live.backdrop) setBack(f.id, live.backdrop);
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) { renderLive(f, live); renderSite(f, live); }
  } catch (e) { if (S.sample) return genLiveAI(f, quiet); }
}
async function genLiveAI(f, quiet) {
  if (!S.sample) return;
  try {
    const v = await askJSON(`Cherche sur le web, pour l'œuvre « ${f.t} » (${f.y})${f.fr ? ', titre français « ' + f.fr + ' »' : ''}${f.d[0] ? ', de ' + f.d[0] : ''} :\n1. ses notes actuelles : IMDb (sur 10), Rotten Tomatoes (Tomatometer en %), Metacritic (Metascore sur 100), AlloCiné presse (sur 5), AlloCiné spectateurs (sur 5), moyenne Letterboxd (sur 5) ;\n2. où la regarder en France aujourd'hui : abonnements SVOD, gratuit, location ou achat numérique, et si elle est en salles.\nNe donne que ce que tu as trouvé ; mets null quand tu ne sais pas.\nRéponds uniquement en JSON : {"notes": {"imdb": nombre|null, "rt": nombre|null, "mc": nombre|null, "allo_presse": nombre|null, "allo_spect": nombre|null, "lb": nombre|null}, "abonnement": [noms], "gratuit": [noms], "location": [noms], "salles": phrase courte ou "", "sources": [{"t": titre de la page, "u": url}]}`, { webSearch: true });
    const num = x => (x === null || x === undefined || x === '' || isNaN(parseFloat(String(x).replace(',', '.')))) ? null : parseFloat(String(x).replace(',', '.'));
    const arr = x => (Array.isArray(x) ? x : []).map(s => String(s).slice(0, 40)).filter(Boolean).slice(0, 10).map(n => ({ n }));
    const live = { notes: Object.fromEntries(NOTES.map(([k]) => [k, num(v.notes?.[k])])), abonnement: arr(v.abonnement), gratuit: arr(v.gratuit), location: arr(v.location), salles: String(v.salles || '').slice(0, 200), sources: (v.sources || []).filter(s => safeUrl(s?.u)).slice(0, 8).map(s => ({ t: String(s.t || s.u).slice(0, 90), u: s.u })), at: new Date().toISOString() };
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) renderLive(f, live);
  } catch (e) { }
}
function ringSvg(p) { const C = 2 * Math.PI * 26; return `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="rgb(255 255 255/.12)" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="#f2c14e" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p / 100)}" transform="rotate(-90 32 32)"/><text x="32" y="39" text-anchor="middle" font-family="Anton" font-size="20" fill="#f4f1ea">${p}</text></svg>`; }
const fmtN = (v, m) => m === 100 ? Math.round(v) + (m === 100 ? '' : '') : String(Math.round(v * 10) / 10).replace('.', ',');
function provItem(p) { const o = typeof p === 'string' ? { n: p } : p; return safeUrl(o.logo) ? `<span class="plogo" data-n="${esc(o.n)}" title="${esc(o.n)}"><img src="${esc(o.logo)}" alt="${esc(o.n)}" loading="lazy"></span>` : `<span class="plogo txt glass">${esc(o.n)}</span>`; }
function renderLive(f, L) {
  const vals = NOTES.map(([k, n, m]) => [k, n, m, L.notes?.[k]]).filter(x => x[3] != null);
  const nS = $('#notesS'); if (!nS) return;
  if (vals.length) {
    nS.hidden = false;
    const idx = Math.round(vals.reduce((a, x) => a + x[3] / x[2], 0) / vals.length * 100);
    const me = seenInfo(f).r;
    $('#notes').innerHTML = `<div class="score big glass">${ringSvg(idx)}<div><small>Indice Contrechamp</small><span class="mut sm">moyenne de ${plural(vals.length, 'source')}</span></div></div>${vals.map(([k, n, m, v]) => `<div class="score glass"><small>${esc(n)}</small><b>${fmtN(v, m)}${m === 100 ? '<span>' + (k === 'rt' ? '%' : '/100') + '</span>' : '<span>/' + m + '</span>'}</b></div>`).join('')}${me ? `<div class="score glass" style="border-color:var(--gold)"><small>Vous</small><b>${String(me).replace('.', ',')}<span>/5</span></b></div>` : ''}`;
    $('#nDate').textContent = 'Relevé le ' + frDate(String(L.at).slice(0, 10));
    $('#nSrc').innerHTML = L.sources?.length ? 'Sources : ' + L.sources.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(' · ') : '';
    const imdb = L.notes?.imdb; if (imdb && $('#fRate')) $('#fRate').innerHTML = `<span class="rating">Note IMDb <b>${String(imdb).replace('.', ',')}</b>/ 10</span>`;
  } else nS.hidden = true;
  const groups = [['Abonnement', L.abonnement], ['Gratuit', L.gratuit], ['Location et achat', L.location]].filter(g => g[1]?.length);
  const wS = $('#whereS');
  if (groups.length || L.salles) {
    wS.hidden = false;
    $('#where').innerHTML = groups.map(([t, a]) => `<div class="pgrp glass"><h3>${t}</h3><div class="plogos">${a.map(provItem).join('')}</div></div>`).join('') + (L.salles ? `<div class="pgrp glass"><h3>En salles</h3><p style="margin:0" class="sm">${esc(L.salles)}</p></div>` : '');
    $('#wDate').textContent = 'En France · relevé le ' + frDate(String(L.at).slice(0, 10));
    const ab = (L.abonnement || []).map(p => typeof p === 'string' ? p : p.n);
    if (S.state.subs?.length && ab.length) { const ok = ab.some(a => S.state.subs.some(s => norm(s) === norm(a) || norm(a).includes(norm(s)))); const w = $('#wSubs'); w.hidden = false; w.innerHTML = ok ? '<b class="gold">Inclus dans un de vos abonnements.</b>' : 'Pas inclus dans vos abonnements.'; }
  } else wS.hidden = true;
}
/* ---------- vrai site : image, distribution, bande-annonce, résumé, films proches ---------- */
function renderSite(f, L) {
  if (L.poster) { const el = $('#fPo'); if (el && !el.querySelector('img')) el.innerHTML = imgTag(L.poster, title(f)); }
  if (L.backdrop) $$(`[data-bd="${CSS.escape(f.id)}"]`).forEach(el => { if (!el.querySelector('img[src="' + L.backdrop + '"]')) { el.classList.remove('blur'); el.innerHTML = imgTag(L.backdrop, ''); } });
  const people_ = [...(L.dirs || []).map(x => ({ ...x, role: f.k === 's' ? 'Création' : 'Réalisation' })), ...(L.cast || [])];
  if (people_.length) { $('#castS').hidden = false; $('#cast').innerHTML = people_.map(x => `<a href="#personne-${slug(x.n)}"><div class="ph">${safeUrl(x.photo) ? `<img src="${esc(x.photo)}" alt="${esc(x.n)}" loading="lazy">` : esc((x.n || '?')[0])}</div><b>${esc(x.n)}</b><small>${esc(x.role || '')}</small></a>`).join(''); }
  const tr = $('#fTr'); if (tr && L.trailer) { tr.hidden = false; tr.onclick = () => { const m = L.trailer.match(/[?&]v=([\w-]{6,})/); if (m) dialog(`<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Bande-annonce"></iframe>`).classList.add('video'); else open(L.trailer, '_blank'); }; }
  if (L.tagline && $('#fLead')?.hidden) { const l = $('#fLead'); l.hidden = false; l.innerHTML = `<span class="serif" style="font-size:1.45em">${esc(L.tagline)}</span>`; }
  if (L.duree && !$('.hero .meta .dur')) $('.hero .meta')?.insertAdjacentHTML('beforeend', `<span class="dur">${f.k === 's' ? (L.saisons ? plural(L.saisons, 'saison') : '') : `${Math.floor(L.duree / 60)} h ${String(L.duree % 60).padStart(2, '0')}`}</span>`);
  if (!S.sample) {
    const ed = $('#edito'); if (ed && L.resumeTmdb) { $('#whyS').hidden = false; ed.innerHTML = `<div class="lab" style="margin-bottom:12px">Synopsis</div><div class="prose" style="font-size:18px"><p>${esc(L.resumeTmdb)}</p></div>`; }
    const more = $('#more'); const R = (L.reco || []).filter(x => x.t && x.y).map(x => tmdbToFilm(x));
    if (more && R.length) { more.innerHTML = `<section class="sec"><div class="sech"><div><div class="lab">D'après les spectateurs</div><h2>Si vous aimez</h2></div></div>${rowOf(R)}</section>`; R.forEach(x => x.src === 'tmdb' && persistFilm(x)); }
  }
}

async function renderPerso(f) {
  const el = $('#perso'); if (!el) return;
  const si = seenInfo(f);
  const k = 'perso:' + f.id + ':' + S.me.n; const c = ls.get(k, null);
  if (c) { el.innerHTML = md(c) + citedRow(c); return; }
  el.innerHTML = `<p style="margin:0 0 12px" class="mut">${si.seen ? 'Ce que ce film dit de vos goûts.' : 'Le Critique compare avec vos notes Letterboxd.'}</p><button class="btn sm" id="pGo">${si.seen ? 'Analyser' : 'Est-ce un film pour moi ?'}</button>`;
  $('#pGo').onclick = async () => {
    el.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique compare avec vos goûts…</p>';
    try { const { text } = await ask(`${CRITIC}\n\n${profileDigest(S.me, 30)}\n\nŒuvre : ${f.t} (${f.y}) de ${f.d.join(', ')}.${si.seen ? ` Cette personne l'a vue${si.r ? ' et notée ' + si.r + '/5' : ''}. En 1 paragraphe, dis ce que cela révèle de ses goûts, puis conseille 2 œuvres à voir ensuite avec [[Titre|année]].` : ` En 1 paragraphe tutoyant, dis franchement si elle va l'aimer et pourquoi, en citant ses propres films (avec [[Titre|année]]). Puis une phrase : « Dans quel état d'esprit le regarder ».`}`, { onText: ({ text }) => { el.innerHTML = md(text); } }); ls.set(k, text); el.innerHTML = md(text) + citedRow(text); }
    catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
  };
}
