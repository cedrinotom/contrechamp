/* Contrechamp — le Critique (conversation) et le profil */
let chat = ls.get('chat', []);
let chatCtl = null;
function viewCritic() {
  const ideas = S.me ? ['Fais mon portrait de cinéphile', 'Quels sont mes angles morts ?', 'Que regarder ce soir sur mes plateformes ?', 'Un film rare que je vais adorer', 'Quel film ai-je surnoté selon toi ?'] : ['Par où commencer le cinéma japonais ?', 'Un film de niche absolument génial', 'Explique-moi le néoréalisme en 3 films', 'Le meilleur film que personne n\'a vu', 'Que regarder ce soir, plutôt léger ?'];
  setView(`<div class="chat"><div>
   <div class="crit-h"><div class="av"><svg viewBox="0 0 32 32" width="34" height="34"><path d="M3 6 L15 16 L3 26 Z" fill="var(--aink)"/><path d="M29 6 L17 16 L29 26 Z" fill="var(--aink)" opacity=".6"/></svg></div><div><h1>Le Critique</h1><div class="mut">${S.me ? `Il connaît vos ${plural(S.me.n, 'film')} Letterboxd.` : 'Cinéphile omniscient, du muet aux séries de l\'année.'}</div></div></div>
   <div class="msgs" id="msgs"></div>
   <div class="chips" id="ideas">${ideas.map(x => `<button class="chip" data-i="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  </div>
  <div class="comp"><form id="cf"><textarea id="ci" rows="1" placeholder="Demandez n'importe quoi sur le cinéma…" aria-label="Message au Critique"></textarea><button class="btn" id="cs">Envoyer</button></form>
   <div style="display:flex;gap:16px;align-items:center;margin-top:8px;flex-wrap:wrap"><label class="toggle"><input type="checkbox" id="cw"> Vérifier sur le web (plateformes, actualité)</label><button class="btn gh sm" id="cc">Nouvelle conversation</button></div></div></div>`, { col: '#1d1d2a', g: 'no', tex: 'grain' });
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
  m.innerHTML = chat.length ? chat.map(x => x.role === 'user' ? `<div class="msg u">${esc(x.content)}</div>` : `<div class="msg a">${md(x.content)}${x.src?.length ? `<div class="srcs">Sources : ${x.src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join(' · ')}</div>` : ''}</div>`).join('') : `<div class="msg a"><p>Bonjour. Je suis là pour vous guider dans toute l'histoire du cinéma, des grands classiques aux films que presque personne n'a vus. ${S.me ? 'J\'ai votre Letterboxd sous les yeux : demandez-moi ce que vous voulez, je vous répondrai en connaissant vos goûts.' : 'Importez votre Letterboxd dans <a class="fl" href="#profil">Profil</a> et je vous connaîtrai vraiment.'}</p></div>`;
  $('#ideas') && ($('#ideas').hidden = chat.length > 0);
}
async function sendChat(text) {
  if (!S.sample) { toast("Le Critique n'est pas disponible dans cette vue."); return; }
  chatCtl?.abort(); chatCtl = new AbortController();
  chat.push({ role: 'user', content: text }); drawChat();
  const m = $('#msgs'); const bub = document.createElement('div'); bub.className = 'msg a'; bub.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique réfléchit…</p>'; m.append(bub); bub.scrollIntoView({ behavior: 'smooth', block: 'end' });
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
  const p = S.me;
  if (!p) {
    setView(`<section class="hero"><div class="glow"></div><div style="position:relative;max-width:820px"><div class="kick">Votre profil</div><h1 style="font-size:clamp(44px,7vw,84px)">Branchez votre Letterboxd</h1><p class="lead" style="margin-top:14px">Contrechamp lit votre historique : films vus, notes, coups de cœur, watchlist. Tout s'adapte ensuite : badges sur les affiches, recommandations, indice de culture, débats de soirée, et un Critique qui vous connaît.</p></div></section>
    <section class="sec two">
     <div><h2 style="font-size:32px;margin-bottom:10px">En 2 minutes</h2><ol class="steps"><li>Sur <a class="ln" href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener">letterboxd.com → Settings → Import &amp; Export</a>, cliquez sur <b>Export your data</b>.</li><li>Letterboxd télécharge un fichier <b>.zip</b>. Ne le décompressez pas.</li><li>Déposez-le ici. Pour actualiser plus tard, refaites l'export : seul le fichier le plus récent compte.</li></ol><p class="note">${window.CC_SITE ? 'Le pseudo suffit si votre profil est public. L\'export reste la méthode la plus complète.' : 'Letterboxd ne propose pas d\'accès direct par pseudo sans validation de leur part : l\'export est la méthode officielle et complète.'} Vos données restent dans Contrechamp, visibles par vos amis invités pour le mode soirée.</p></div>
     <div>${importBox()}</div></section>`, { col: '#ff8000', g: 'dr' });
    wireImport(); return;
  }
  const t = tasteStats(p); const cu = culture();
  const dist = [.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(r => [r, p.films.filter(x => x.r === r).length]); const dmax = Math.max(1, ...dist.map(x => x[1]));
  const bars = (L, max) => `<div class="bars">${L.map(([n, v, sub]) => `<div class="b"><span>${n}</span><span class="t"><i style="width:${Math.round(v / max * 100)}%"></i></span><span class="mut">${sub ?? v}</span></div>`).join('')}</div>`;
  const weak = [...cu.eras.map(x => ({ ...x, kind: 'époque' })), ...cu.regs.map(x => ({ ...x, kind: 'région' })), ...cu.gens.map(x => ({ ...x, kind: 'genre' }))].filter(x => x.tot >= 4).sort((a, b) => a.p - b.p).slice(0, 4);
  const fav = p.films.filter(x => x.r >= 4.5 || x.l).map(x => findFilm(x.n, x.y)).filter(Boolean).slice(0, 18);
  setView(`<section class="hero"><div class="glow"></div><div style="position:relative">
    <div class="kick">Profil${p.pseudo ? ' Letterboxd · @' + esc(p.pseudo) : ''} · mis à jour le ${esc(frDate(p.at))}</div>
    <h1 style="font-size:clamp(44px,7vw,92px)">${esc(p.name || p.pseudo || 'Moi')}</h1>
    <div style="display:flex;gap:clamp(20px,4vw,48px);flex-wrap:wrap;margin:22px 0">
     ${[[p.n, 'films vus'], [p.nr, 'notés'], [p.avg ? p.avg.toFixed(2).replace('.', ',') : '—', 'moyenne'], [p.wl.length, 'à voir'], [cu.score + ' %', 'des incontournables']].map(([v, l]) => `<div><div class="score" style="font-size:clamp(40px,6vw,72px)">${esc(v)}</div><div class="mut" style="font-weight:600">${l}</div></div>`).join('')}
    </div>
    <div class="acts" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="prUp">Actualiser mon Letterboxd</button><a class="btn gh ai-only" href="#critique" id="prAsk">Discuter avec le Critique</a></div>
   </div></section>

   <section class="sec two ai-only"><div class="panel"><h2 style="font-size:30px;margin-bottom:6px">Portrait par le Critique</h2><div id="portrait" class="prose"></div></div>
    <div class="panel"><h2 style="font-size:30px;margin-bottom:6px">Votre plan de route</h2><p class="mut sm" style="margin-top:0">Douze œuvres, dans l'ordre, pour aller plus loin à partir de vos goûts.</p><div id="plan"></div></div></section>

   <section class="sec"><div class="sech"><div><h2>Indice de culture ciné</h2><p>Part des œuvres essentielles du catalogue que vous avez vues, par époque, région et genre. ${cu.seenCanon}/${cu.canonN} incontournables vus.</p></div></div>
    <div class="two"><div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Époques</h3>${bars(cu.eras.map(x => [x.n, x.p, x.p + ' %']), 100)}</div><div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Régions</h3>${bars(cu.regs.map(x => [x.n, x.p, x.p + ' %']), 100)}</div><div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Genres</h3>${bars(cu.gens.map(x => [x.n, x.p, x.p + ' %']), 100)}</div></div></section>

   <section class="sec"><div class="sech"><div><h2>Vos angles morts</h2><p>Là où votre culture a le plus à gagner, avec de quoi commencer.</p></div></div>
    ${weak.map(w => `<h3 style="font-size:24px;margin:18px 0 10px">${esc(w.n)} <span class="mut" style="font-size:16px">${w.kind} · ${w.p} %</span></h3>${rowOf(w.miss.slice(0, 12))}`).join('')}</section>

   <section class="sec two"><div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Vos notes</h3><div style="display:flex;align-items:flex-end;gap:6px;height:140px">${dist.map(([r, n]) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><span class="sm mut">${n}</span><i style="display:block;width:100%;height:${Math.round(n / dmax * 100)}%;min-height:2px;background:var(--acc);border-radius:6px 6px 0 0"></i><span class="sm">${String(r).replace('.', ',')}</span></div>`).join('')}</div></div>
    <div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Cinéastes les plus vus</h3><div class="chips">${t.dirs.slice(0, 18).map(([d, n]) => `<a class="chip" href="#personne-${slug(d)}">${esc(d)} <span class="mut">${n}</span></a>`).join('')}</div></div>
    <div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Décennies</h3>${bars(t.decades.map(([d, n]) => [d.replace('s', '') + 's', n]), Math.max(1, ...t.decades.map(x => x[1])))}</div>
    <div class="panel"><h3 style="font-size:22px;margin-bottom:8px">Mes abonnements</h3><p class="mut sm" style="margin-top:0">Pour que le Critique sache où vous pouvez regarder.</p><div class="chips" id="subs">${PLATFORMS.map(x => `<button class="chip" data-p="${esc(x)}" aria-pressed="${S.state.subs.includes(x)}">${esc(x)}</button>`).join('')}</div></div></section>

   ${fav.length ? `<section class="sec"><div class="sech"><div><h2>Vos coups de cœur</h2></div></div>${rowOf(fav)}</section>` : ''}
   <section class="sec"><p class="note">${p.unmatched.length} films de votre historique ne sont pas encore dans le catalogue de base : le Critique les connaît quand même. <button class="btn gh sm" id="prDel" style="margin-left:8px">Retirer mon profil</button></p></section>`, fav[0] ? daFilm(fav[0]) : { col: '#ff8000', g: 'dr' });

  $('#prUp').onclick = () => dialog(`<h2 style="font-size:30px;margin-bottom:8px">Actualiser</h2><p class="mut">Déposez un nouvel export Letterboxd (.zip).</p>${importBox()}<button class="btn gh" data-close style="margin-top:12px">Fermer</button>`, wireImport);
  $('#prAsk').onclick = () => { pendingAsk = 'Fais mon portrait de cinéphile, puis dis-moi mes trois plus gros angles morts et un film pour combler chacun.'; };
  $$('#subs .chip').forEach(b => b.onclick = () => { const v = b.dataset.p; const i = S.state.subs.indexOf(v); i >= 0 ? S.state.subs.splice(i, 1) : S.state.subs.push(v); b.setAttribute('aria-pressed', i < 0); saveState(); });
  $('#prDel').onclick = async () => { if (S.db && S.uid) { try { await S.db.doc('profiles/' + S.uid).delete(); } catch { } } try { localStorage.removeItem('cc:me'); } catch { } S.me = null; toast('Profil retiré'); current = ''; route(); };
  aiBlock('portrait', 'portrait', `${CRITIC}\n\n${profileDigest(p, 60)}\n\nFais le portrait de ce cinéphile en 3 paragraphes, en le tutoyant : ce que ses notes révèlent de sa sensibilité, ses obsessions, ses contradictions (des films très aimés qui ne vont pas ensemble, des sévérités surprenantes). Sois fin, drôle par moments, jamais flatteur gratuitement. Écris chaque titre [[Titre|année]].`);
  aiBlock('plan', 'plan', `${CRITIC}\n\n${profileDigest(p, 60)}\n\nPropose à cette personne un plan de route de 12 œuvres qu'elle n'a PAS vues, dans un ordre progressif, pour élargir sa culture à partir de ses goûts : mêle classiques indispensables, cinéma du monde et pépites méconnues. Format : une liste à puces, chaque ligne « [[Titre|année]] — pourquoi maintenant, en une phrase ».`);
}
async function aiBlock(elId, key, prompt) {
  const el = $('#' + elId); if (!el) return; const k = 'ai:' + key + ':' + (S.me?.n || 0);
  const c = ls.get(k, null);
  const draw = (txt) => { el.innerHTML = md(txt) + `<button class="btn gh sm" data-re style="margin-top:10px">Régénérer</button>`; el.querySelector('[data-re]').onclick = () => run(true); };
  const run = async (force) => {
    if (!S.sample) { el.innerHTML = '<p class="mut">Le Critique n\'est pas disponible dans cette vue.</p>'; return; }
    el.innerHTML = '<p class="mut"><span class="spin"></span> Le Critique écrit…</p>';
    try { const { text } = await ask(prompt, { cache: force ? false : { gcTime: 864e5 }, onText: ({ text }) => { el.innerHTML = md(text); } }); ls.set(k, text); draw(text); }
    catch (e) { el.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p><button class="btn sm" data-re>Réessayer</button>`; el.querySelector('[data-re]').onclick = () => run(true); }
  };
  if (c) draw(c); else el.innerHTML = `<button class="btn sm" data-go>Demander au Critique</button>`, el.querySelector('[data-go]').onclick = () => run(false);
}
function importBox() { return `${window.CC_SITE ? `<form id="lbp" style="display:flex;gap:10px;margin-bottom:14px"><input type="text" id="lbu" placeholder="Votre pseudo Letterboxd" value="${esc(ls.get('lbpseudo', ''))}" aria-label="Pseudo Letterboxd"><button class="btn">Connecter</button></form><p class="mut sm" style="margin:-6px 0 12px">Ou, pour un historique garanti complet, déposez l'export :</p>` : ''}<label class="dz" id="dz"><input type="file" id="lbf" accept=".zip,.csv" multiple hidden><div style="font-size:40px">⇪</div><b>Déposez votre export Letterboxd</b><div class="mut sm">Fichier .zip, ou les fichiers .csv (watched, ratings, watchlist…)</div></label><label class="f" for="lbn">Votre prénom ou surnom (vu par vos amis)</label><input type="text" id="lbn" value="${esc(S.me?.name || ls.get('name', ''))}" placeholder="Ex. Camille"><div id="lbo" style="margin-top:12px"></div>`; }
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
