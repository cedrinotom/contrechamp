/* Contrechamp — LES UNIVERS : collections éditoriales immersives (remplacent le plan de métro « Le Réseau »).
   Les 25 anciens parcours sont conservés tels quels (mêmes identifiants, même ordre de visionnage) dans la famille « culturels ». */
const FAMS = { emo: ['Univers émotionnels', 'Des films réunis par ce qu\'ils font ressentir.'], aes: ['Univers esthétiques', 'Des films réunis par leur lumière, leurs lieux, leurs couleurs.'], psy: ['Univers psychologiques', 'Des films réunis par une obsession, un trouble, une mécanique intime.'], cul: ['Univers culturels', 'Des parcours dans l\'ordre : mouvements, cinéastes, pays et genres.'] };
window.UNIVERS = [];
function buildUnivers() {
  const L = [];
  for (const u of S.jeux?.univers || []) L.push({ ...u, ordered: u.fam === 'cul' });
  (S.content?.parcours || []).forEach(p => L.push({ id: p.id, fam: 'cul', t: p.t, d: p.i, n: p.n, col: p.col, f: p.f, ordered: true, legacy: true }));
  for (const u of L) u.films = u.f.map(r => refFilm(r)).filter(Boolean);
  window.UNIVERS = L.filter(u => u.films.length >= 4);
}
const uniById = id => window.UNIVERS.find(u => u.id === id);
/* Chaque univers a sa lumière : froide pour la science-fiction, fumée pour les thrillers, solaire pour les étés, contrastée pour le noir, lente pour le contemplatif */
function uniAmb(u) { const id = u.id; if (/nuits-la|hotels|pluie|noir|polar/.test(id)) return 'noir'; if (/etes|ete|medit|vacances/.test(id)) return 'summer'; if (/luxe|manip|apparen|narrat|descente|obsess|ambig|famill/.test(id)) return 'smoke'; if (/tokyo|sf|science|espace|futur/.test(id)) return 'cold'; if (u.fam === 'emo' || /contempl|encadre|lent/.test(id)) return 'calm'; return ambFor(u.films[0]) || 'calm'; }
function uniProgress(u) { const s = u.films.filter(f => isSeen(f.id)).length; return { s, n: u.films.length, p: Math.round(s / u.films.length * 100) }; }
function uniTile(u) {
  const k = u.films.find(f => backUrl(f.id)) || u.films[0]; const pr = uniProgress(u);
  return `<a class="tile" href="#univers-${esc(u.id)}" data-bd="${esc(k.id)}"><div class="bd">${backHTML(k, '(max-width:600px) 92vw, 420px')}</div><div><b>${esc(u.t)}</b><small>${plural(pr.n, 'œuvre')}${pr.s ? ` · ${pr.s} vue${pr.s > 1 ? 's' : ''}` : ''}${S.state.uniSaved?.[u.id] ? ' · enregistré' : ''}</small></div></a>`;
}
function viewUnivers() {
  if (!window.UNIVERS.length) buildUnivers();
  const saved = window.UNIVERS.filter(u => S.state.uniSaved?.[u.id]);
  const feat = window.UNIVERS[hash(today()) % window.UNIVERS.length];
  setView(`<section class="hero" style="min-height:min(78vh,760px)"><div class="bd" id="uSlides">${feat.films.slice(0, 5).map((f, i) => `<div style="position:absolute;inset:0;opacity:${i ? 0 : 1};transition:opacity 1.4s" data-bd="${esc(f.id)}">${backHTML(f)}</div>`).join('')}</div>
   <div class="hin one"><div class="stg"><div class="t-meta">Les Univers</div><h1 class="t-film" style="--fit:10vw;margin-top:12px">Les Univers</h1><p class="t-acc" style="margin-top:14px;max-width:34ch">Des familles de films reliées par une émotion, une lumière, une obsession ou une histoire.</p>
   <div class="acts"><a class="btn" href="#univers-${esc(feat.id)}">Entrer dans « ${esc(feat.t)} »</a></div></div></div></section>
   <div class="wrap">
    ${saved.length ? `<section class="sec rv">${secH('Vos univers enregistrés', 'À reprendre')}<div class="tiles">${saved.map(uniTile).join('')}</div></section>` : ''}
    <section class="sec rv" id="ciSec"></section>
    ${window.CC_SITE ? programmerBox() : ''}
    ${Object.entries(FAMS).map(([k, [t, d]]) => { const L = window.UNIVERS.filter(u => u.fam === k); return L.length ? `<section class="sec rv" id="fam-${k}">${secH(plural(L.length, 'univers'), t, d)}<div class="tiles">${L.map(uniTile).join('')}</div></section>` : ''; }).join('')}
   </div>`, feat.films[0]);
  feat.films.slice(0, 5).forEach(upgradeBack); if (window.CC_SITE) wireProgrammer();
  cineastesSection($('#ciSec'));
  uSlides();
}
function uSlides() {
  const box = $('#uSlides'); if (!box || RM.matches) return; let i = 0; const its = [...box.children];
  const t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(t); its[i].style.opacity = 0; i = (i + 1) % its.length; its[i].style.opacity = 1; }, 5200);
}
function viewUnivers1(id) {
  if (!window.UNIVERS.length) buildUnivers();
  const u = uniById(id); if (!u) return viewUnivers();
  const pr = uniProgress(u); const saved = !!S.state.uniSaved?.[u.id]; const k = u.films[0];
  const next = u.ordered ? u.films.find(f => !isSeen(f.id)) : null;
  const sibs = window.UNIVERS.filter(x => x.fam === u.fam && x !== u).sort((a, b) => hash(a.id + u.id) - hash(b.id + u.id)).slice(0, 3);
  setView(`<section class="hero" style="min-height:min(86vh,820px)"><div class="bd" id="uSlides">${u.films.slice(0, 6).map((f, i) => `<div style="position:absolute;inset:0;opacity:${i ? 0 : 1};transition:opacity 1.4s" data-bd="${esc(f.id)}">${backHTML(f)}</div>`).join('')}</div>
   <div class="hin one"><div class="stg"><div class="t-meta"><a href="#univers" style="text-decoration:none">Les Univers</a> · ${esc(FAMS[u.fam][0])}${u.n ? ' · ' + esc(u.n) : ''}</div>
    <h1 class="t-film" style="--fit:${fitTitle(u.t)};margin-top:12px;max-width:16ch">${esc(u.t)}</h1>
    <p class="t-acc" style="margin-top:16px;max-width:38ch">${esc(u.d)}</p>
    <div style="max-width:420px;margin-top:20px"><div class="t-meta" style="margin-bottom:6px">Votre progression : <b>${pr.s} / ${pr.n}</b></div><div class="timer" style="height:6px"><i style="width:${pr.p}%"></i></div></div>
    <div class="acts">${next ? `<a class="btn" href="#film-${esc(next.id)}">${pr.s ? 'Continuer' : 'Commencer'} : ${esc(title(next))}</a>` : ''}<button class="btn ghost" id="uSave" aria-pressed="${saved}">${saved ? '✓ Enregistré' : 'Enregistrer'}</button><button class="btn ghost" id="uShare">Partager</button></div></div></div></section>
   <div class="wrap">
    ${u.ordered ? `<section class="sec"><div class="t-meta" style="margin-bottom:14px">Dans l'ordre conseillé</div><div style="display:grid;gap:14px">${u.films.map((f, i) => uniStep(f, i)).join('')}</div></section>`
      : `<section class="sec"><div class="split" style="grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))">${u.films.slice(0, 2).map(f => uniBig(f)).join('')}</div><div class="grid" style="margin-top:28px">${u.films.slice(2).map(f => card(f)).join('')}</div></section>`}
    <section class="sec rv">${secH('Dans la même famille', FAMS[u.fam][0])}<div class="tiles">${sibs.map(uniTile).join('')}</div></section>
   </div>`, k);
  u.films.slice(0, 6).forEach(upgradeBack); uSlides(); setAmb(uniAmb(u));
  $('#uSave').onclick = () => { S.state.uniSaved = S.state.uniSaved || {}; if (S.state.uniSaved[u.id]) delete S.state.uniSaved[u.id]; else S.state.uniSaved[u.id] = today(); saveState(); const on = !!S.state.uniSaved[u.id]; $('#uSave').textContent = on ? '✓ Enregistré' : 'Enregistrer'; $('#uSave').setAttribute('aria-pressed', on); toast(on ? 'Univers enregistré dans votre profil' : 'Retiré de vos univers'); };
  $('#uShare').onclick = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: u.t + ' · Contrechamp', text: u.d, url }); else { await navigator.clipboard.writeText(url); toast('Lien copié'); } } catch { } };
  $$('[data-seen]').forEach(b => b.onclick = () => { const on = toggleSeen(b.dataset.seen); b.textContent = on ? '✓ Vu' : 'Marquer comme vu'; b.setAttribute('aria-pressed', on); });
}
function uniStep(f, i) {
  const si = seenInfo(f); const acc = accroche(f);
  return `<article class="panel rv ustep" style="display:grid;gap:18px;align-items:center;padding:14px 18px">
   <div class="t-score" style="font-size:40px;color:${si.seen ? 'var(--acc)' : 'var(--dim)'};min-width:52px;text-align:center">${i + 1}</div>
   <a class="card" href="#film-${esc(f.id)}" data-pv="${esc(f.id)}"><div class="po">${posterHTML(f)}</div></a>
   <div><h3 style="font-size:clamp(22px,2.2vw,30px)"><a href="#film-${esc(f.id)}" style="text-decoration:none">${tt(f)}</a></h3><div class="t-meta seps" style="margin-top:6px"><span>${esc(f.y)}</span>${f.d[0] ? `<span>${esc(f.d[0])}</span>` : ''}${durOf(f) ? `<span>${rtLabel(durOf(f))}</span>` : ''}</div>${acc ? `<p class="sm mut" style="margin:8px 0 0;font-family:var(--fs);font-style:italic;font-size:18px">${esc(acc)}</p>` : f.m ? `<p class="sm mut" style="margin:8px 0 0">${esc(moodsOf(f).join(', '))}</p>` : ''}</div>
   <button class="btn ${si.seen ? 'accent' : 'ghost'} sm" data-seen="${esc(f.id)}" aria-pressed="${si.seen}">${si.seen ? '✓ Vu' : 'Marquer comme vu'}</button></article>`;
}
function uniBig(f) {
  const acc = accroche(f);
  return `<a class="band" href="#film-${esc(f.id)}" data-pv="${esc(f.id)}" style="text-decoration:none;min-height:400px"><div class="bd" data-bd="${esc(f.id)}">${backHTML(f)}</div><div><div class="t-meta">${esc(f.y)}${f.d[0] ? ' · ' + esc(f.d[0]) : ''}</div><h3 class="t-col" style="margin:8px 0">${esc(title(f))}</h3>${acc ? `<p class="t-acc" style="font-size:22px">${esc(acc)}</p>` : ''}</div></a>`;
}
