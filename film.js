/* Contrechamp — fiche d'une œuvre */
async function viewFilm(id) {
  let f = S.byId.get(id);
  if (!f) {
    setView(`<section class="sec" style="margin-top:40px"><h1 style="font-size:48px">Un instant…</h1><p class="mut"><span class="spin"></span> Le Critique identifie cette œuvre.</p></section>`);
    const m = id.match(/^(.*)-(\d{4})$/); const guess = (m ? m[1] : id).replace(/-/g, ' ');
    try { f = await ensureFilm(guess, m ? +m[2] : 0); } catch (e) { }
    if (!f) { setView(`<section class="sec" style="margin-top:40px"><h1 style="font-size:48px">Œuvre introuvable</h1><p class="mut">Essayez la recherche en haut de page.</p><a class="btn" href="#explorer">Découvrir</a></section>`); return; }
    if (f.id !== id) { history.replaceState(null, '', '#film-' + f.id); current = 'film-' + f.id; }
  }
  const si = seenInfo(f); const g = GENRES[f.g[0]];
  const enc = encodeURIComponent;
  const q = enc(f.t + (f.y ? ' ' + f.y : ''));
  const links = [['Letterboxd', `https://letterboxd.com/search/films/${enc(f.t)}/`], ['IMDb', `https://www.imdb.com/find/?q=${q}`], ['AlloCiné', `https://www.allocine.fr/rechercher/?q=${enc(f.fr || f.t)}`], ['SensCritique', `https://www.senscritique.com/search?query=${enc(f.fr || f.t)}`], ['JustWatch', `https://www.justwatch.com/fr/recherche?q=${enc(f.fr || f.t)}`]];
  const friends = (S.others || []).map(p => [p, p.map.get(f.id)]).filter(x => x[1]);
  setView(`
  <section class="fh"><div class="glow" style="position:absolute;inset:-20%;background:radial-gradient(circle at 75% 20%,color-mix(in srgb,var(--acc) 30%,transparent),transparent 55%);pointer-events:none"></div><div class="fin">
   <div class="hpo" id="fPo">${posterHTML(f, 1)}</div>
   <div>
    <div class="kick" style="font-weight:700;color:var(--acc)">${esc(KINDS[f.k] || 'Film')}${f.g.length ? ' · ' + f.g.map(k => `<a href="#genre-${k}" style="color:inherit">${esc(GENRES[k].n)}</a>`).join(', ') : ''}${f.cn ? ' · Incontournable' : ''}</div>
    <h1 style="margin-top:8px${g?.it ? ';font-style:italic' : ''}">${tt(f)}</h1>
    <div class="orig">${titleOpts(f).length > 1 ? 'Touchez le titre pour le traduire · ' : ''}${titleOpts(f).slice(1).map(esc).join(' · ')}</div>
    <div class="meta"><span>${esc(f.y)}</span><span>${esc(f.co.map(c => COUNTRIES[c] || c).join(', '))}</span><span id="fDur"></span></div>
    ${f.d.length ? `<div class="ppl">${f.k === 's' ? 'Création' : 'Réalisation'} : ${f.d.map(d => `<a href="#personne-${slug(d)}">${esc(d)}</a>`).join(', ')}</div>` : ''}
    ${f.c.length ? `<div class="ppl">Avec ${f.c.map(d => `<a href="#personne-${slug(d)}">${esc(d)}</a>`).join(', ')}</div>` : ''}
    <div class="mine">
      ${S.me?.map.has(f.id) ? `<span class="pill on">Vu sur Letterboxd${si.r ? ' · ' + stars(si.r) : ''}${si.liked ? ' · ♥' : ''}</span>` : `<button class="pill ${S.state.seen[f.id] ? 'on' : ''}" id="fSeen" style="border:0;cursor:pointer">${S.state.seen[f.id] ? '✓ Vu' : 'Marquer comme vu'}</button>`}
      ${S.me?.wlset.has(f.id) ? '<span class="pill">Dans votre watchlist Letterboxd</span>' : `<button class="pill ${S.state.wl[f.id] ? 'on' : ''}" id="fWl" style="border:0;cursor:pointer">${S.state.wl[f.id] ? '✓ À voir' : '+ À voir'}</button>`}
    </div>
    <div class="acts"><a class="btn ai-only" href="#critique" id="fAsk">Parler de ce film au Critique</a>${links.slice(0, 3).map(([n, u]) => `<a class="btn gh sm" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>
   </div></div></section>

  <section class="sec two" style="align-items:start">
   <div><div class="sech"><div><h2>Pourquoi le voir</h2></div><button class="btn gh sm" id="eRe" hidden>Réécrire</button></div><div id="edito"><div class="skel" style="height:34px;width:80%"></div><div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div></div></div>
   <div><div class="sech ai-only"><div><h2>Pour vous</h2></div></div><div id="perso" class="panel ai-only"></div>
     ${friends.length ? `<h3 style="margin:22px 0 10px;font-size:24px">Vos amis</h3><div class="friends">${friends.map(([p, x]) => `<span>${esc(p.name)} : ${x.r ? stars(x.r) : 'vu'}${x.l ? ' ♥' : ''}</span>`).join('')}</div>` : ''}
   </div>
  </section>

  <section class="sec" id="castS" hidden><div class="sech"><div><h2>Distribution</h2></div><a class="btn gh sm" id="trailer" hidden target="_blank" rel="noopener">▶ Bande-annonce</a></div><div class="cast" id="cast"></div></section>

  <section class="sec"><div class="sech"><div><h2>Les notes</h2><p id="nDate">IMDb, Rotten Tomatoes, Metacritic, AlloCiné presse et spectateurs, moyenne Letterboxd : relevées sur le web par le Critique.</p></div><button class="btn gh sm" id="nRe" hidden>Actualiser</button></div><div id="notes"></div></section>

  <section class="sec"><div class="sech"><div><h2>Où regarder en France</h2><p id="wDate">Abonnements, gratuit, location et achat, salles.</p></div></div><div id="where"></div>
    <p class="note" style="margin-top:12px">Les catalogues changent chaque mois. Vérifiez sur <a href="${links[4][1]}" target="_blank" rel="noopener">JustWatch</a> et les séances sur <a href="https://www.allocine.fr/rechercher/?q=${enc(f.fr || f.t)}" target="_blank" rel="noopener">AlloCiné</a>.</p></section>

  <section class="sec" id="more"></section>
  <section class="sec"><div class="chips">${links.map(([n, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener">${n} ↗</a>`).join('')}</div></section>`, daFilm(f));

  const sb = $('#fSeen'); if (sb) sb.onclick = () => { S.state.seen[f.id] ? delete S.state.seen[f.id] : (S.state.seen[f.id] = 1); saveState(); sb.classList.toggle('on'); sb.textContent = S.state.seen[f.id] ? '✓ Vu' : 'Marquer comme vu'; };
  const wb = $('#fWl'); if (wb) wb.onclick = () => { S.state.wl[f.id] ? delete S.state.wl[f.id] : (S.state.wl[f.id] = 1); saveState(); wb.classList.toggle('on'); wb.textContent = S.state.wl[f.id] ? '✓ À voir' : '+ À voir'; };
  $('#fAsk').onclick = () => { pendingAsk = `Parle-moi de ${f.t} (${f.y}) : ce qui le rend important, ce que je dois regarder, et ce que je devrais voir ensuite.`; };

  const fiche = await getFiche(f.id) || {};
  if (current !== 'film-' + f.id) return;
  if (fiche.live?.poster) showRealPoster(f, fiche.live.poster);
  if (fiche.live && window.CC_SITE) renderSite(f, fiche.live);
  if (fiche.edito) renderEdito(f, fiche.edito); else genEdito(f);
  const fresh = fiche.live && (Date.now() - new Date(fiche.live.at || 0).getTime()) < 7 * 864e5;
  if (fiche.live) renderLive(f, fiche.live); if (!fresh) genLive(f, !!fiche.live);
  renderPerso(f);
  $('#eRe').onclick = () => genEdito(f); $('#nRe').onclick = () => genLive(f);
}

function noAI(el) { el.innerHTML = `<p class="mut">Le Critique n'est pas disponible dans cette vue. Ouvrez Contrechamp depuis Claude en étant connecté pour les résumés, les notes et les plateformes.</p>`; }

async function genEdito(f) {
  const el = $('#edito'); if (!el) return; if (!S.sample) { if (window.CC_SITE) return; return noAI(el); }
  el.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique écrit…</p>';
  try {
    const v = await askJSON(`${CRITIC}\n\nÉcris la fiche de l'œuvre suivante pour donner furieusement envie de la voir, sans divulgâcher : ${f.t} (${f.y})${f.fr ? ', titre français ' + f.fr : ''}${f.d.length ? ', de ' + f.d.join(' et ') : ''}${f.c.length ? ', avec ' + f.c.join(', ') : ''}. Type : ${KINDS[f.k]}.\nRéponds en JSON : {"accroche": une phrase-choc de 20 mots max, "resume": 2 paragraphes de synopsis vivant et sans spoiler, "raisons": [4 raisons précises de le regarder, chacune {"t": titre court, "d": 1-2 phrases concrètes (mise en scène, interprétation, musique, contexte, influence)}], "contexte": 1 paragraphe sur sa place dans l'histoire du cinéma et sa réception, "savoir": [3 anecdotes de tournage ou de production vérifiables], "avertissement": contenus sensibles éventuels en une phrase, ou "", "duree": durée en minutes (nombre) ou pour une série "N saisons", "langue": langue(s) originale(s), "proches": [5 œuvres proches à voir si on aime, {"t": titre international, "y": année}], "ensuite": [3 œuvres pour aller plus loin, plus exigeantes ou méconnues, {"t","y"}]}`);
    const ed = { accroche: String(v.accroche || ''), resume: String(v.resume || ''), raisons: (v.raisons || []).slice(0, 6).map(r => ({ t: String(r.t || ''), d: String(r.d || '') })), contexte: String(v.contexte || ''), savoir: (v.savoir || []).slice(0, 5).map(String), avertissement: String(v.avertissement || ''), duree: String(v.duree || ''), langue: String(v.langue || ''), proches: (v.proches || []).slice(0, 8).map(x => ({ t: String(x.t || ''), y: parseInt(x.y) || 0 })), ensuite: (v.ensuite || []).slice(0, 5).map(x => ({ t: String(x.t || ''), y: parseInt(x.y) || 0 })), at: today() };
    await putFiche(f.id, { edito: ed });
    if (current === 'film-' + f.id) renderEdito(f, ed);
  } catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" onclick="genEdito(S.byId.get('${esc(f.id)}'))">Réessayer</button>`; }
}
function renderEdito(f, e) {
  const el = $('#edito'); if (!el) return; $('#eRe').hidden = !S.sample;
  if (e.duree) $('#fDur').textContent = /^\d+$/.test(e.duree) ? `${Math.floor(e.duree / 60)} h ${String(e.duree % 60).padStart(2, '0')}` : e.duree;
  if (e.langue) $('#fDur').textContent += (e.duree ? ' · ' : '') + 'VO ' + e.langue;
  el.innerHTML = `<p class="accroche">${esc(e.accroche)}</p><div class="prose">${md(e.resume)}</div>
   <ul class="reasons" style="margin-top:18px">${e.raisons.map(r => `<li><b>${esc(r.t)}</b>${esc(r.d)}</li>`).join('')}</ul>
   ${e.contexte ? `<h3 style="margin:24px 0 8px;font-size:24px">Dans l'histoire</h3><div class="prose">${md(e.contexte)}</div>` : ''}
   ${e.savoir?.length ? `<h3 style="margin:24px 0 8px;font-size:24px">À savoir</h3><ul class="prose">${e.savoir.map(s => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ul>` : ''}
   ${e.avertissement ? `<p class="note" style="margin-top:14px">⚠ ${esc(e.avertissement)}</p>` : ''}
   <p class="note">Texte du Critique, rédigé le ${esc(frDate(e.at))}.</p>`;
  const more = $('#more'); if (!more) return;
  const items = (L) => L.filter(x => x.t).map(x => { const ff = findFilm(x.t, x.y); return ff ? card(ff) : `<a class="card" href="#" data-ft="${esc(x.t)}" data-fy="${x.y}"><div class="po" style="background:var(--sur2);display:grid;place-items:center;padding:12px;text-align:center;font-weight:800">${esc(x.t)}<br>${x.y || ''}</div><div class="ct">${esc(x.t)}</div><div class="cm">${x.y || ''} · hors catalogue</div></a>`; }).join('');
  more.innerHTML = `${e.proches?.length ? `<div class="sech"><div><h2>Si vous aimez</h2></div></div><div class="row">${items(e.proches)}</div>` : ''}${e.ensuite?.length ? `<div class="sech" style="margin-top:30px"><div><h2>Pour aller plus loin</h2><p>Plus exigeant, plus rare : le chemin du connaisseur.</p></div></div><div class="row">${items(e.ensuite)}</div>` : ''}`;
  $$('a.card[data-ft]', more).forEach(a => a.onclick = async ev => { ev.preventDefault(); a.style.opacity = .5; try { const ff = await ensureFilm(a.dataset.ft, +a.dataset.fy); if (ff) location.hash = 'film-' + ff.id; } catch (er) { toast(aiMsg(er)); } a.style.opacity = 1; });
}

const NOTES = [['imdb', 'IMDb', 10], ['rt', 'Rotten Tomatoes', 100], ['mc', 'Metacritic', 100], ['allo_presse', 'AlloCiné presse', 5], ['allo_spect', 'AlloCiné spectateurs', 5], ['lb', 'Letterboxd', 5], ['sc', 'SensCritique', 10]];
async function siteLive(f, quiet) {
  const nEl = $('#notes'); if (!quiet && nEl) nEl.innerHTML = '<p class="mut"><span class="spin"></span> Relevé des notes et des plateformes…</p>';
  try {
    const d = await window.siteFilm(f);
    if (!d.tmdb && Object.values(d.notes || {}).every(v => v == null) && S.sample) return genLiveAI(f, quiet);
    const T = d.tmdb || {};
    const live = { notes: d.notes, abonnement: d.abonnement, gratuit: d.gratuit, location: d.location, salles: '', sources: (d.sources || []).filter(s => safeUrl(s.u)), at: d.at, poster: T.poster || null, duree: T.duree || null, saisons: T.saisons || null, resumeTmdb: T.resume || '', tagline: T.tagline || '', cast: T.cast || [], dirs: T.dirs || [], reco: T.reco || [], trailer: safeUrl(T.trailer) };
    if (!f.d.length && live.dirs.length) f.d = live.dirs.map(x => x.n); if (!f.c.length && live.cast.length) f.c = live.cast.slice(0, 5).map(x => x.n); if (f.src !== 'base') persistFilm(f);
    if (live.poster) { setPoster(f.id, live.poster); showRealPoster(f, live.poster); }
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) { renderLive(f, live); renderSite(f, live); }
  } catch (e) { if (S.sample) return genLiveAI(f, quiet); if (nEl && !quiet) nEl.innerHTML = '<p class="mut">Notes indisponibles pour le moment.</p>'; const ed = $('#edito'); if (ed && !ed.querySelector('.accroche,.prose')) ed.innerHTML = '<p class="mut">Résumé indisponible : vérifiez la clé TMDB dans Vercel.</p>'; }
}
function showRealPoster(f, u) {
  const el = $('#fPo'); if (!el) return; const img = new Image(); img.crossOrigin = 'anonymous'; img.alt = title(f); img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
  img.onload = () => { el.innerHTML = ''; el.append(img); try { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24); const px = x.getImageData(0, 0, 24, 24).data; let best = null, bs = -1; const acc = {}; for (let i = 0; i < px.length; i += 4) { const r = px[i], g = px[i + 1], b = px[i + 2]; const k = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const sat = mx ? (mx - mn) / mx : 0; acc[k] = acc[k] || { n: 0, r: 0, g: 0, b: 0, s: sat }; const a = acc[k]; a.n++; a.r += r; a.g += g; a.b += b; } for (const a of Object.values(acc)) { const score = a.n * (0.35 + a.s); if (score > bs) { bs = score; best = a; } } if (best && current === 'film-' + f.id) { const h = v => Math.round(v / best.n).toString(16).padStart(2, '0'); const col = '#' + h(best.r) + h(best.g) + h(best.b); applyDA({ col, g: f.g[0], y: f.y }); } } catch { } };
  img.src = u;
}
async function genLive(f, quiet) {
  if (window.CC_SITE && window.siteFilm) return siteLive(f, quiet);
  return genLiveAI(f, quiet);
}
async function genLiveAI(f, quiet) {
  const nEl = $('#notes'), wEl = $('#where'); if (!nEl) return; if (!S.sample) { noAI(nEl); wEl.innerHTML = ''; return; }
  if (!quiet) { nEl.innerHTML = `<p class="mut"><span class="spin"></span> Le Critique relève les notes sur le web…</p><div class="gauges">${NOTES.slice(0, 6).map(() => '<div class="gauge"><div class="skel" style="height:92px;border-radius:50%;width:92px;margin:0 auto"></div></div>').join('')}</div>`; wEl.innerHTML = '<div class="skel" style="height:120px"></div>'; }
  else { $('#nDate').innerHTML += ' <span class="spin"></span>'; }
  try {
    const v = await askJSON(`Cherche sur le web, pour l'œuvre « ${f.t} » (${f.y})${f.fr ? ', titre français « ' + f.fr + ' »' : ''}${f.d[0] ? ', de ' + f.d[0] : ''} :\n1. ses notes actuelles : IMDb (sur 10), Rotten Tomatoes (Tomatometer en %), Metacritic (Metascore sur 100), AlloCiné presse (sur 5), AlloCiné spectateurs (sur 5), moyenne Letterboxd (sur 5), SensCritique (sur 10) ;\n2. où la regarder en France aujourd'hui : abonnements SVOD, gratuit (TV, replay, plateformes gratuites), location ou achat numérique, et si elle est à l'affiche ou ressortie en salles.\nNe donne que ce que tu as trouvé ; mets null quand tu ne sais pas.\nRéponds uniquement en JSON : {"notes": {"imdb": nombre|null, "rt": nombre|null, "mc": nombre|null, "allo_presse": nombre|null, "allo_spect": nombre|null, "lb": nombre|null, "sc": nombre|null}, "abonnement": [noms de plateformes], "gratuit": [noms], "location": [noms], "salles": phrase courte ou "", "sources": [{"t": titre de la page, "u": url}]}`, { webSearch: true, modelTier: 'default' });
    const num = x => (x === null || x === undefined || x === '' || isNaN(parseFloat(String(x).replace(',', '.')))) ? null : parseFloat(String(x).replace(',', '.'));
    const arr = x => (Array.isArray(x) ? x : []).map(s => String(s).slice(0, 40)).filter(Boolean).slice(0, 10);
    const live = { notes: Object.fromEntries(NOTES.map(([k]) => [k, num(v.notes?.[k])])), abonnement: arr(v.abonnement), gratuit: arr(v.gratuit), location: arr(v.location), salles: String(v.salles || '').slice(0, 200), sources: (v.sources || []).filter(s => safeUrl(s?.u)).slice(0, 8).map(s => ({ t: String(s.t || s.u).slice(0, 90), u: s.u })), at: new Date().toISOString() };
    await putFiche(f.id, { live });
    if (current === 'film-' + f.id) renderLive(f, live);
  } catch (e) { if (!quiet) { nEl.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" id="nTry">Réessayer</button>`; wEl.innerHTML = ''; $('#nTry').onclick = () => genLive(f); } else $('#nDate .spin')?.remove(); }
}
function gauge(val, max, label) {
  const has = val != null; const p = has ? Math.max(0, Math.min(1, val / max)) : 0; const C = 2 * Math.PI * 40;
  const disp = !has ? '—' : max === 100 ? (label.startsWith('Rotten') ? Math.round(val) + ' %' : Math.round(val)) : String(Math.round(val * 10) / 10).replace('.', ',') + '<small>/' + max + '</small>';
  return `<div class="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--sur2)" stroke-width="10"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 50 50)" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)"/><text x="50" y="57" text-anchor="middle" font-size="20" font-weight="800" fill="var(--ink)">${has ? Math.round(p * 100) : '?'}</text></svg><b>${disp}</b><small>${esc(label)}</small></div>`;
}
function plat(n) { const c = PCOL[norm(n).replace(/ /g, ' ')] || PCOL[n.toLowerCase()] || '#444'; return `<span class="plat" style="background:${c}">${esc(n)}</span>`; }
function renderLive(f, L) {
  const nEl = $('#notes'), wEl = $('#where'); if (!nEl) return; $('#nRe').hidden = !S.sample;
  const vals = NOTES.map(([k, n, m]) => [L.notes?.[k], m]).filter(x => x[0] != null);
  const avg = vals.length ? Math.round(vals.reduce((a, [v, m]) => a + v / m, 0) / vals.length * 100) : null;
  const me = seenInfo(f).r;
  nEl.innerHTML = `<div class="gauges">${NOTES.map(([k, n, m]) => gauge(L.notes?.[k], m, n)).join('')}${avg != null ? `<div class="gauge" style="background:var(--acc);color:var(--aink)"><svg viewBox="0 0 100 100"><text x="50" y="62" text-anchor="middle" font-size="40" font-weight="900" fill="var(--aink)">${avg}</text></svg><b style="color:var(--aink)">Indice</b><small style="color:var(--aink)">moyenne normalisée</small></div>` : ''}</div>
   ${me && avg != null ? `<p style="margin-top:14px;font-weight:600">Votre note : ${stars(me)} soit ${Math.round(me / 5 * 100)}/100. ${Math.abs(me / 5 * 100 - avg) >= 20 ? (me / 5 * 100 > avg ? 'Vous l\'aimez bien plus que la moyenne : parfait pour un débat.' : 'Vous êtes bien plus sévère que la moyenne : parfait pour un débat.') : 'Vous êtes en phase avec le consensus.'}</p>` : ''}
   ${L.sources?.length ? `<div class="srcs">Sources : ${L.sources.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(' · ')}</div>` : ''}`;
  $('#nDate').textContent = `Relevé sur le web le ${frDate(String(L.at).slice(0, 10))}. Les valeurs peuvent différer légèrement des sites.`;
  const col = (t, a, emp) => `<div><h3>${t}</h3>${a?.length ? a.map(plat).join('') : `<p class="mut sm">${emp}</p>`}</div>`;
  wEl.innerHTML = `<div class="wh">${col('Abonnement', L.abonnement, 'Aucune plateforme trouvée')}${col('Gratuit', L.gratuit, 'Rien de gratuit en ce moment')}${col('Location et achat', L.location, 'Non trouvé')}<div><h3>En salles</h3><p class="sm">${esc(L.salles || 'Pas de séance repérée')}</p></div></div>
   ${S.state.subs?.length && L.abonnement?.length ? (L.abonnement.some(a => S.state.subs.some(s => norm(s) === norm(a))) ? `<p class="kick" style="margin-top:12px;color:var(--acc);font-weight:700">Disponible sur un de vos abonnements.</p>` : `<p class="mut sm" style="margin-top:12px">Pas sur vos abonnements (${esc(S.state.subs.join(', '))}).</p>`) : ''}`;
  $('#wDate').textContent = `Relevé le ${frDate(String(L.at).slice(0, 10))}.`;
}

async function renderPerso(f) {
  const el = $('#perso'); if (!el) return;
  if (!S.me) { el.innerHTML = `<p style="margin:0">Importez votre historique Letterboxd : le Critique vous dira si ce film est fait pour vous, et pourquoi.</p><a class="btn sm" href="#profil" style="margin-top:12px">Importer mon Letterboxd</a>`; return; }
  const si = seenInfo(f);
  const k = 'perso:' + f.id + ':' + S.me.n; const c = ls.get(k, null);
  if (c) { el.innerHTML = md(c); return; }
  if (!S.sample) { el.innerHTML = '<p class="mut">Le Critique n\'est pas disponible dans cette vue.</p>'; return; }
  el.innerHTML = `<button class="btn sm" id="pGo">${si.seen ? 'Que dit ce film de mes goûts ?' : 'Est-ce un film pour moi ?'}</button>`;
  $('#pGo').onclick = async () => {
    el.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique compare avec vos goûts…</p>';
    try { const { text } = await ask(`${CRITIC}\n\n${profileDigest(S.me, 30)}\n\nŒuvre : ${f.t} (${f.y}) de ${f.d.join(', ')}.${si.seen ? ` Cette personne l'a vue${si.r ? ' et notée ' + si.r + '/5' : ''}. En 1 paragraphe, dis ce que cela révèle de ses goûts, puis conseille 2 œuvres à voir ensuite avec [[Titre|année]].` : ` En 1 paragraphe tutoyant, dis franchement si elle va l'aimer et pourquoi, en citant ses propres films (avec [[Titre|année]]). Puis une phrase : « Dans quel état d'esprit le regarder ».`}`, { onText: ({ text }) => { el.innerHTML = md(text); } }); ls.set(k, text); }
    catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
  };
}

/* ---------- vrai site : distribution, synopsis, recommandations ---------- */
function renderSite(f, L) {
  const cs = $('#castS'), c = $('#cast'); if (!cs) return;
  const people = [...(L.dirs || []).map(x => ({ ...x, role: f.k === 's' ? 'Création' : 'Réalisation' })), ...(L.cast || [])];
  if (people.length) { cs.hidden = false; c.innerHTML = people.map(x => `<a href="#personne-${slug(x.n)}"><div class="ph">${safeUrl(x.photo) ? `<img src="${esc(x.photo)}" alt="${esc(x.n)}" loading="lazy">` : esc((x.n || '?')[0])}</div><b>${esc(x.n)}</b><small>${esc(x.role || '')}</small></a>`).join(''); }
  const tr = $('#trailer'); if (tr && L.trailer) { tr.href = L.trailer; tr.hidden = false; }
  if (L.duree && $('#fDur') && !$('#fDur').textContent) $('#fDur').textContent = f.k === 's' ? (L.saisons ? plural(L.saisons, 'saison') : '') : `${Math.floor(L.duree / 60)} h ${String(L.duree % 60).padStart(2, '0')}`;
  const ed = $('#edito');
  if (!S.sample && ed && !ed.querySelector('.accroche')) ed.innerHTML = `${L.tagline ? `<p class="accroche">${esc(L.tagline)}</p>` : ''}${L.resumeTmdb ? `<div class="prose"><p>${esc(L.resumeTmdb)}</p></div>` : '<p class="mut">Pas de résumé disponible.</p>'}`;
  const more = $('#more');
  if (more && !S.sample && L.reco?.length) { const films = L.reco.filter(x => x.t && x.y).map(x => tmdbToFilm(x)); more.innerHTML = `<div class="sech"><div><h2>Si vous aimez</h2><p>Œuvres proches, d'après les spectateurs de TMDB.</p></div></div>${rowOf(films)}`; films.forEach(x => x.src === 'tmdb' && persistFilm(x)); }
}
