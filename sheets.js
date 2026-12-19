/* Contrechamp — micro-fiches superposées.
   Film, personne ou facette (genre, ambiance, pays, décennie…) s'ouvrent dans un panneau sans quitter la page :
   pile imbriquée, retour interne, « tout fermer », Échap, clic à l'extérieur, geste vers le bas sur mobile, bouton précédent du navigateur.
   La page en dessous n'est jamais redessinée : position, filtres, recherche et conversation restent intacts. */
const SH = { stack: [], el: null, lastFocus: null, cache: new Map() };
function sheetRoot() {
  if (SH.el) return SH.el;
  const el = document.createElement('div'); el.id = 'sheet'; el.className = 'sheet-wrap'; el.hidden = true;
  el.innerHTML = `<div class="sheet-dim" data-shclose></div><section class="sheet mat-tint" role="dialog" aria-modal="true" aria-labelledby="shTitle"><div class="sheet-grab" aria-hidden="true"></div><header class="sheet-bar"><button class="btn ghost icon sm" id="shBack" aria-label="Revenir à la fiche précédente">←</button><nav class="sheet-crumbs" id="shCrumbs" aria-label="Fiches ouvertes"></nav><button class="btn ghost sm" id="shAll">Tout fermer</button><button class="btn ghost icon sm" id="shX" aria-label="Fermer la fiche">✕</button></header><div class="sheet-body" id="shBody" tabindex="-1"></div></section>`;
  document.body.append(el); SH.el = el;
  $('#shBack').onclick = () => history.back();
  $('#shX').onclick = () => history.back();
  $('#shAll').onclick = () => closeAllSheets();
  el.querySelector('[data-shclose]').onclick = () => closeAllSheets();
  // geste vers le bas sur mobile
  let y0 = null; const bar = el.querySelector('.sheet-grab');
  const sheet = el.querySelector('.sheet');
  const start = e => { if ($('#shBody').scrollTop > 0) return; y0 = e.touches[0].clientY; };
  const move = e => { if (y0 == null) return; const dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; };
  const end = e => { if (y0 == null) return; const dy = (e.changedTouches[0].clientY - y0); sheet.style.transform = ''; y0 = null; if (dy > 110) history.back(); };
  [bar, el.querySelector('.sheet-bar')].forEach(n => { n.addEventListener('touchstart', start, { passive: true }); n.addEventListener('touchmove', move, { passive: true }); n.addEventListener('touchend', end); });
  return el;
}
function openSheet(entry) {
  const el = sheetRoot(); pvClose && PV.id && pvClose(true);
  if (!SH.stack.length) { SH.lastFocus = document.activeElement; document.documentElement.classList.add('sheet-open'); }
  const top = SH.stack.at(-1); if (top) top.scroll = $('#shBody').scrollTop;
  SH.stack.push(entry); history.pushState({ sheet: SH.stack.length, hash: location.hash }, '', location.hash || '#accueil');
  el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
  renderSheet();
}
function closeAllSheets() { const n = SH.stack.length; if (n) history.go(-n); }
addEventListener('popstate', e => {
  const want = e.state?.sheet || 0;
  if (!SH.stack.length && !want) return;
  if (want < SH.stack.length) { SH.stack.length = want; if (want) renderSheet(true); else hideSheet(); }
});
function hideSheet() {
  const el = SH.el; if (!el) return; el.classList.remove('on'); document.documentElement.classList.remove('sheet-open');
  setTimeout(() => { if (!SH.stack.length) el.hidden = true; }, 260);
  SH.lastFocus?.focus?.({ preventScroll: true });
}
function crumbName(e) { return e.label || (e.type === 'film' ? (S.byId.get(e.id) ? title(S.byId.get(e.id)) : 'Film') : e.type === 'person' ? (e.n || 'Personne') : (e.name || 'Sélection')); }
async function renderSheet(restore) {
  const e = SH.stack.at(-1); const body = $('#shBody'); if (!e) return;
  $('#shBack').hidden = SH.stack.length < 2;
  $('#shCrumbs').innerHTML = SH.stack.map((x, i) => `<button class="crumb" data-crumb="${i}" ${i === SH.stack.length - 1 ? 'aria-current="true"' : ''}>${esc(crumbName(x))}</button>`).join('<span aria-hidden="true">›</span>');
  $$('#shCrumbs [data-crumb]').forEach(b => b.onclick = () => { const i = +b.dataset.crumb; const back = SH.stack.length - 1 - i; if (back > 0) history.go(-back); });
  body.innerHTML = '<div class="sheet-load"><span class="ld"><i></i><i></i></span></div>';
  try {
    if (e.type === 'film') await sheetFilm(e, body); else if (e.type === 'person') await sheetPerson(e, body); else sheetFacet(e, body);
  } catch (err) { body.innerHTML = `<div class="sheet-pad"><h2 class="t-col">Fiche indisponible</h2><p class="mut">${esc(err.message === 'introuvable' ? 'Cette œuvre est introuvable chez TMDB.' : 'La source ne répond pas pour le moment.')}</p><button class="btn" id="shRetry">Réessayer</button></div>`; $('#shRetry').onclick = () => renderSheet(); }
  $('#shCrumbs').lastElementChild?.scrollIntoView?.({ inline: 'end', block: 'nearest' });
  body.scrollTop = restore ? (e.scroll || 0) : 0; body.focus({ preventScroll: true });
}
const ASPECTS = ['L\'histoire', 'La photographie', 'La tension', 'Les personnages', 'Les acteurs', 'La réalisation', 'Les dialogues', 'L\'émotion', 'Le rythme', 'L\'univers'];
async function sheetFilm(e, body) {
  let f = e.id ? S.byId.get(e.id) : null;
  if (!f && e.tm) f = CAT.byTm.get(+e.tm) || await extFilm(e.tm, e.kind || 'movie');
  if (!f) throw new Error('introuvable');
  e.id = f.id; $('#shCrumbs [aria-current]') && ($('#shCrumbs [aria-current]').textContent = title(f));
  const det = await getDetail(f); const L = det ? null : await getLite(f);
  const si = seenInfo(f); const acc = accroche(f);
  const ov = det?.ov || L?.resume || S.fiches.get(f.id)?.synopsis || ''; const ovEn = !ov && det?.oven;
  const rt = f.rt || durOf(f); const tr = det?.tr ? 'https://www.youtube.com/watch?v=' + det.tr : L?.trailer;
  const cast = det?.c?.length ? det.c.slice(0, 12).map(([id, n, ch, ph]) => ({ id, n, ch, ph })) : (L?.cast?.length ? L.cast : f.c.map(n => ({ n })));
  const dirs = det?.d?.length ? det.d.map(([id, n], i) => ({ id, n, ph: det.dph?.[i] })) : f.d.map(n => ({ n }));
  const crew = det?.crew || {}; const prov = det?.prov; const mo = f.m?.mo || []; const auto = !!f.m?.auto;
  const sim = similar(f, 10); const aspects = S.state.aspects?.[f.id] || [];
  const pp = (x, role) => `<button class="pchip" data-person="${x.id || ''}" data-pn="${esc(x.n)}">${x.ph ? `<img src="${TMI(x.ph, 'w185')}" alt="" loading="lazy">` : `<span>${esc((x.n || '?')[0])}</span>`}<b>${esc(x.n)}</b><small>${esc(role || '')}</small></button>`;
  const crewLine = [['Scénario', crew.sc], ['Image', crew.ph], ['Musique', crew.mu], ['Montage', crew.ed]].filter(([, a]) => a?.length);
  body.innerHTML = `<div class="sh-hero">${f.b || backUrl(f.id) ? `<div class="sh-bd">${imgTag(backUrl(f.id), '', true)}</div>` : `<div class="sh-bd soft">${backHTML(f)}</div>`}<a class="sh-po po" href="#film-${esc(f.id)}" data-full title="Ouvrir la fiche complète" aria-label="Ouvrir la fiche complète de ${esc(title(f))}">${posterHTML(f, 1)}<span class="sh-full">Fiche complète →</span></a></div>
  <div class="sheet-pad">
   <div class="t-meta seps">${f.g.map(g => `<button class="lnk" data-facet="genre:${g}">${esc(GENRES[g]?.n || g)}</button>`).join('')}${f.k !== 'f' ? `<span>${KINDS[f.k]}</span>` : ''}</div>
   <h2 class="t-col sh-title" id="shTitle">${tt(f)}</h2>
   ${titleOpts(f).length > 1 ? `<div class="mut sm">${titleOpts(f).slice(1).map(esc).join(' · ')}</div>` : ''}
   <div class="t-meta seps" style="margin-top:10px"><button class="lnk" data-facet="decade:${Math.floor(f.y / 10) * 10}"><b>${esc(f.y || '')}</b></button>${dirs.slice(0, 2).map(x => `<button class="lnk" data-person="${x.id || ''}" data-pn="${esc(x.n)}">${esc(x.n)}</button>`).join('')}${rt ? `<span>${rtLabel(rt)}${f.k === 's' ? ' / épisode' : ''}</span>` : ''}${f.co.slice(0, 2).map(c => `<button class="lnk" data-facet="country:${c}">${esc(COUNTRIES[c] || c)}</button>`).join('')}</div>
   ${acc ? `<p class="t-acc" style="margin:16px 0 8px">${esc(acc)}</p>` : ''}
   ${ov ? `<p class="t-syn">${esc(ov)}</p><p class="t-ann">Synopsis : ${det ? 'TMDB' : L ? 'TMDB' : 'IA de Contrechamp'}</p>` : ovEn ? `<p class="t-syn" lang="en">${esc(ovEn)}</p><p class="t-ann">Synopsis disponible seulement en anglais (TMDB).</p>` : `<p class="mut sm">Aucun synopsis français fiable n'est disponible pour cette œuvre.</p>`}
   ${mo.length ? `<div class="chips" style="margin-top:12px">${mo.map(k => `<button class="chip" data-facet="mood:${k}">${esc(MOODS[k])}</button>`).join('')}</div><p class="t-ann" style="margin-top:6px">${auto ? 'Ambiances estimées automatiquement (genres et mots-clés).' : 'Ambiances annotées par la rédaction.'}</p>` : ''}
   <div class="sh-acts">
    <a class="btn accent sm" href="#film-${esc(f.id)}" data-full>Fiche complète</a>
    <button class="btn sm" data-a="wl" aria-pressed="${si.wl}">${si.wl ? '✓ À voir' : '+ À voir'}</button>
    <button class="btn ghost sm" data-a="seen" aria-pressed="${si.seen}">${si.seen ? '✓ Déjà vu' : 'Déjà vu'}</button>
    <button class="btn ghost sm" data-a="love" aria-pressed="${!!S.state.manual?.love?.includes(f.id)}">♥ J'adore</button>
    <button class="btn ghost sm" data-a="more">Plus comme celui-ci</button>
    <button class="btn ghost sm" data-a="nope">Ne plus me proposer</button>
    ${tr && window.CC_SITE ? `<button class="btn ghost sm" data-a="tr">${PLAY} Bande-annonce</button>` : ''}
   </div>
   <div class="sh-aspects" ${S.state.manual?.love?.includes(f.id) || si.seen ? '' : 'hidden'}><div class="t-meta" style="margin:14px 0 8px">Qu'avez-vous aimé ?</div><div class="chips">${ASPECTS.map(a => `<button class="chip" data-asp="${esc(a)}" aria-pressed="${aspects.includes(a)}">${esc(a)}</button>`).join('')}</div></div>
   ${prov && (prov.sub.length || prov.free.length || prov.rent.length) ? `<div class="sh-sec"><div class="t-meta">Où le regarder en France · relevé le ${esc(frDate(prov.at))}</div><div class="prov" style="margin-top:10px">${[['Abonnement', prov.sub], ['Gratuit', prov.free], ['Location et achat', prov.rent]].filter(x => x[1].length).map(([t, a]) => `<div class="pgrp"><h3>${t}</h3><div class="plogos">${a.map(([n, l]) => l && window.CC_SITE ? `<span class="plogo" title="${esc(n)}"><img src="${TMI(l, 'w92')}" alt="${esc(n)}" loading="lazy"></span>` : `<span class="plogo txt">${esc(n)}</span>`).join('')}</div></div>`).join('')}</div><p class="t-ann">Disponibilités fournies par JustWatch via TMDB.${prov.link ? ` <a href="${esc(prov.link)}" target="_blank" rel="noopener">Détail ↗</a>` : ''}</p></div>` : ''}
   ${f.vc ? `<div class="sh-sec"><div class="t-meta">Note des utilisateurs de TMDB</div><p style="margin:6px 0 0"><b class="acc">${String(f.v).replace('.', ',')}/10</b> <span class="mut sm">· ${f.vc.toLocaleString('fr-FR')} votes</span></p></div>` : ''}
   <div class="sh-sec"><div class="t-meta">Réalisation et interprétation</div><div class="pchips">${dirs.map(x => pp(x, f.k === 's' ? 'Création' : 'Réalisation')).join('')}${cast.map(x => pp(x, x.ch || x.role || '')).join('')}</div></div>
   ${crewLine.length ? `<div class="sh-sec"><div class="t-meta">Équipe</div><dl class="crew">${crewLine.map(([k, a]) => `<dt>${k}</dt><dd>${a.map(([id, n]) => `<button class="lnk" data-person="${id}" data-pn="${esc(n)}">${esc(n)}</button>`).join(', ')}</dd>`).join('')}</dl></div>` : ''}
   ${det?.col ? `<div class="sh-sec"><div class="t-meta">Saga</div><button class="chip" data-facet="col:${det.col[0]}" data-fn="${esc(det.col[1])}">${esc(det.col[1])}</button></div>` : ''}
   ${det?.kw?.length ? `<div class="sh-sec"><div class="t-meta">Mots-clés (TMDB)</div><div class="chips">${det.kw.slice(0, 10).map(k => `<span class="tag">${esc(k)}</span>`).join('')}</div></div>` : ''}
   ${sim.length ? `<div class="sh-sec"><div class="t-meta">Films proches</div><div class="sh-row">${sim.map(x => `<button class="sh-mini" data-film="${esc(x.id)}"><div class="po">${posterHTML(x)}</div><span>${esc(title(x))}</span><small>${x.y}</small></button>`).join('')}</div></div>` : ''}
   <p class="t-ann" style="margin-top:24px">Données : TMDB${prov ? ', JustWatch' : ''}. Cette fiche est un aperçu ; la <a href="#film-${esc(f.id)}" data-full>fiche complète</a> réunit notes, regard du Critique et Contrechamp.</p>
  </div>`;
  applyPal(palOf(f)); if (backUrl(f.id)) extractPal(f, backUrl(f.id));
  $$('[data-a]', body).forEach(b => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'wl') { const on = toggleWL(f.id); b.textContent = on ? '✓ À voir' : '+ À voir'; b.setAttribute('aria-pressed', on); toast(on ? 'Ajouté à « À voir »' : 'Retiré de « À voir »'); }
    if (a === 'seen') { const on = toggleSeen(f.id); b.textContent = on ? '✓ Déjà vu' : 'Déjà vu'; b.setAttribute('aria-pressed', on); $('.sh-aspects', body).hidden = !on && !S.state.manual?.love?.includes(f.id); }
    if (a === 'love') { const M = S.state.manual = S.state.manual || { love: [], hate: [], moods: {}, genres: {} }; const i = M.love.indexOf(f.id); i >= 0 ? M.love.splice(i, 1) : M.love.push(f.id); saveState(); TASTE = null; b.setAttribute('aria-pressed', i < 0); $('.sh-aspects', body).hidden = false; toast(i < 0 ? 'Ajouté à vos coups de cœur : dites-nous ce que vous avez aimé' : 'Retiré de vos coups de cœur'); }
    if (a === 'more') openSheet({ type: 'facet', facet: 'similar', v: f.id, name: 'Proches de ' + title(f) });
    if (a === 'nope') { nope(f.id); toast('Ce film ne vous sera plus proposé'); }
    if (a === 'tr') trailerDialog(tr);
  });
  $$('[data-asp]', body).forEach(b => b.onclick = () => { S.state.aspects = S.state.aspects || {}; const L2 = S.state.aspects[f.id] = S.state.aspects[f.id] || []; const k = b.dataset.asp; const i = L2.indexOf(k); i >= 0 ? L2.splice(i, 1) : L2.push(k); b.setAttribute('aria-pressed', i < 0); saveState(); TASTE = null; });
}
async function personData(e) {
  const key = e.pid ? 'p' + e.pid : 'n' + norm(e.n); if (SH.cache.has(key)) return SH.cache.get(key);
  let d = null;
  if (window.CC_SITE) {
    const u = e.pid ? `/api/film?op=person2&id=${e.pid}` : `/api/film?op=person&n=${encodeURIComponent(e.n)}`;
    d = await fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
    if (d && !e.pid && d.works) d = { n: d.n || e.n, photo: d.photo ? d.photo.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, '') : '', dept: d.metier || '', bio: d.bio || '', bioLang: d.bio ? 'fr' : '', birth: d.naissance, death: d.deces, place: d.lieu, works: (d.works || []).map(w => ({ t: w.t, fr: w.fr || '', y: w.y, p: (w.poster || '').replace(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+/, ''), roles: d.dir ? 'R' : 'A', kind: w.k === 's' ? 'tv' : 'movie', v: 0, vc: 0, pop: 0 })) };
  }
  SH.cache.set(key, d); return d;
}
async function sheetPerson(e, body) {
  const d = await personData(e);
  const name = d?.n || e.n; e.n = name;
  const loc = people().get(slug(name)); const locFilms = loc ? [...new Set([...loc.dir, ...loc.act])] : [];
  let works = (d?.works || []).map(w => ({ ...w, f: w.tm ? CAT.byTm.get(w.tm) : (findFilm(w.t, w.y) || findFilm(w.fr, w.y)) }));
  if (!works.length) works = locFilms.map(f => ({ tm: f.tm, t: f.t, fr: f.fr, y: f.y, p: f.p || '', v: f.v || 0, vc: f.vc || 0, pop: f.pop || 0, roles: (loc.dir.includes(f) ? 'R' : '') + (loc.act.includes(f) ? 'A' : ''), kind: f.k === 's' ? 'tv' : 'movie', f }));
  const roles = [...new Set(works.flatMap(w => [...w.roles]))]; const RL = { A: 'Interprétation', R: 'Réalisation', S: 'Scénario', P: 'Image', M: 'Musique', E: 'Montage', X: 'Production' };
  // collaborations fréquentes, calculées sur les œuvres de la base
  const co = new Map(); for (const w of works) { const f = w.f; if (!f) continue; for (const n of [...f.d, ...f.c]) if (n !== name) co.set(n, (co.get(n) || 0) + 1); }
  const collab = [...co.entries()].filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const fav = !!S.state.favPeople?.[slug(name)];
  const seenN = works.filter(w => w.f && isSeen(w.f.id)).length;
  body.innerHTML = `<div class="sheet-pad"><div class="sh-person"><div class="sh-ph">${d?.photo ? `<img src="${TMI(d.photo, 'w342')}" alt="${esc(name)}">` : `<span>${esc(name[0])}</span>`}</div><div>
    <div class="t-meta">${esc((roles.map(r => RL[r]).filter(Boolean).slice(0, 3).join(' · ')) || (d?.dept || 'Cinéma'))}</div><h2 class="t-col sh-title" id="shTitle">${esc(name)}</h2>
    <div class="mut sm">${[d?.birth && 'Naissance : ' + frDate(d.birth) + (d.place ? ', ' + d.place : ''), d?.death && 'Décès : ' + frDate(d.death)].filter(Boolean).map(esc).join('<br>')}</div>
    <div class="sh-acts"><button class="btn sm" id="pFav" aria-pressed="${fav}">${fav ? '★ Favori' : '☆ Ajouter aux favoris'}</button><button class="btn ghost sm" id="pAsk">Un film avec ${esc(name.split(' ')[0])}</button>${!d && loc ? `<a class="btn ghost sm" href="#personne-${esc(slug(name))}" data-full>Page complète</a>` : ''}</div></div></div>
   <div class="sh-sec" id="pAw" hidden></div>
   ${d?.bio ? `<p class="sh-bio">${esc(d.bio.length > 700 ? d.bio.slice(0, d.bio.lastIndexOf('.', 700) + 1 || 700) + ' …' : d.bio)}</p><p class="t-ann">${d.bioLang === 'en' ? 'Biographie disponible seulement en anglais (TMDB).' : 'Biographie : TMDB.'}</p>` : ''}
   ${works.length ? `<div class="sh-sec"><div class="t-meta">Filmographie · ${works.length} œuvres${seenN ? ` · ${seenN} vues` : ''}</div>
    <div class="chips" style="margin:10px 0" id="pSort">${[['pop', 'Popularité'], ['chrono', 'Chronologie'], ['note', 'Note'], ['perso', 'Pour vous'], ['unseen', 'Non vues']].map(([k, n], i) => `<button class="chip" data-s="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}${roles.length > 1 ? `<select id="pRole" aria-label="Filtrer par métier" style="min-height:36px;width:auto"><option value="">Tous les métiers</option>${roles.map(r => `<option value="${r}">${RL[r] || r}</option>`).join('')}</select>` : ''}</div>
    <div class="filmo" id="pFilmo"></div></div>` : '<p class="mut">Aucune filmographie disponible.</p>'}
   ${collab.length ? `<div class="sh-sec"><div class="t-meta">Collaborations fréquentes (dans la base)</div><div class="chips" style="margin-top:8px">${collab.map(([n, c]) => `<button class="chip" data-pn="${esc(n)}" data-person="">${esc(n)} <span class="mut">${c}</span></button>`).join('')}</div></div>` : ''}
   <p class="t-ann" style="margin-top:22px">Données : TMDB.</p></div>`;
  let sort = 'pop', role = '';
  const draw = () => {
    let L = works.filter(w => !role || w.roles.includes(role));
    if (sort === 'unseen') L = L.filter(w => !(w.f && isSeen(w.f.id)));
    const sc = { pop: w => -(w.pop || w.vc / 100), chrono: w => -(w.y || 0), note: w => -(w.vc >= 30 ? w.v : 0), perso: w => -(w.f ? persoScore(w.f) : -9), unseen: w => -(w.pop || 0) }[sort];
    L.sort((a, b) => sc(a) - sc(b));
    $('#pFilmo').innerHTML = L.slice(0, 80).map(w => `<button class="filmo-it" ${w.f ? `data-film="${esc(w.f.id)}"` : `data-tm="${w.tm}" data-kind="${w.kind}"`}><span class="po">${w.f ? posterHTML(w.f) : w.p && window.CC_SITE ? `<img src="${TMI(w.p, 'w185')}" alt="" loading="lazy">` : ''}</span><span><b>${esc(w.fr && S.tmode === 'fr' ? w.fr : w.t)}</b><small>${esc([w.y, w.ch || w.roles.split('').map(r => RL[r]).filter(Boolean).join(', ')].filter(Boolean).join(' · '))}</small>${w.f && isSeen(w.f.id) ? '<i class="seen">Vu</i>' : ''}${!w.f ? '<i class="ext">Hors base</i>' : ''}</span>${w.vc >= 30 ? `<em>${String(Math.round(w.v * 10) / 10).replace('.', ',')}</em>` : ''}</button>`).join('') || '<p class="mut">Aucune œuvre pour ce filtre.</p>';
  };
  if (works.length) { draw(); $$('#pSort [data-s]').forEach(b => b.onclick = () => { sort = b.dataset.s; $$('#pSort [data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }); $('#pRole') && ($('#pRole').onchange = ev => { role = ev.target.value; draw(); }); }
  $('#pFav').onclick = () => { S.state.favPeople = S.state.favPeople || {}; const k = slug(name); if (S.state.favPeople[k]) delete S.state.favPeople[k]; else S.state.favPeople[k] = name; saveState(); const on = !!S.state.favPeople[k]; $('#pFav').textContent = on ? '★ Favori' : '☆ Ajouter aux favoris'; $('#pFav').setAttribute('aria-pressed', on); };
  $('#pAsk').onclick = () => { closeAllSheets(); S.wish = 'Un film avec ' + name; setTimeout(() => { location.hash = 'concierge'; }, 60); };
  awMountPerson(e.pid || d?.id || 0, name, $('#pAw', body));
}
const FACETS = {
  genre: v => ({ name: GENRES[v]?.n || v, test: f => f.g.includes(v) }), mood: v => ({ name: MOODS[v] || v, test: f => f.m?.mo.includes(v) }), aes: v => ({ name: AES[v] || v, test: f => f.m?.ae.includes(v) }),
  country: v => ({ name: COUNTRIES[v] || v, test: f => f.co.includes(v) }), decade: v => ({ name: 'Les années ' + String(v).slice(2) + (v >= 2000 ? '' : '') + ' (' + v + ')', test: f => f.y >= +v && f.y < +v + 10 }),
  feel: v => { const e = FEEL.find(x => x.k === v); return { name: e?.t || v, test: f => e && f.m && e.m.some(m => f.m.mo.includes(m)) }; },
  similar: v => { const f = S.byId.get(v); const L = f ? similar(f, 60) : []; return { name: 'Proches de ' + (f ? title(f) : ''), list: L }; },
  col: v => ({ name: 'Saga', test: () => false })
};
function sheetFacet(e, body) {
  const F = FACETS[e.facet]?.(e.v) || { name: e.name || '', test: () => false }; e.name = e.name || F.name;
  let L = F.list || S.films.filter(f => !isNope(f.id) && F.test(f));
  let sort = 'pop';
  body.innerHTML = `<div class="sheet-pad"><div class="t-meta">${esc({ genre: 'Genre', mood: 'Ambiance', aes: 'Univers visuel', country: 'Pays', decade: 'Décennie', feel: 'Émotion', similar: 'Plus comme celui-ci', col: 'Saga' }[e.facet] || 'Sélection')}</div><h2 class="t-col sh-title" id="shTitle">${esc(e.name)}</h2><p class="mut sm" id="fcN"></p>
   <div class="chips" id="fcS" style="margin:12px 0">${[['pop', 'Les plus vus'], ['note', 'Les mieux notés'], ['new', 'Récents'], ['old', 'Anciens'], ['perso', 'Pour vous'], ['unseen', 'Non vus']].map(([k, n], i) => `<button class="chip" data-s="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div><div class="sh-grid" id="fcG"></div>
   ${e.facet === 'mood' && L.some(f => f.m?.auto) ? '<p class="t-ann">Mélange d\'annotations éditoriales et d\'estimations automatiques.</p>' : ''}</div>`;
  const draw = () => {
    let A = L.slice(); if (sort === 'unseen') A = A.filter(f => !isSeen(f.id));
    const k = { pop: f => -((f.vc || 0) + (f.cn ? 5000 : 0) + (5 - (f.m?.pop || 3)) * 800), note: f => -((f.vc || 0) >= 100 ? f.v : 0), new: f => -f.y, old: f => f.y, perso: f => -persoScore(f), unseen: f => -((f.vc || 0) + (f.cn ? 5000 : 0)) }[sort];
    A.sort((a, b) => k(a) - k(b)); $('#fcN').textContent = plural(A.length, 'œuvre');
    $('#fcG').innerHTML = A.slice(0, 90).map(f => `<button class="sh-mini" data-film="${esc(f.id)}"><div class="po">${posterHTML(f)}</div><span>${esc(title(f))}</span><small>${f.y}</small></button>`).join('') || '<p class="mut">Aucune œuvre dans la base pour le moment.</p>';
  };
  draw(); $$('#fcS [data-s]').forEach(b => b.onclick = () => { sort = b.dataset.s; $$('#fcS [data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
}
/* Délégation : liens vers les fiches → micro-fiches (sauf « Fiche complète », touches de modification ou nouvel onglet) */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const t = e.target.closest('a[href^="#film-"],a[href^="#personne-"],[data-film],[data-tm],[data-person],[data-pn],[data-facet]');
  if (!t || t.closest('#gstage') || t.hasAttribute('data-full') || t.target === '_blank') return;
  if (t.matches('.chip[data-tri],[data-pvb]')) return;
  e.preventDefault(); e.stopPropagation();
  { const top = SH.stack.at(-1); const h = t.getAttribute('href') || ''; const id = t.dataset.film || (h.startsWith('#film-') ? decodeURIComponent(h.slice(6)) : null);
    if (top?.type === 'film' && id && top.id === id) { location.hash = '#film-' + id; return; } }
  if (t.dataset.film) return openSheet({ type: 'film', id: t.dataset.film });
  if (t.dataset.tm) return openSheet({ type: 'film', tm: +t.dataset.tm, kind: t.dataset.kind || 'movie' });
  if (t.dataset.facet) { const [facet, v] = t.dataset.facet.split(':'); return openSheet({ type: 'facet', facet, v, name: t.dataset.fn || '' }); }
  if (t.hasAttribute('data-person') || t.dataset.pn) return openSheet({ type: 'person', pid: +t.dataset.person || 0, n: t.dataset.pn || t.textContent.trim() });
  const h = t.getAttribute('href');
  if (h.startsWith('#film-')) return openSheet({ type: 'film', id: decodeURIComponent(h.slice(6)) });
  const p = people().get(decodeURIComponent(h.slice(10))); openSheet({ type: 'person', n: p?.n || decodeURIComponent(h.slice(10)).replace(/-/g, ' ') });
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SH.stack.length && !$('.dlg') && !$('#cmdk.on')) { e.preventDefault(); history.back(); } });
