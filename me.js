/* Contrechamp — le Critique (conversation) et le profil */
let chat = ls.get('chat', []);
let chatCtl = null;
function viewCritic() {
  const ideas = S.me ? ['Fais mon portrait de cinéphile', 'Quels sont mes angles morts ?', 'Que regarder ce soir sur mes plateformes ?', 'Un film rare que je vais adorer', 'Quel film ai-je surnoté selon toi ?'] : ['Par où commencer le cinéma japonais ?', 'Un film de niche absolument génial', 'Explique-moi le néoréalisme en 3 films', 'Le meilleur film que personne n\'a vu', 'Que regarder ce soir, plutôt léger ?'];
  const wallF = shuffle((S.me ? [...S.me.map.keys()].map(id => S.byId.get(id)) : S.films.filter(f => f.cn))).slice(0, 32);
  setView(`<div style="position:fixed;inset:0;z-index:-1;overflow:hidden;opacity:.22;pointer-events:none"><div class="wall" style="opacity:1">${mosaic(wallF, 32)}</div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,rgb(10 10 12/.4),var(--bg) 75%)"></div></div>
  <div class="wrap pt"><div class="chat"><div>
   <div style="text-align:center;margin:10px 0 6px"><div class="lab">${S.me ? `Il connaît vos ${plural(S.me.n, 'film')}` : 'Du muet aux séries de l\'année'}</div><h1 style="font-size:clamp(60px,10vw,128px)">Le Critique</h1><p class="serif" style="font-size:clamp(20px,2.2vw,26px);color:var(--mut);margin:6px 0 0">Demandez-lui n'importe quoi. Il a tout vu.</p></div>
   <div class="msgs" id="msgs"></div>
   <div class="chips" id="ideas" style="justify-content:center">${ideas.map(x => `<button class="chip" data-i="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  </div>
  <div class="comp glass"><form id="cf"><textarea id="ci" rows="1" placeholder="Demandez n'importe quoi sur le cinéma…" aria-label="Message au Critique"></textarea><button class="btn" id="cs">Envoyer</button></form>
   <div style="display:flex;gap:16px;align-items:center;margin:4px 8px 2px;flex-wrap:wrap"><label class="toggle"><input type="checkbox" id="cw"> Vérifier sur le web (plateformes, actualité)</label><button class="btn gl sm" id="cc" style="min-height:32px">Nouvelle conversation</button></div></div></div></div>`, { col: '#5b4bd6' });
  drawChat();
  const ci = $('#ci'); ci.addEventListener('input', () => { ci.style.height = 'auto'; ci.style.height = Math.min(200, ci.scrollHeight) + 'px'; });
  ci.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cf').requestSubmit(); } });
  $('#cf').onsubmit = e => { e.preventDefault(); const v = ci.value.trim(); if (!v) return; ci.value = ''; ci.style.height = ''; sendChat(v); };
  $$('#ideas .chip').forEach(b => b.onclick = () => { const v = b.dataset.i; $('#cw').checked = /plateforme|ce soir/i.test(v); sendChat(v); });
  $('#cc').onclick = () => { chatCtl?.abort(); chat = []; ls.set('chat', chat); drawChat(); };
  if (pendingAsk) { const v = pendingAsk; pendingAsk = ''; $('#cw').checked = /ce soir|plateforme|où regarder/i.test(v); sendChat(v); }
}
function drawChat() {
  const m = $('#msgs'); if (!m) return;
  m.innerHTML = chat.length ? chat.map(x => x.role === 'user' ? `<div class="msg u">${esc(x.content)}</div>` : `<div class="msg a glass">${md(x.content)}${citedRow(x.content)}${x.src?.length ? `<div class="srcs">Sources : ${x.src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join(' · ')}</div>` : ''}</div>`).join('') : `<div class="msg a glass"><p>Bonjour. Je suis là pour vous guider dans toute l'histoire du cinéma, des grands classiques aux films que presque personne n'a vus. ${S.me ? 'J\'ai votre Letterboxd sous les yeux : demandez-moi ce que vous voulez, je vous répondrai en connaissant vos goûts.' : 'Importez votre Letterboxd dans <a class="fl" href="#profil">Profil</a> et je vous connaîtrai vraiment.'}</p></div>`;
  $('#ideas') && ($('#ideas').hidden = chat.length > 0);
}
async function sendChat(text) {
  if (!S.sample) { toast("Le Critique n'est pas disponible dans cette vue."); return; }
  chatCtl?.abort(); chatCtl = new AbortController();
  chat.push({ role: 'user', content: text }); drawChat();
  const m = $('#msgs'); const bub = document.createElement('div'); bub.className = 'msg a glass'; bub.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique réfléchit…</p>'; m.append(bub); bub.scrollIntoView({ behavior: 'smooth', block: 'end' });
  const web = $('#cw')?.checked && S.webOK;
  const ctx = `${CRITIC}\nRègles de forme : réponds en français, de façon vivante et précise, en paragraphes courts. Écris CHAQUE titre d'œuvre sous la forme [[Titre international|année]] pour qu'il devienne cliquable. N'invente jamais d'œuvre. Quand tu recommandes, varie les époques et les pays et ose les œuvres méconnues.${web ? ' Tu peux chercher sur le web pour les disponibilités en France et l\'actualité ; cite les plateformes trouvées.' : ''}\n${S.me ? '\nCe que tu sais de la personne :\n' + profileDigest(S.me, 50) + (S.state.subs?.length ? '\nSes abonnements : ' + S.state.subs.join(', ') + '.' : '') : '\nTu ne connais pas encore ses goûts.'}\n${current.startsWith('film-') ? '' : ''}Date du jour : ${frDate(today())}.`;
  const turns = [{ role: 'user', content: ctx }, { role: 'assistant', content: 'Compris. Je suis prêt.' }, ...chat.slice(-12)];
  if (turns[2]?.role === 'assistant') turns.splice(2, 1);
  try {
    const r = await S.sample(turns, { cache: false, signal: chatCtl.signal, webSearch: web || undefined, onText: ({ text }) => { bub.innerHTML = md(text); } });
    chat.push({ role: 'assistant', content: r.text, src: (r.sources || []).filter(s => safeUrl(s.url)).slice(0, 6) }); ls.set('chat', chat.slice(-30)); drawChat();
    $('#msgs').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  } catch (e) { if (e.code === 'cancelled') return; bub.innerHTML = (e.text ? md(e.text) : '') + `<p class="mut">${esc(aiMsg(e))}</p>`; chat.pop(); }
}

/* ---------- profil ---------- */
async function viewProfile() {
  const p = S.me; const man = S.state.manual = S.state.manual || { love: [], hate: [], moods: {}, genres: {} };
  const t = p ? tasteStats(p) : null; const cu = culture();
  const fav = [...(p ? p.films.filter(x => x.r >= 4.5 || x.l).map(x => findFilm(x.n, x.y)) : []), ...man.love.map(id => S.byId.get(id))].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 24);
  const wl = S.films.filter(f => seenInfo(f).wl && !isSeen(f.id));
  const saved = (window.UNIVERS.length ? window.UNIVERS : (buildUnivers(), window.UNIVERS)).filter(u => S.state.uniSaved?.[u.id]);
  const bars = (L, max) => `<div class="bars">${L.map(([n, v, sub]) => `<div class="b"><span>${n}</span><span class="t"><i style="width:${Math.round(v / max * 100)}%"></i></span><span class="mut">${sub ?? v}</span></div>`).join('')}</div>`;
  const heroF = fav[0] || S.byId.get('cinema-paradiso-1988') || S.films[0];
  setView(`<section class="hero" style="min-height:min(70vh,660px)">${heroBd(heroF, true)}<div class="hin one"><div class="stg">
    <div class="t-meta">Votre profil${p?.pseudo ? ' · Letterboxd @' + esc(p.pseudo) + ' · mis à jour le ' + esc(frDate(p.at)) : ''}</div>
    <h1 class="t-film" style="--fit:9vw;margin-top:12px">${esc(p?.name || ls.get('name', '') || 'Vos goûts')}</h1>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0 6px">${[...(p ? [[p.n, 'films vus'], [p.nr, 'notés'], [p.avg ? p.avg.toFixed(2).replace('.', ',') : '—', 'moyenne']] : []), [Object.keys(S.state.seen || {}).length, 'marqués « Déjà vu »'], [wl.length, 'dans ma liste'], [cu.score + ' %', 'des incontournables']].map(([v, l]) => `<div class="score"><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="acts">${p ? '<button class="btn" id="prUp">Actualiser mon Letterboxd</button>' : '<a class="btn" href="#prLb">Importer Letterboxd</a>'}<a class="btn ghost" href="#prMan">Indiquer mes goûts</a><a class="btn ghost ai-only" href="#critique">Discuter avec le Critique</a></div></div></div></section>
   <div class="wrap">
    <section class="sec rv" id="prDna">${dnaBlock()}</section>
    ${constellationBlock()}
    <section class="sec rv ivory panel" id="prMan" style="padding:clamp(22px,4vw,48px)"><div class="t-meta">Profil manuel</div><h2 class="t-col" style="margin:8px 0">Vos goûts, sans Letterboxd</h2><p class="mut">Quelques films aimés, les ambiances que vous recherchez ou fuyez : les recommandations, le Concierge et le film du jour en tiennent compte immédiatement.</p>
     <label class="f" for="mI">Des films que vous aimez</label><form id="mF" style="display:flex;gap:10px"><input id="mI" list="mL" placeholder="Commencez à taper un titre…" style="background:#fff;color:#1b1714"><button class="btn">Ajouter</button></form><datalist id="mL">${S.films.map(f => `<option value="${esc(title(f))} (${f.y})"></option>`).join('')}</datalist>
     <div id="mLove" class="chips" style="margin-top:12px"></div>
     <label class="f">Ambiances <span class="dim">(une fois : j'aime · deux fois : j'évite)</span></label><div class="chips" id="mMo">${Object.entries(MOODS).map(([k, n]) => triChip('mo', k, n, man.moods[k])).join('')}</div>
     <label class="f">Genres</label><div class="chips" id="mG">${Object.entries(GENRES).map(([k, g]) => triChip('g', k, g.n, man.genres[k])).join('')}</div>
    </section>
    <section class="sec rv split" id="prLb">
     <div class="panel">${p ? `<div class="t-meta">Letterboxd</div><h3 class="t-col" style="font-size:32px;margin:8px 0 12px">${plural(p.map.size, 'film reconnu')} sur ${p.n}</h3><p class="mut sm">${p.unmatched.length} films de votre historique ne sont pas dans le catalogue de base.</p><button class="btn ghost sm" id="prDel">Retirer mon profil Letterboxd</button>` : importBox()}</div>
     <div class="panel"><div class="t-meta">Confidentialité</div><h3 class="t-col" style="font-size:32px;margin:8px 0 12px">Partager avec mes amis</h3><label class="toggle"><input type="checkbox" id="prShare" ${S.state.shareProfile === true ? 'checked' : ''}> Rendre mon profil Letterboxd visible dans le mode Soirée</label><p class="t-ann" style="margin-top:10px">Désactivé par défaut : votre historique reste sur cet appareil. Activé, il est enregistré ${window.CC_SITE ? 'sur le serveur du site' : 'dans le stockage de cette application'} et visible des personnes qui utilisent Contrechamp avec vous. Vous pouvez le retirer à tout moment.</p>${p ? '' : `<ol class="steps"><li>Sur <a class="fl" href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener">letterboxd.com → Settings → Import &amp; Export</a>, cliquez sur <b>Export your data</b>.</li><li>Déposez le fichier .zip ci-contre, sans le décompresser.</li></ol>`}</div>
    </section>
    ${fav.length ? `<section class="sec rv">${secH('Notés 4,5 et plus, aimés, ou choisis par vous', 'Vos coups de cœur')}<div id="favf"></div></section>` : ''}
    ${wl.length ? `<section class="sec rv">${secH('À voir', 'Ma liste')}${rowOf(wl.slice(0, 30))}</section>` : ''}
    ${saved.length ? `<section class="sec rv">${secH('Enregistrés', 'Mes univers')}<div class="tiles">${saved.map(uniTile).join('')}</div></section>` : ''}
    ${window.CC_SITE ? `<section class="sec rv mat-satin" style="padding:clamp(20px,3vw,36px);border-radius:var(--r2)">${secH('Le conseiller de culture', 'Vos angles morts', 'Les époques, pays et genres que vous connaissez peu, et des films accessibles pour commencer.', '<button class="btn sm" id="cuGo">Analyser mon profil</button>')}<div id="cuOut"></div></section>` : ''}
    <section class="sec rv">${secH(cu.seenCanon + ' sur ' + cu.canonN + ' incontournables vus', 'Indice de culture ciné', '', `<div class="big acc">${cu.score} %</div>`)}
     <div class="two"><div class="panel"><div class="t-meta">Époques</div>${bars(cu.eras.map(x => [x.n, x.p, x.p + ' %']), 100)}</div><div class="panel"><div class="t-meta">Régions</div>${bars(cu.regs.map(x => [x.n, x.p, x.p + ' %']), 100)}</div></div></section>
    ${p ? `<section class="sec rv two"><div class="panel"><div class="t-meta">Cinéastes les plus vus</div><div class="chips" style="margin-top:12px">${t.dirs.slice(0, 18).map(([d, n]) => `<a class="chip" href="#personne-${slug(d)}">${esc(d)} <span class="mut">${n}</span></a>`).join('')}</div></div><div class="panel"><div class="t-meta">Décennies</div>${bars(t.decades.map(([d, n]) => [d.replace('s', '') + 's', n]), Math.max(1, ...t.decades.map(x => x[1])))}</div></section>
    <section class="sec rv two ai-only"><div class="panel"><div class="t-meta">Portrait par le Critique</div><div id="portrait" class="prose" style="margin-top:12px"></div><p class="t-ann">Un résumé de vos notes est envoyé au fournisseur d'IA configuré lorsque vous lancez la demande.</p></div><div class="panel"><div class="t-meta">Votre plan de route</div><p class="mut sm">Douze œuvres, dans l'ordre, pour aller plus loin.</p><div id="plan"></div></div></section>` : ''}
    <section class="sec rv"><div class="panel"><div class="t-meta">Mes abonnements</div><p class="mut sm">Pour savoir d'un coup d'œil ce qui est inclus.</p><div class="chips" id="subs">${PLATFORMS.map(x => `<button class="chip" data-p="${esc(x)}" aria-pressed="${S.state.subs.includes(x)}">${esc(x)}</button>`).join('')}</div></div></section>
   </div>`, heroF);
  if (fav.length) coverflow($('#favf'), fav);
  drawLove(); wireImport();
  $('#mF').onsubmit = e => { e.preventDefault(); const v = $('#mI').value; const m = v.match(/^(.*)\s\((\d{4})\)$/); const f = m ? (S.films.find(x => title(x) === m[1] && x.y === +m[2]) || findFilm(m[1], +m[2])) : findFilm(v); if (!f) return toast('Choisissez un titre dans la liste'); if (!man.love.includes(f.id)) man.love.push(f.id); saveState(); $('#mI').value = ''; drawLove(); refreshDna(); };
  viewProfileRewire(); wireConstellation(); $('#cuGo') && ($('#cuGo').onclick = () => cultureAdvice($('#cuOut')));
  $('#prShare').onchange = async e => { await setShare(e.target.checked); toast(e.target.checked ? 'Profil partagé avec vos amis' : 'Profil retiré du partage'); };
  $('#prUp') && ($('#prUp').onclick = () => dialog(`<div class="t-meta">Actualiser</div><h2 class="t-col" style="font-size:34px;margin:6px 0 14px">Votre Letterboxd</h2>${importBox()}<button class="btn ghost" data-close style="margin-top:14px">Fermer</button>`, wireImport));
  $$('#subs .chip').forEach(b => b.onclick = () => { const v = b.dataset.p; const i = S.state.subs.indexOf(v); i >= 0 ? S.state.subs.splice(i, 1) : S.state.subs.push(v); b.setAttribute('aria-pressed', i < 0); saveState(); });
  $('#prDel') && ($('#prDel').onclick = async () => { await setShare(false); try { localStorage.removeItem('cc:me'); } catch { } S.me = null; toast('Profil Letterboxd retiré'); current = ''; route(); });
  if (p) { aiBlock('portrait', 'portrait', `${CRITIC}\n\n${profileDigest(p, 60)}\n\nFais le portrait de ce cinéphile en 3 paragraphes : ce que ses notes révèlent de sa sensibilité, ses obsessions, ses contradictions. Sois fin, jamais flatteur gratuitement. Écris chaque titre [[Titre|année]].`);
    aiBlock('plan', 'plan', `${CRITIC}\n\n${profileDigest(p, 60)}\n\nPropose un plan de route de 12 œuvres qu'elle n'a PAS vues, dans un ordre progressif. Format : une liste à puces, chaque ligne « [[Titre|année]] — pourquoi maintenant, en une phrase ».`); }
}
function viewProfileRewire() { $$('[data-tri]').forEach(b => { if (b._w) return; b._w = 1; b.onclick = () => { const man = S.state.manual; const [kind, k] = b.dataset.tri.split(':'); const box = kind === 'mo' ? man.moods : man.genres; const v = box[k] || 0; const nv = v === 0 ? 1 : v === 1 ? -1 : 0; if (nv) box[k] = nv; else delete box[k]; const tmp = document.createElement('div'); tmp.innerHTML = triChip(kind, k, kind === 'mo' ? MOODS[k] : GENRES[k].n, nv); b.replaceWith(tmp.firstChild); saveState(); refreshDna(); viewProfileRewire(); }; }); }
function triChip(kind, k, n, v) { return `<button class="chip ${v === -1 ? 'neg' : ''}" data-tri="${kind}:${k}" aria-pressed="${!!v}" aria-label="${esc(n)} : ${v === 1 ? 'aimé' : v === -1 ? 'évité' : 'neutre'}">${v === 1 ? '♥ ' : v === -1 ? '✕ ' : ''}${esc(n)}</button>`; }
function drawLove() { const man = S.state.manual; const el = $('#mLove'); if (!el) return; el.innerHTML = man.love.map(id => S.byId.get(id)).filter(Boolean).map(f => `<button class="chip" data-un="${esc(f.id)}" style="background:#fff;color:#1b1714">${esc(title(f))} <span class="x">✕</span></button>`).join('') || '<span class="mut sm">Aucun film pour l\'instant.</span>'; $$('[data-un]', el).forEach(b => b.onclick = () => { man.love = man.love.filter(x => x !== b.dataset.un); saveState(); drawLove(); refreshDna(); }); }
function refreshDna() { TASTE = null; const el = $('#prDna'); if (el) el.innerHTML = dnaBlock(); }
/* ADN cinéma : synthèse de vos goûts (notes Letterboxd, profil manuel, réactions) */
function dnaBlock() {
  const W = taste(); if (!W.n) return `${secH('Votre ADN cinéma', 'À compléter', 'Indiquez quelques films aimés ou importez Letterboxd : votre signature de spectateur apparaîtra ici.')}`;
  const mo = Object.entries(W.mo).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6); const anti = Object.entries(W.mo).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const loved = [...(S.me?.map ? [...S.me.map.entries()].filter(([, x]) => x.r >= 4 || x.l).map(([id]) => S.byId.get(id)) : []), ...(S.state.manual?.love || []).map(id => S.byId.get(id))].filter(f => f?.m);
  const avg = DIMS.map((n, i) => loved.length ? loved.reduce((a, f) => a + f.m.d[i], 0) / loved.length : 0);
  const sig = avg.map((v, i) => [DIMS[i], v]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0].toLowerCase());
  return `${secH('Calculé à partir de vos notes et de vos choix', 'Votre ADN cinéma', loved.length ? `Les films que vous aimez ont en commun : ${esc(sig.join(', '))}.` : '')}
   <div class="split"><div>${loved.length ? `<div class="dims">${DIMS.map((n, i) => `<div class="dim"><span>${n}</span><span class="bar">${[1, 2, 3].map(k => `<i class="${avg[i] >= k - .5 ? 'on' : ''}"></i>`).join('')}</span></div>`).join('')}</div><p class="t-ann" style="margin-top:10px">Moyenne des profils émotionnels (estimations éditoriales) de ${plural(loved.length, 'film aimé')}.</p>` : ''}</div>
   <div>${mo.length ? `<div class="t-meta" style="margin-bottom:10px">Ce qui vous attire</div><div class="chips">${mo.map(([k]) => `<span class="tag" style="padding:8px 14px;font-size:15px">${esc(MOODS[k])}</span>`).join('')}</div>` : ''}${anti.length ? `<div class="t-meta" style="margin:18px 0 10px">Ce que vous évitez</div><div class="chips">${anti.map(([k]) => `<span class="tag">${esc(MOODS[k])}</span>`).join('')}</div>` : ''}</div></div>`;
}
async function aiBlock(elId, key, prompt) {
  const el = $('#' + elId); if (!el) return; const k = 'ai:' + key + ':' + (S.me?.n || 0);
  const c = ls.get(k, null);
  const draw = (txt) => { el.innerHTML = md(txt) + citedRow(txt) + `<button class="btn gl sm" data-re style="margin-top:10px">Régénérer</button>`; el.querySelector('[data-re]').onclick = () => run(true); };
  const run = async (force) => {
    if (!S.sample) { el.innerHTML = '<p class="mut">Le Critique n\'est pas disponible dans cette vue.</p>'; return; }
    el.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique écrit…</p>';
    try { const { text } = await ask(prompt, { cache: force ? false : { gcTime: 864e5 }, onText: ({ text }) => { el.innerHTML = md(text); } }); ls.set(k, text); draw(text); }
    catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" data-re>Réessayer</button>`; el.querySelector('[data-re]').onclick = () => run(true); }
  };
  if (c) draw(c); else el.innerHTML = `<button class="btn sm" data-go>Demander au Critique</button>`, el.querySelector('[data-go]').onclick = () => run(false);
}
function importBox() { return `${window.CC_SITE ? `<div class="lab" style="margin-bottom:10px">Avec votre pseudo</div><form id="lbp" style="display:flex;gap:10px;margin-bottom:14px"><input type="text" id="lbu" placeholder="Votre pseudo Letterboxd" value="${esc(ls.get('lbpseudo', ''))}" aria-label="Pseudo Letterboxd"><button class="btn">Connecter</button></form><p class="mut sm" style="margin:-6px 0 12px">Ou, pour un historique garanti complet, déposez l'export :</p>` : ''}<label class="dz" id="dz"><input type="file" id="lbf" accept=".zip,.csv" multiple hidden><div class="big" style="font-size:44px">⇪</div><b>Déposez votre export Letterboxd</b><div class="mut sm">Fichier .zip, ou les fichiers .csv (watched, ratings, watchlist…)</div></label><label class="f" for="lbn">Votre prénom ou surnom (vu par vos amis)</label><input type="text" id="lbn" value="${esc(S.me?.name || ls.get('name', ''))}" placeholder="Ex. Camille"><div id="lbo" style="margin-top:12px"></div>`; }
function wireImport(root = document) {
  const dz = $('#dz', root), inp = $('#lbf', root); if (!dz) return;
  const fp = $('#lbp', root); if (fp) fp.onsubmit = async e => { e.preventDefault(); const u = $('#lbu', root).value.trim().replace(/^@/, '').replace(/^https?:\/\/letterboxd\.com\//, '').replace(/\/.*$/, ''); if (!u) return; const o = $('#lbo', root); o.innerHTML = '<p><span class="spin"></span> Lecture du profil Letterboxd de @' + esc(u) + '…</p>'; try { const p = await window.siteLetterboxd(u); ls.set('lbpseudo', u); const name = $('#lbn', root).value.trim() || u; ls.set('name', name); await saveProfile(p, name); o.innerHTML = `<p style="font-weight:700">${plural(p.films.length, 'film')} lus, ${S.me.map.size} reconnus dans le catalogue.</p>`; toast('Letterboxd connecté'); setTimeout(() => { $$('.dlg').forEach(d => d.remove()); current = ''; route(); }, 900); } catch (er) { o.innerHTML = '<p class="mut">' + esc(er.message || 'Lecture impossible') + '</p>'; } };
  const go = async files => {
    const o = $('#lbo', root); o.innerHTML = '<p><span class="spin"></span> Lecture de votre historique…</p>';
    try {
      const p = await readLetterboxd([...files]); const name = $('#lbn', root).value.trim() || p.pseudo || 'Moi'; ls.set('name', name);
      await saveProfile(p, name);
      o.innerHTML = `<p style="font-weight:700">${plural(p.films.length, 'film')} importés, ${S.me.map.size} reconnus dans le catalogue.</p>`;
      toast('Letterboxd importé'); setTimeout(() => { $$('.dlg').forEach(d => d.remove()); current = ''; route(); }, 900);
    } catch (e) { o.innerHTML = `<p class="mut">${e?.message === 'vide' ? 'Aucun film trouvé dans ce fichier. Est-ce bien l\'export Letterboxd ?' : e?.message === 'zip' ? 'Impossible de lire le .zip ici : décompressez-le et déposez les fichiers .csv.' : 'Lecture impossible : ' + esc(e?.message || e?.code || 'erreur') + '.'}</p>`; }
  };
  inp.onchange = () => inp.files.length && go(inp.files);
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); if (e.dataTransfer.files.length) go(e.dataTransfer.files); });
}

/* Constellation de vos films : chaque groupe réunit des films de même ambiance dominante ; faites glisser pour tourner */
function constFilms() { const L = [...likedFilms(), ...S.films.filter(f => isSeen(f.id) && (seenInfo(f).r >= 4))]; return L.filter((f, i) => L.indexOf(f) === i && f.m?.mo?.length).slice(0, 42); }
function constellationBlock() {
  const F = constFilms(); if (F.length < 6) return '';
  const groups = {}; F.forEach(f => (groups[f.m.mo[0]] = groups[f.m.mo[0]] || []).push(f));
  const G = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).slice(0, 6); const R = 230;
  let nodes = '', labs = '';
  G.forEach(([k, L], gi) => { const a = gi / G.length * Math.PI * 2, cx = Math.sin(a) * R, cz = Math.cos(a) * R, cy = (gi % 2 ? -1 : 1) * 40;
    labs += `<span class="lab" style="transform:translate3d(${cx}px,${cy - 120}px,${cz}px) translate(-50%,-50%)">${esc(MOODS[k])} · ${L.length}</span>`;
    L.slice(0, 8).forEach((f, i) => { const r2 = 46 + (i % 3) * 28, b = i * 2.4; const x = cx + Math.cos(b) * r2, y = cy + Math.sin(b) * r2 * .8, z = cz + Math.sin(b * 1.3) * 30;
      nodes += `<button class="node" data-film="${esc(f.id)}" style="transform:translate3d(${x.toFixed(0)}px,${y.toFixed(0)}px,${z.toFixed(0)}px)" aria-label="${esc(title(f))}, ${esc(MOODS[k])}"><div class="po">${posterHTML(f)}</div></button>`; }); });
  return `<section class="sec rv">${secH('Vos films, regroupés par ambiance dominante', 'Votre constellation', 'Faites glisser pour tourner. Chaque groupe rassemble des films que vous aimez et qui partagent la même atmosphère.')}<div class="const mat-deep" id="const"><div class="sky" id="constSky">${labs}${nodes}</div></div><div class="const-legend">${G.map(([k, L]) => `<button class="chip" data-facet="mood:${k}">${esc(MOODS[k])} · ${L.length}</button>`).join('')}</div></section>`;
}
function wireConstellation() {
  const el = $('#const'), sky = $('#constSky'); if (!el) return; let ry = 20, rx = -8, drag = null, spin = !RM.matches;
  const set = () => sky.style.transform = `translateZ(-260px) rotateX(${rx}deg) rotateY(${ry}deg)`; set();
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry, rx }; spin = false; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!drag) return; ry = drag.ry + (e.clientX - drag.x) * .35; rx = Math.max(-30, Math.min(30, drag.rx - (e.clientY - drag.y) * .2)); set(); });
  el.addEventListener('pointerup', () => drag = null);
  const loop = () => { if (!document.body.contains(el)) return; if (spin) { ry += .06; set(); } requestAnimationFrame(loop); }; loop();
}
