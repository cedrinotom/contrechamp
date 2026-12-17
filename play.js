/* Contrechamp — quiz et mode soirée */
const LEVELS = [[1, 'Débutant', 'Les classiques, les stars, les grands succès'], [2, 'Amateur', 'Les auteurs, les musiques, les coulisses connues'], [3, 'Connaisseur', 'Chefs opérateurs, festivals, histoire du cinéma'], [4, 'Averti', 'Pour les mordus : critique, cinéma du monde, raretés'], [0, 'Mélange', 'Un peu de tout, de plus en plus dur']];
const QZ = { mode: 'solo', lvl: 1, th: 'Tous', src: 'mix', n: 10, t: 20, topic: '', players: ls.get('players', ['', '']) };
let QG = null;
function viewQuiz() {
  const themes = ['Tous', ...new Set(S.content.quiz.map(q => q.th))];
  const best = S.state.quiz || {};
  setView(`${bgWall()}<div class="wrap pt"><div class="qz"><section><div class="lab">125 questions vérifiées · 4 niveaux</div><h1 style="font-size:clamp(60px,10vw,128px)">Quiz entre mordus</h1><p class="mut" style="font-size:18px">Une banque de questions vérifiées, et un Critique qui en invente à l'infini sur le sujet de votre choix.</p>
   <div class="chips" id="qm" style="margin:22px 0">${[['solo', 'Solo'], ['screen', 'Un seul écran'], ...(S.room ? [['live', 'Chacun sur son téléphone']] : [])].map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${QZ.mode === v}">${n}</button>`).join('')}</div>
   <div id="qset"></div></section></div></div>`, { col: '#2b2bd0', g: 'co', tex: 'dots' });
  $$('#qm .chip').forEach(b => b.onclick = () => { QZ.mode = b.dataset.v; $$('#qm .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); drawSet(); });
  function drawSet() {
    const live = QZ.mode === 'live';
    $('#qset').innerHTML = `${live ? `<div class="two" style="margin-bottom:24px"><div class="glass panel"><h3 style="font-size:24px">Rejoindre une partie</h3><label class="f" for="jc">Code</label><input type="text" id="jc" maxlength="4" placeholder="ABCD" style="text-transform:uppercase;font-size:24px;letter-spacing:.2em"><label class="f" for="jn">Votre nom</label><input type="text" id="jn" value="${esc(ls.get('name', ''))}"><button class="btn" id="jgo" style="margin-top:12px">Rejoindre</button></div><div class="glass panel"><h3 style="font-size:24px">Ou créer la partie</h3><p class="mut">Réglez le quiz ci-dessous, puis lancez : un code s'affiche, chacun le tape sur son téléphone. Idéal sur la télé ou un ordinateur.</p></div></div>` : ''}
    <h3 style="font-size:24px;margin:8px 0 12px">Niveau</h3><div class="lvls">${LEVELS.map(([v, n, d]) => `<button class="lvl" data-l="${v}" aria-pressed="${QZ.lvl === v}"><b>${n}</b><span class="mut sm">${d}</span>${best[v] ? `<span class="sm" style="display:block;margin-top:6px;font-weight:700">Record : ${best[v]} %</span>` : ''}</button>`).join('')}</div>
    <h3 style="font-size:24px;margin:24px 0 12px">Sujet</h3><div class="chips" id="qth">${themes.map(t => `<button class="chip" data-t="${esc(t)}" aria-pressed="${QZ.th === t}">${esc(t)}</button>`).join('')}<button class="chip" data-t="__free" aria-pressed="${QZ.th === '__free'}">Sujet libre…</button></div>
    <input type="text" id="qtopic" placeholder="Ex. Wong Kar-wai, les films d'horreur des années 80, Studio Ghibli…" value="${esc(QZ.topic)}" style="margin-top:10px" ${QZ.th === '__free' ? '' : 'hidden'}>
    <h3 style="font-size:24px;margin:24px 0 12px">Questions</h3><div class="chips" id="qsrc">${[['bank', 'Banque vérifiée'], ...(live ? [['jeux', 'Jeux variés (affiches, castings, résumés…)']] : []), ['mix', 'Banque + Critique'], ['ai', 'Inventées par le Critique']].map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${QZ.src === v}" ${!['bank', 'jeux'].includes(v) && !S.sample ? 'disabled title="Nécessite une IA gratuite configurée"' : ''}>${n}</button>`).join('')}</div>
    <div class="two" style="margin-top:16px"><div><label class="f" for="qn">Nombre</label><select id="qn">${[5, 10, 15, 20].map(n => `<option ${QZ.n === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div><label class="f" for="qt">Chrono par question</label><select id="qt">${[[0, 'Sans chrono'], [15, '15 secondes'], [20, '20 secondes'], [30, '30 secondes']].map(([v, n]) => `<option value="${v}" ${QZ.t === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
    ${QZ.mode === 'screen' ? `<h3 style="font-size:24px;margin:24px 0 12px">Joueurs</h3><div id="pl" style="display:grid;gap:8px">${QZ.players.map((n, i) => `<input type="text" data-p="${i}" value="${esc(n)}" placeholder="Joueur ${i + 1}">`).join('')}</div><button class="btn gl sm" id="padd" style="margin-top:8px">+ Joueur</button>` : ''}
    <div style="margin-top:28px"><button class="btn" id="qgo" style="min-height:56px;font-size:18px;padding:0 28px">${live ? 'Créer la partie' : 'Lancer le quiz'}</button></div>`;
    $$('.lvl').forEach(b => b.onclick = () => { QZ.lvl = +b.dataset.l; $$('.lvl').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $$('#qth .chip').forEach(b => b.onclick = () => { QZ.th = b.dataset.t; $$('#qth .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#qtopic').hidden = QZ.th !== '__free'; if (QZ.th === '__free') { $('#qtopic').focus(); if (QZ.src === 'bank') { QZ.src = 'ai'; drawSet(); } } });
    $$('#qsrc .chip').forEach(b => b.onclick = () => { QZ.src = b.dataset.v; $$('#qsrc .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#qn').onchange = e => QZ.n = +e.target.value; $('#qt').onchange = e => QZ.t = +e.target.value; $('#qtopic').oninput = e => QZ.topic = e.target.value;
    const pa = $('#padd'); if (pa) pa.onclick = () => { QZ.players.push(''); drawSet(); };
    $$('#pl input').forEach(i => i.oninput = () => { QZ.players[+i.dataset.p] = i.value; ls.set('players', QZ.players); });
    $('#qgo').onclick = startQuiz;
    const jg = $('#jgo'); if (jg) jg.onclick = () => joinLive($('#jc').value.trim().toUpperCase(), $('#jn').value.trim() || 'Invité');
    const H = ls.get('liveHost', null); if (H && Date.now() - H.at < 6 * 3600e3 && H.i < H.qs.length) { const d = document.createElement('div'); d.className = 'glass panel'; d.style.marginBottom = '20px'; d.innerHTML = `<p style="margin:0 0 10px"><b>Partie ${esc(H.code)} interrompue</b> à la question ${Math.max(1, H.i + 1)}/${H.qs.length}.</p><button class="btn accent" id="lres">Reprendre la partie</button> <button class="btn ghost" id="ldrop">Abandonner</button>`; $('#qset').prepend(d); $('#lres').onclick = () => hostLive(null, H); $('#ldrop').onclick = () => { ls.set('liveHost', null); d.remove(); }; }
  }
  drawSet();
}
async function buildQuestions() {
  const lv = QZ.lvl; const free = QZ.th === '__free' && QZ.topic.trim();
  let bank = S.content.quiz.filter(q => (!lv || q.l === lv) && (QZ.th === 'Tous' || QZ.th === '__free' || q.th === QZ.th));
  if (!bank.length) bank = S.content.quiz.filter(q => !lv || q.l === lv);
  bank = shuffle(bank).map(q => ({ ...q, src: 'bank' }));
  if (!lv) bank.sort((a, b) => a.l - b.l);
  const conv = q => { const o = shuffle(q.a.map((t, i) => ({ t, ok: i === 0 }))); return { ...q, o: o.map(x => x.t), k: o.findIndex(x => x.ok) }; };
  if (QZ.src === 'jeux') { const g = await liveGameQs(QZ.n, QZ.lvl); return shuffle([...g, ...bank.slice(0, Math.max(0, QZ.n - g.length)).map(conv)]); }
  const nAI = ['bank', 'jeux'].includes(QZ.src) || !S.sample ? 0 : QZ.src === 'ai' || free ? QZ.n : Math.ceil(QZ.n / 2);
  let ai = [];
  if (nAI) {
    const used = S.content.quiz.map(q => q.q).slice(0, 60).join(' | ');
    try {
      const r = await askJSON(`${CRITIC}\n\nCrée ${nAI} questions de quiz cinéma à choix multiples, en français, niveau « ${lv ? LEVELS.find(l => l[0] === lv)[1] : 'progressif, du débutant à l\'averti'} »${free ? `, sur le sujet : « ${QZ.topic} »` : QZ.th !== 'Tous' ? `, thème : ${QZ.th}` : ', thèmes variés (réalisateurs, acteurs, musique, festivals, coulisses, cinéma du monde, séries)'}.${S.me && !free ? ' Glisse 2 questions sur des films que ce joueur a vus : ' + S.me.films.filter(x => x.r >= 4).slice(0, 25).map(x => x.n).join(', ') + '.' : ''}\nExigences : uniquement des faits sûrs et vérifiables, une seule bonne réponse, 3 leurres plausibles, pas de question piège sur des chiffres approximatifs. N'utilise pas ces questions déjà posées : ${used}.\nRéponds en JSON : [{"q": question, "a": [bonne réponse, leurre, leurre, leurre], "x": explication courte et intéressante}]`, { cache: false });
      ai = (Array.isArray(r) ? r : []).filter(x => x?.q && Array.isArray(x.a) && x.a.length >= 3).map(x => ({ q: String(x.q), a: x.a.slice(0, 4).map(String), x: String(x.x || ''), src: 'ai', l: lv }));
    } catch (e) { toast(aiMsg(e) + ' Questions de la banque à la place.'); }
  }
  const out = shuffle([...ai, ...bank.slice(0, QZ.n - ai.length)]).slice(0, QZ.n);
  if (!lv) out.sort((a, b) => (a.l || 2) - (b.l || 2));
  return out.map(conv);
}
async function startQuiz() {
  const b = $('#qgo'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Préparation…';
  const qs = await buildQuestions();
  if (!qs.length) { toast('Pas de questions disponibles'); b.disabled = false; return; }
  if (QZ.mode === 'live') return hostLive(qs);
  const players = QZ.mode === 'screen' ? QZ.players.map(x => x.trim()).filter(Boolean) : ['Vous'];
  if (QZ.mode === 'screen' && players.length < 2) { toast('Ajoutez au moins deux joueurs'); b.disabled = false; b.textContent = 'Lancer le quiz'; return; }
  QG = { qs, i: 0, players, scores: players.map(() => 0), streak: 0, good: 0 };
  playQ();
}
let qTimer;
function playQ() {
  const g = QG; const q = g.qs[g.i]; const pi = g.i % g.players.length; clearInterval(qTimer);
  $('#qset').innerHTML = `<div class="qcard glass">
   <div style="display:flex;justify-content:space-between;gap:10px;font-weight:700"><span>Question ${g.i + 1}/${g.qs.length}${q.src === 'ai' ? ' · <span class="mut">par le Critique</span>' : ''}</span><span>${g.players.length > 1 ? 'À vous, ' + esc(g.players[pi]) : 'Score : ' + g.scores[0]}${g.streak > 1 ? ' · série ×' + g.streak : ''}</span></div>
   ${QZ.t ? '<div class="timer" style="margin-top:12px"><i id="tb"></i></div>' : ''}
   <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:start"><div><h2>${esc(q.q)}</h2><div class="opts">${q.o.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>${qPoster(q)}</div>
   <div id="qx" style="margin-top:16px"></div></div>
   ${g.players.length > 1 ? `<div class="board" style="margin-top:16px">${g.players.map((p, i) => `<div><span>${esc(p)}</span><span>${g.scores[i]}</span></div>`).join('')}</div>` : ''}`;
  const t0 = Date.now(); const T = QZ.t * 1000;
  if (T) qTimer = setInterval(() => { const r = 1 - (Date.now() - t0) / T; const tb = $('#tb'); if (tb) tb.style.width = Math.max(0, r * 100) + '%'; if (r <= 0) { clearInterval(qTimer); answer(-1); } }, 100);
  $$('.opt').forEach(b => b.onclick = () => answer(+b.dataset.i));
  function answer(i) {
    clearInterval(qTimer); const ok = i === q.k; $$('.opt').forEach((b, j) => { b.disabled = true; if (j === q.k) b.classList.add('ok'); else if (j === i) b.classList.add('ko'); });
    if (ok) { const bonus = T ? Math.round(500 * Math.max(0, 1 - (Date.now() - t0) / T)) : 0; g.streak++; g.good++; g.scores[pi] += 1000 + bonus + (g.streak > 2 ? 200 : 0); } else g.streak = 0;
    $('#qx').innerHTML = `<p style="font-weight:800;font-size:20px;margin:0 0 6px">${ok ? pick(['Exact !', 'Bien vu !', 'Parfait.', 'Bravo !']) : i < 0 ? 'Temps écoulé.' : 'Raté.'}</p><p style="margin:0 0 14px">${esc(q.x || '')}</p><button class="btn" id="qn2">${g.i + 1 < g.qs.length ? 'Question suivante' : 'Voir le résultat'}</button>`;
    $('#qn2').onclick = () => { g.i++; g.i < g.qs.length ? playQ() : endQuiz(); }; $('#qn2').focus();
  }
}
function endQuiz() {
  const g = QG; const pct = Math.round(g.good / g.qs.length * 100);
  if (g.players.length === 1 && QZ.src === 'bank' || g.players.length === 1) { const k = QZ.lvl; S.state.quiz = S.state.quiz || {}; if (!S.state.quiz[k] || pct > S.state.quiz[k]) { S.state.quiz[k] = pct; saveState(); } }
  const rank = g.players.map((p, i) => [p, g.scores[i]]).sort((a, b) => b[1] - a[1]);
  const lvName = LEVELS.find(l => l[0] === QZ.lvl)[1];
  $('#qset').innerHTML = `<div class="qcard glass" style="text-align:center">${g.players.length > 1 ? `<p class="mut" style="font-weight:700">Victoire de</p><div class="big gold">${esc(rank[0][0])}</div><div class="board" style="margin-top:20px;text-align:left">${rank.map(([p, s], i) => `<div><span>${i + 1}. ${esc(p)}</span><span>${s}</span></div>`).join('')}</div>` : `<div class="big gold">${pct} %</div><p style="font-size:20px;font-weight:700">${g.good}/${g.qs.length} bonnes réponses · ${g.scores[0]} points</p><p class="mut">${pct >= 80 ? (QZ.lvl && QZ.lvl < 4 ? `Niveau ${lvName} maîtrisé : passez au niveau supérieur.` : 'Impressionnant.') : pct >= 50 ? 'Solide. Encore un effort pour maîtriser ce niveau.' : 'Les parcours vous aideront à progresser.'}</p>`}
   <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px"><button class="btn" id="qagain">Rejouer</button>${pct >= 80 && QZ.lvl && QZ.lvl < 4 && g.players.length === 1 ? '<button class="btn gl" id="qup">Niveau supérieur</button>' : ''}<a class="btn gl" href="#parcours">Parcours</a></div></div>`;
  $('#qagain').onclick = () => { current = ''; route(); };
  const up = $('#qup'); if (up) up.onclick = () => { QZ.lvl++; current = ''; route(); };
}

/* ---------- quiz en direct : chacun sur son téléphone ----------
   L'écran principal est l'arbitre (questions, chronomètre, validation, scores). Chaque joueur est identifié par un
   identifiant stable (pid) conservé dans son navigateur : s'il recharge la page ou perd le réseau, il retrouve sa place et ses points. */
let LIVE = null;
const pidOf = () => { let p = ls.get('pid', ''); if (!p) { p = 'p' + Math.random().toString(36).slice(2, 10); ls.set('pid', p); } return p; };
const liveSave = () => { if (!LIVE?.host) return; const { R, un, ...st } = LIVE; ls.set('liveHost', { ...st, scores: [...LIVE.scores], names: [...LIVE.names], ans: [], at: Date.now() }); };
const joinUrl = code => `${location.origin}${location.pathname}#rejoindre-${code}`;
// questions issues des jeux (affiches, castings, résumés…), converties en QCM : la question complète s'affiche sur l'écran principal
async function liveGameQs(n, lvl) {
  const ids = ['malresume', 'accroche', 'casting', 'commun', 'quiajoue', 'intrus', 'detail', 'palette', 'plan', 'infointox', 'avantapres', 'sanstitre'];
  const out = []; const r = rng(Date.now() >>> 0); const Gf = { lvl: lvl || 1, players: [{ n: 'x' }], seed: 1, adapt: 0 };
  for (let t = 0; t < n * 4 && out.length < n; t++) {
    const g = gameById(ids[t % ids.length]); if (!g || !g.ok()) continue;
    try { const q = await g.gen(Gf, r, Math.max(1, Math.min(2, lvl || 1))); if (!q) continue;
      if (q.kind === 'qcm' && q.opts?.length >= 2) { const k = q.opts.findIndex(o => o.ok); if (k < 0 || out.some(x => x.key === q.key)) continue; out.push({ key: q.key, q: q.lead.replace(/<[^>]+>/g, ''), html: q.html || '', o: q.opts.map(o => o.l), k, x: q.f ? `${title(q.f)} (${q.f.y})${q.f.d?.[0] ? ', de ' + q.f.d[0] : ''}.` : (q.answer || ''), src: 'jeu', g: g.t }); }
      else if (q.kind === 'tf') { if (out.some(x => x.key === q.key)) continue; out.push({ key: q.key, q: q.lead.replace(/<[^>]+>/g, ''), html: q.html || '', o: ['Info', 'Intox'], k: q.truth ? 0 : 1, x: q.reveal || q.answer || '', src: 'jeu', g: g.t }); }
    } catch { }
  }
  return out;
}
function liveBoard(L) { return [...L.scores.entries()].map(([p, s]) => [L.names.get(p) || 'Invité', s, p]).sort((a, b) => b[1] - a[1]); }
async function hostLive(qs, resume) {
  if (!S.room) { toast('Le direct n\'est pas disponible dans cette vue.'); current = ''; route(); return; }
  const code = resume?.code || Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  $('#qset').innerHTML = '<div class="qcard glass" style="text-align:center"><span class="ld"><i></i><i></i></span><p class="mut">Ouverture du salon…</p></div>';
  let R; try { R = await S.room.join('quiz-' + code.toLowerCase(), { host: true, resume: !!resume }); } catch (e) { $('#qset').innerHTML = `<div class="qcard glass"><p><b>Impossible d'ouvrir le salon.</b> ${esc(e.message || '')}</p><p class="mut">Le jeu sur téléphones utilise un service gratuit de mise en relation (PeerJS). Vérifiez la connexion Internet, puis réessayez. Sinon, jouez sur un seul écran.</p><button class="btn" onclick="current='';route()">Retour</button></div>`; return; }
  LIVE = resume ? { ...resume, R, host: true, scores: new Map(resume.scores), names: new Map(resume.names), ans: new Map(), un: [] } : { R, code, qs, i: -1, host: true, scores: new Map(), ans: new Map(), names: new Map(), un: [] };
  R.presence({ role: 'host' });
  const L = LIVE; liveSave();
  const players = () => R.peers().filter(p => p.presence?.role === 'player');
  const draw = () => {
    if (L.i >= 0) { const n = $('#lplayers'); if (n) n.textContent = players().length; return; }
    const ps = players();
    $('#qset').innerHTML = `<div class="qcard glass live-lobby"><div class="live-join"><div><p class="t-meta">Rejoindre la partie</p><div class="code" aria-label="Code ${code}">${code}</div><p class="mut sm">Scannez le QR code, ou ouvrez <b>${esc(location.host)}</b> → Jouer → Quiz → En direct, et tapez le code.</p><p class="sm"><a href="${esc(joinUrl(code))}" target="_blank" rel="noopener">${esc(joinUrl(code))}</a></p></div><div class="qr" id="lqr" aria-hidden="false"></div></div>
     <p style="font-weight:700;margin-top:18px">${plural(ps.length, 'joueur')} connecté${ps.length > 1 ? 's' : ''}</p><div class="chips">${ps.map(p => `<span class="chip">${esc(String(p.presence.name || 'Invité').slice(0, 24))}</span>`).join('') || '<span class="mut sm">En attente des joueurs…</span>'}</div>
     <button class="btn accent" id="lgo" style="margin-top:20px;min-height:52px" ${ps.length ? '' : 'disabled'}>Commencer (${L.qs.length} questions)</button>
     <p class="t-ann" style="margin-top:14px">Cet écran est l'arbitre : gardez-le ouvert. Les réponses restent privées jusqu'à la révélation. Connexion directe entre appareils (WebRTC), mise en relation par le service gratuit PeerJS.</p></div>`;
    window.ccQR?.(joinUrl(code), $('#lqr')).catch(() => { });
    const b = $('#lgo'); if (b) b.onclick = () => nextLive();
  };
  // un joueur arrive (ou revient après une coupure) : il retrouve son nom, ses points et la question en cours
  L.un.push(R.on('join', m => { const d = m.data || {}; if (d.role !== 'player' || !d.pid) return; L.names.set(d.pid, String(d.name || 'Invité').slice(0, 24)); if (!L.scores.has(d.pid)) L.scores.set(d.pid, 0); liveSave();
    if (L.i >= 0 && L.i < L.qs.length) { const q = L.qs[L.i]; if (L.revealed === L.i) R.send(m.peer, 'r', { i: L.i, k: q.k, x: String(q.x || '').slice(0, 400), sc: liveBoard(L).slice(0, 20).map(x => x.slice(0, 2)) }); else R.send(m.peer, 'q', { i: L.i, n: L.qs.length, q: q.q.slice(0, 600), o: q.o.map(x => String(x).slice(0, 160)), d: Math.max(1000, L.T - (Date.now() - L.t0)), done: L.ans.has(d.pid) }); }
    R.send(m.peer, 'me', { score: L.scores.get(d.pid) || 0, code }); draw(); }));
  L.un.push(R.onPeers(draw));
  L.un.push(R.on('a', m => { const d = m.data || {}; if (d.i !== L.i || L.revealed === L.i || !d.pid || L.ans.has(d.pid) || !L.names.has(d.pid)) return; const c = +d.c; if (!(c >= 0 && c < L.qs[L.i].o.length)) return; L.ans.set(d.pid, { c, t: Date.now() }); const n = $('#lcount'); if (n) n.textContent = L.ans.size; if (L.ans.size >= players().length) revealLive(); }));
  // reprise : question déjà révélée → on passe à la suivante ; question interrompue → on la repose (réponses partielles annulées)
  if (resume && L.i >= 0) { toast('Partie reprise'); if (resume.revealed !== resume.i) L.i--; setTimeout(nextLive, 2500); } else draw();
}
let lT;
function nextLive() {
  const L = LIVE; L.i++; L.ans = new Map(); clearInterval(lT); liveSave();
  if (L.i >= L.qs.length) { const sc = liveBoard(L); L.R.emit('end', { sc: sc.slice(0, 30).map(x => x.slice(0, 2)) }); ls.set('liveHost', null); $('#qset').innerHTML = `<div class="qcard glass" style="text-align:center"><p class="mut" style="font-weight:700">Victoire de</p><div class="big gold">${esc(sc[0]?.[0] || '—')}</div><div class="board" style="margin-top:20px;text-align:left">${sc.map(([n, s], i) => `<div><span>${i + 1}. ${esc(n)}</span><span>${s}</span></div>`).join('')}</div><button class="btn" style="margin-top:18px" id="lend">Terminer</button></div>`; $('#lend').onclick = () => { L.R.leave(); LIVE = null; current = ''; route(); }; return; }
  const q = L.qs[L.i]; const T = (QZ.t || 20) * 1000; L.t0 = Date.now(); L.T = T;
  L.R.emit('q', { i: L.i, n: L.qs.length, q: q.q.slice(0, 600), o: q.o.map(x => String(x).slice(0, 160)), d: T });
  $('#qset').innerHTML = `<div class="qcard glass"><div style="display:flex;justify-content:space-between;font-weight:700;gap:10px;flex-wrap:wrap"><span>Question ${L.i + 1}/${L.qs.length} · code ${L.code}${q.g ? ' · ' + esc(q.g) : ''}</span><span><span id="lcount">0</span> réponse(s) sur <span id="lplayers">${L.R.peers().length}</span></span></div><div class="timer" style="margin-top:12px"><i id="tb"></i></div><h2>${esc(q.q)}</h2>${q.html ? `<div class="live-html">${q.html}</div>` : ''}<div class="opts">${q.o.map((o, i) => `<div class="opt"><span class="dim" style="margin-right:10px">${i + 1}</span>${esc(o)}</div>`).join('')}</div><div id="qx" style="margin-top:14px"><button class="btn gl sm" id="lskip">Révéler maintenant</button></div></div>`;
  $('#lskip').onclick = revealLive;
  lT = setInterval(() => { const r = 1 - (Date.now() - L.t0) / T; const tb = $('#tb'); if (tb) tb.style.width = Math.max(0, r * 100) + '%'; if (r <= 0) revealLive(); }, 100);
}
function revealLive() {
  const L = LIVE; if (!L || L.revealed === L.i) return; L.revealed = L.i; clearInterval(lT);
  const q = L.qs[L.i];
  for (const [p, a] of L.ans) if (a.c === q.k) L.scores.set(p, (L.scores.get(p) || 0) + 1000 + Math.round(500 * Math.max(0, 1 - (a.t - L.t0) / L.T)));
  const sc = liveBoard(L); const good = [...L.ans.values()].filter(a => a.c === q.k).length;
  L.R.emit('r', { i: L.i, k: q.k, x: String(q.x || '').slice(0, 400), sc: sc.slice(0, 20).map(x => x.slice(0, 2)) }); liveSave();
  $$('#qset .opt').forEach((b, j) => b.classList.toggle('ok', j === q.k));
  $('#qx').innerHTML = `<p style="margin:0 0 6px;font-weight:700">${good} bonne(s) réponse(s) sur ${L.ans.size}</p><p style="margin:0 0 12px">${esc(q.x || '')}</p><div class="board">${sc.slice(0, 8).map(([n, s], i) => `<div><span>${i + 1}. ${esc(n)}</span><span>${s}</span></div>`).join('')}</div><button class="btn accent" id="lnext" style="margin-top:14px">${L.i + 1 < L.qs.length ? 'Question suivante' : 'Podium'}</button>`;
  $('#lnext').onclick = nextLive; $('#lnext').focus();
}
async function joinLive(code, name) {
  code = String(code || '').toUpperCase().trim();
  if (!/^[A-Z]{4}$/.test(code)) { toast('Le code fait 4 lettres'); return; }
  if (!S.room) { toast('Le direct n\'est pas disponible dans cette vue.'); return; }
  name = String(name || '').trim().slice(0, 24) || 'Invité'; ls.set('name', name); const pid = pidOf();
  $('#qset').innerHTML = `<div class="qcard glass" style="text-align:center"><span class="ld"><i></i><i></i></span><p class="mut">Connexion au salon ${esc(code)}…</p></div>`;
  let R; try { R = await S.room.join('quiz-' + code.toLowerCase()); } catch (e) { $('#qset').innerHTML = `<div class="qcard glass"><p><b>${esc(e.message || 'Salon introuvable')}</b></p><button class="btn" id="jre">Réessayer</button></div>`; $('#jre').onclick = () => joinLive(code, name); return; }
  LIVE = { R, host: false, cur: -1, pick: -1, code, me: 0 }; ls.set('liveJoin', { code, name, at: Date.now() });
  R.presence({ role: 'player', name, pid });
  const st = s => { const el = $('#lstat'); if (el) el.textContent = s === 'ok' ? '' : s === 'reconnexion' ? 'Connexion perdue : reconnexion en cours…' : 'Connexion perdue. Rechargez la page pour revenir dans la partie.'; };
  R.onStatus?.(st);
  const head = () => `<div style="display:flex;justify-content:space-between;font-weight:700;gap:8px"><span>${esc(name)} · salon ${esc(code)}</span><span id="lme">${LIVE.me} pts</span></div><p class="t-ann" id="lstat" role="status"></p>`;
  $('#qset').innerHTML = `<div class="qcard glass" style="text-align:center">${head()}<div class="code">${esc(code)}</div><p style="font-weight:700">Vous êtes dans la partie. Regardez l'écran principal : la première question arrive.</p></div>`;
  R.on('me', m => { LIVE.me = +m.data?.score || 0; const e = $('#lme'); if (e) e.textContent = LIVE.me + ' pts'; });
  let T0 = 0;
  R.on('q', m => { const d = m.data || {}; LIVE.cur = d.i; LIVE.pick = -1; T0 = Date.now(); const D = Math.max(1000, +d.d || 20000);
    $('#qset').innerHTML = `<div class="qcard glass live-phone">${head()}<div style="font-weight:700">Question ${(+d.i) + 1}/${+d.n}</div><div class="timer" style="margin-top:12px"><i id="tb"></i></div><h2>${esc(d.q)}</h2><div class="opts">${(d.o || []).map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="qx" style="margin-top:12px"></div></div>`;
    clearInterval(lT); lT = setInterval(() => { const r = 1 - (Date.now() - T0) / D; const tb = $('#tb'); if (tb) tb.style.width = Math.max(0, r * 100) + '%'; if (r <= 0) { clearInterval(lT); $$('.opt').forEach(b => b.disabled = true); } }, 100);
    if (d.done) { $$('.opt').forEach(x => x.disabled = true); $('#qx').innerHTML = '<p class="mut">Réponse déjà envoyée.</p>'; }
    $$('.opt').forEach(b => b.onclick = () => { $$('.opt').forEach(x => x.disabled = true); b.classList.add('sel'); LIVE.pick = +b.dataset.i; R.emit('a', { i: d.i, c: +b.dataset.i, pid }); $('#qx').innerHTML = '<p class="mut">Réponse envoyée. Résultat à la révélation.</p>'; }); });
  R.on('r', m => { const d = m.data || {}; if (d.i !== LIVE.cur && LIVE.cur !== -1) return; clearInterval(lT); $$('.opt').forEach((b, j) => { b.disabled = true; if (j === d.k) b.classList.add('ok'); else if (j === LIVE.pick) b.classList.add('ko'); }); const me = (d.sc || []).findIndex(x => x[0] === name); if (me >= 0) { LIVE.me = d.sc[me][1]; const e = $('#lme'); if (e) e.textContent = LIVE.me + ' pts'; } const qx = $('#qx'); if (qx) qx.innerHTML = `<p style="font-weight:800;font-size:20px">${LIVE.pick === d.k ? 'Bonne réponse !' : LIVE.pick < 0 ? 'Pas de réponse.' : 'Raté.'}</p><p>${esc(d.x || '')}</p>${me >= 0 ? `<p style="font-weight:700">Vous êtes ${me + 1}${me ? 'e' : 'er'} avec ${d.sc[me][1]} points.</p>` : ''}`; });
  R.on('end', m => { const sc = m.data?.sc || []; ls.set('liveJoin', null); $('#qset').innerHTML = `<div class="qcard glass" style="text-align:center"><p class="mut" style="font-weight:700">Victoire de</p><div class="big gold">${esc(sc[0]?.[0] || '—')}</div><div class="board" style="margin-top:20px;text-align:left">${sc.map(([n, s], i) => `<div><span>${i + 1}. ${esc(n)}</span><span>${s}</span></div>`).join('')}</div></div>`; });
}
/* lien direct ou QR code : #rejoindre-ABCD */
function viewJoin(code) {
  QZ.mode = 'live'; viewQuiz(); const c = String(code || '').toUpperCase().slice(0, 4);
  const saved = ls.get('liveJoin', null);
  $('#qset').innerHTML = `<div class="qcard glass" style="max-width:520px"><h2 style="margin-top:0">Rejoindre la partie ${esc(c)}</h2><label class="f" for="jn2">Votre nom</label><input type="text" id="jn2" maxlength="24" autocomplete="nickname" value="${esc(saved?.code === c ? saved.name : ls.get('name', ''))}"><button class="btn accent" id="jgo2" style="margin-top:12px;min-height:52px;width:100%">Rejoindre</button><p class="t-ann" style="margin-top:10px">Aucun compte n'est nécessaire. Votre nom n'est visible que des joueurs de cette partie.</p></div>`;
  $('#jgo2').onclick = () => joinLive(c, $('#jn2').value); $('#jn2').onkeydown = e => { if (e.key === 'Enter') $('#jgo2').click(); };
  if (saved?.code === c && Date.now() - saved.at < 3 * 3600e3) joinLive(c, saved.name); else $('#jn2').focus();
}

/* ---------- mode soirée ---------- */
const PARTY = { guests: [], tab: 'debats', deck: [], di: 0 };
async function viewSoiree() {
  setView(`<div class="wrap pt"><div class="t-meta">Soirée</div><h1 class="t-film" style="--fit:9vw;margin-top:10px">Ce soir, on regarde quoi ?</h1><p class="t-syn" style="margin-top:12px">Chacun dit ce qui lui fait envie et ce qu'il veut éviter : Contrechamp cherche les films qui réunissent tout le monde, puis vous votez.</p><section id="tonight" style="margin-top:22px"></section></div>
  <div class="wrap"><section class="sec"><div class="t-meta">Débats et jeux à partir de vos Letterboxd</div><h2 class="t-col" style="margin-top:8px">Le mode débat</h2><p class="mut" style="font-size:18px;max-width:62ch">Réunissez les Letterboxd de vos invités : le Critique repère les désaccords, les notes qui font scandale et les sujets qui vont animer la soirée.</p>
   <div class="glass panel" style="margin-top:22px"><h3 style="font-size:24px;margin-bottom:10px">Qui est là ?</h3><div class="guests" id="gl"><span class="mut"><span class="spin"></span> Chargement des profils…</span></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">${window.CC_SITE ? '<form id="gpf" style="display:flex;gap:8px"><input type="text" id="gpu" placeholder="Pseudo Letterboxd d\'un invité" style="min-width:200px"><button class="btn sm">Ajouter</button></form>' : ''}<button class="btn gl sm" id="gadd">+ Invité avec son export Letterboxd</button></div>
    <p class="t-ann" style="margin-top:10px">N'apparaissent ici que les amis qui ont choisi de partager leur profil dans Contrechamp. Un invité peut aussi ajouter son pseudo ou son export : il n'est pas enregistré et reste sur cet appareil. Les historiques ne sont jamais affichés en entier, seulement les films notés que vous avez en commun.</p></div>
   <div id="party" style="margin-top:22px"></div></section></div>`, { col: '#b8432a' });
  tonight();
  const L = await listProfiles();
  const all = L.filter(x => x.id !== S.uid);
  if (S.me && !PARTY.guests.some(g => g.me)) PARTY.guests.unshift({ me: true, id: 'me', name: S.me.name || 'Moi', p: S.me });
  const gl = $('#gl'); if (!gl) return;
  const draw = () => {
    gl.innerHTML = [...PARTY.guests.filter(g => g.me || g.local).map(g => `<button class="chip" aria-pressed="true" data-x="${esc(g.id)}">${esc(g.name)}${g.me ? ' (vous)' : ''} ✕</button>`), ...all.map(x => `<button class="chip" data-id="${esc(x.id)}" aria-pressed="${PARTY.guests.some(g => g.id === x.id)}">${esc(String(x.name || x.pseudo || 'Ami').slice(0, 30))} <span class="mut">${x.n || ''}</span></button>`)].join('') || '<span class="mut">Aucun profil pour l\'instant. Importez le vôtre dans Profil, ou ajoutez un invité.</span>';
    $$('[data-id]', gl).forEach(b => b.onclick = async () => { const id = b.dataset.id; const i = PARTY.guests.findIndex(g => g.id === id); if (i >= 0) { PARTY.guests.splice(i, 1); draw(); party(); return; } b.innerHTML += ' <span class="spin"></span>'; const p = await loadProfile(id); if (p) PARTY.guests.push({ id, name: p.name, p }); S.others = PARTY.guests.filter(g => !g.me).map(g => g.p); draw(); party(); });
    $$('[data-x]', gl).forEach(b => b.onclick = () => { PARTY.guests = PARTY.guests.filter(g => g.id !== b.dataset.x); draw(); party(); });
  };
  draw(); party();
  const gpf = $('#gpf'); if (gpf) gpf.onsubmit = async e => { e.preventDefault(); const u = $('#gpu').value.trim().replace(/^@/, ''); if (!u) return; toast('Lecture de @' + u + '…'); try { const raw = await window.siteLetterboxd(u); const p = indexProfile({ ...raw, name: u }); PARTY.guests.push({ id: 'l' + Date.now(), local: true, name: u, p }); S.others = PARTY.guests.filter(g => !g.me).map(g => g.p); $('#gpu').value = ''; draw(); party(); toast('@' + u + ' a rejoint la soirée'); } catch (er) { toast(er.message || 'Profil illisible'); } };
  $('#gadd').onclick = () => dialog(`<h2 style="font-size:30px;margin-bottom:8px">Ajouter un invité</h2><label class="f" for="gn">Prénom</label><input type="text" id="gn" placeholder="Ex. Léa"><label class="dz" id="gdz" style="margin-top:12px"><input type="file" id="gf" accept=".zip,.csv" multiple hidden><b>Son export Letterboxd (.zip)</b><div class="mut sm">Letterboxd → Settings → Import &amp; Export → Export your data</div></label><div id="go" style="margin-top:10px"></div><button class="btn gl" data-close style="margin-top:12px">Fermer</button>`, d => {
    const inp = $('#gf', d); const go = async files => { const n = $('#gn', d).value.trim(); if (!n) { $('#go', d).textContent = 'Indiquez un prénom.'; return; } $('#go', d).innerHTML = '<span class="spin"></span>'; try { const raw = await readLetterboxd([...files]); const p = indexProfile({ ...raw, name: n }); PARTY.guests.push({ id: 'l' + Date.now(), local: true, name: n, p }); S.others = PARTY.guests.filter(g => !g.me).map(g => g.p); d.remove(); draw(); party(); toast(n + ' a rejoint la soirée'); } catch (e) { $('#go', d).textContent = 'Fichier illisible.'; } };
    inp.onchange = () => inp.files.length && go(inp.files); const dz = $('#gdz', d); dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); }); dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); go(e.dataTransfer.files); });
  });
}
function gaps() {
  const G = PARTY.guests; const M = new Map();
  G.forEach((g, gi) => g.p.films.forEach(x => { if (!x.r) return; const k = norm(x.n) + '|' + x.y; const e = M.get(k) || { n: x.n, y: x.y, r: [] }; e.r.push([gi, x.r]); M.set(k, e); }));
  return [...M.values()].filter(e => e.r.length >= 2).map(e => { const v = e.r.map(x => x[1]); return { ...e, sp: Math.max(...v) - Math.min(...v), f: findFilm(e.n, e.y) }; }).filter(e => e.sp >= 2).sort((a, b) => b.sp - a.sp || b.r.length - a.r.length);
}
function party() {
  const el = $('#party'); if (!el) return; const G = PARTY.guests;
  if (G.length < 2) { el.innerHTML = `<div class="deb glass"><h2>Il faut au moins deux cinéphiles pour un vrai débat.</h2><p style="margin:14px 0 0;font-weight:600">En attendant, tirez un grand débat au sort.</p><div class="act"><button class="btn" id="rnd">Tirer un sujet</button></div><div id="rndo"></div></div>`; $('#rnd').onclick = () => { $('#rndo').innerHTML = `<h2 style="margin-top:20px">${esc(pick(S.content.debats))}</h2>`; }; return; }
  el.innerHTML = `<div class="chips" id="pt">${[['debats', 'Débats'], ['qui', 'Qui a mis cette note ?'], ['tournoi', 'Tournoi des favoris'], ['defends', "Défends l'indéfendable"], ['accords', 'Vos accords']].map(([v, n]) => `<button class="chip" data-v="${v}" aria-pressed="${PARTY.tab === v}">${n}</button>`).join('')}</div><div id="pb" style="margin-top:12px"></div>`;
  $$('#pt .chip').forEach(b => b.onclick = () => { PARTY.tab = b.dataset.v; $$('#pt .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); tab(); });
  tab();
}
function filmLabel(e) { return e.f ? `<a href="#film-${esc(e.f.id)}" style="color:inherit">${esc(title(e.f))}</a>` : esc(e.n); }
function tab() {
  const pb = $('#pb'); const G = PARTY.guests; const T = PARTY.tab;
  if (T === 'debats') {
    const g = gaps();
    const cards = [...g.slice(0, 15).map(e => { const hi = e.r.reduce((a, b) => b[1] > a[1] ? b : a), lo = e.r.reduce((a, b) => b[1] < a[1] ? b : a); return { k: 'gap', h: `${G[hi[0]].name} a mis ${stars(hi[1])} à ${filmLabel(e)}. ${G[lo[0]].name} : ${stars(lo[1])}.`, s: 'Qui a raison ? Chacun a deux minutes pour convaincre.', e }; }), ...shuffle(S.content.debats).slice(0, 6).map(d => ({ k: 'gen', h: esc(d), s: 'Grand débat', pf: pick(S.films.filter(x => x.cn)) }))];
    PARTY.deck = cards; PARTY.di = 0;
    pb.innerHTML = `<p class="mut">${g.length ? plural(g.length, 'film') + ' vous divisent d\'au moins deux étoiles.' : 'Aucun gros désaccord dans vos notes communes : le Critique va en trouver ailleurs.'}</p><div id="deck"></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button class="btn gl" id="dvs" ${S.sample ? '' : 'disabled'}>Vos notes contre la critique</button><button class="btn gl" id="dgen" ${S.sample ? '' : 'disabled'}>Sujets sur mesure par le Critique</button></div><div id="dex" style="margin-top:16px"></div>`;
    drawDeck();
    $('#dvs').onclick = () => critVs(); $('#dgen').onclick = () => critTopics();
  } else if (T === 'qui') whoRated();
  else if (T === 'tournoi') tournament();
  else if (T === 'defends') defend();
  else if (T === 'accords') accords();
}
function drawDeck() {
  const d = $('#deck'); const c = PARTY.deck[PARTY.di]; if (!d || !c) return;
  const pf = c.e?.f || c.pf || (c.t && findFilm(c.t, c.y)) || null;
  d.innerHTML = `<div class="deb glass"><div><div class="lab">${PARTY.di + 1}/${PARTY.deck.length} · ${c.k === 'gap' ? 'Le grand écart' : c.k === 'vs' ? 'Contre la critique' : c.k === 'ai' ? 'Proposé par le Critique' : 'Grand débat'}</div><h2 style="margin-top:12px">${c.h}</h2><div class="who">${esc(c.s || '')}</div>
   <div class="act"><button class="btn gl" id="dp">Précédent</button><button class="btn" id="dn">Sujet suivant</button>${S.sample ? '<button class="btn gl" id="dv">Le Critique tranche</button>' : ''}</div><div id="dvo" class="prose" style="margin-top:14px"></div></div>${pf ? `<a class="dp" href="#film-${esc(pf.id)}"><div class="po">${posterHTML(pf)}</div></a>` : ''}</div>`;
  $('#dp').onclick = () => { PARTY.di = (PARTY.di - 1 + PARTY.deck.length) % PARTY.deck.length; drawDeck(); };
  $('#dn').onclick = () => { PARTY.di = (PARTY.di + 1) % PARTY.deck.length; drawDeck(); };
  const dv = $('#dv'); if (dv) dv.onclick = async () => { dv.disabled = true; const o = $('#dvo'); o.innerHTML = '<span class="spin"></span>'; const plain = c.h.replace(/<[^>]+>/g, ''); try { await ask(`${CRITIC}\n\nEn soirée, des amis débattent : « ${plain} » ${c.s || ''}.\nDonne ton verdict de critique en 5 phrases maximum : tranche franchement, avec un argument de mise en scène précis et une pointe d'humour, puis relance le débat avec une question piquante.`, { cache: false, onText: ({ text }) => { o.innerHTML = md(text); } }); } catch (e) { o.textContent = aiMsg(e); } dv.disabled = false; };
}
async function critVs() {
  const o = $('#dex'); o.innerHTML = '<p><span class="spin"></span> Le Critique compare vos notes au consensus…</p>';
  try {
    const r = await askJSON(`${CRITIC}\n\nVoici les notes marquantes de plusieurs amis (sur 5) :\n${PARTY.guests.map(g => `${g.name} : ` + g.p.films.filter(x => x.r).sort((a, b) => b.r - a.r).filter((x, i, a) => i < 25 || i > a.length - 20).map(x => `${x.n} (${x.y}) ${x.r}`).join('; ')).join('\n')}\n\nRepère 6 cas où une personne contredit nettement le consensus critique ou public (adore un film mal aimé, ou démolit un chef-d'œuvre reconnu). Réponds en JSON : [{"qui": prénom, "t": titre, "y": année, "note": sa note, "consensus": le consensus en une phrase, "q": une question de débat provocante}]`, { cache: false });
    const cards = (Array.isArray(r) ? r : []).map(x => ({ k: 'vs', t: String(x.t || ''), y: parseInt(x.y) || 0, h: `${esc(x.qui)} a mis ${esc(x.note)}/5 à ${esc(x.t)} (${esc(x.y)}). ${esc(x.consensus)}`, s: String(x.q || '') }));
    if (cards.length) { PARTY.deck.splice(PARTY.di + 1, 0, ...cards); PARTY.di++; drawDeck(); o.innerHTML = `<p class="mut">${cards.length} sujets ajoutés au paquet.</p>`; } else o.innerHTML = '<p class="mut">Rien de scandaleux : vous êtes tous très consensuels.</p>';
  } catch (e) { o.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}
async function critTopics() {
  const o = $('#dex'); o.innerHTML = '<p><span class="spin"></span> Le Critique prépare des sujets sur mesure…</p>';
  try {
    const r = await askJSON(`${CRITIC}\n\nInvente 6 sujets de débat de soirée pour ce groupe d'amis cinéphiles, à partir de leurs goûts. Des sujets concrets, drôles ou clivants, qui obligent à prendre position (pas de questions vagues).\n${PARTY.guests.map(g => profileDigest(g.p, 15)).join('\n\n')}\nRéponds en JSON : [{"h": le sujet, "s": une consigne ou une contrainte de jeu}]`, { cache: false });
    const cards = (Array.isArray(r) ? r : []).map(x => ({ k: 'ai', h: esc(x.h), s: String(x.s || '') }));
    PARTY.deck.splice(PARTY.di + 1, 0, ...cards); PARTY.di++; drawDeck(); o.innerHTML = `<p class="mut">${cards.length} sujets ajoutés.</p>`;
  } catch (e) { o.innerHTML = `<p class="mut">${esc(aiMsg(e))}</p>`; }
}
function whoRated() {
  const pb = $('#pb'); const G = PARTY.guests;
  const pool = []; G.forEach((g, gi) => g.p.films.forEach(x => { if (x.r && (x.r >= 4.5 || x.r <= 2)) pool.push({ gi, x }); }));
  if (!pool.length) { pb.innerHTML = '<div class="empty">Pas assez de notes tranchées pour jouer.</div>'; return; }
  const sc = G.map(() => 0); let it;
  const next = () => {
    it = pick(pool); const f = findFilm(it.x.n, it.x.y);
    pb.innerHTML = `<div class="deb glass"><div style="font-weight:700;opacity:.85">Qui a mis cette note ?</div><div class="duel" style="grid-template-columns:minmax(0,200px) 1fr;margin-top:14px">${f ? `<div style="aspect-ratio:2/3;border-radius:10px;overflow:hidden">${poster(f)}</div>` : '<div></div>'}<div><h2>${f ? esc(title(f)) : esc(it.x.n)} <span style="opacity:.7">${it.x.y}</span></h2><div class="score" style="margin-top:10px">${stars(it.x.r)}</div></div></div><div class="act" id="wr">${G.map((g, i) => `<button class="btn gl" data-i="${i}">${esc(g.name)}</button>`).join('')}</div><div id="wro" style="margin-top:12px;font-weight:700"></div></div><div class="board" style="margin-top:14px">${G.map((g, i) => `<div><span>${esc(g.name)}</span><span>${sc[i]}</span></div>`).join('')}</div><p class="note">Les joueurs devinent à voix haute ; tapez sur la réponse de la table pour révéler.</p>`;
    $$('#wr [data-i]').forEach(b => b.onclick = () => { const ok = +b.dataset.i === it.gi; $('#wro').innerHTML = `${ok ? 'Bien vu' : 'Non'} : c'était ${esc(G[it.gi].name)}. <button class="btn sm" id="wn" style="margin-left:10px">Suivant</button>`; if (ok) sc[it.gi]++; $('#wn').onclick = next; $$('#wr button').forEach(x => x.disabled = true); });
  };
  next();
}
function tournament() {
  const pb = $('#pb'); const G = PARTY.guests; const picks = [];
  G.forEach(g => { g.p.films.filter(x => x.r >= 4).sort((a, b) => b.r - a.r || (b.l - a.l)).slice(0, 12).forEach(x => { const f = findFilm(x.n, x.y); if (f && !picks.includes(f)) picks.push(f); }); });
  let round = shuffle(picks).slice(0, picks.length >= 16 ? 16 : 8);
  if (round.length < 4) { pb.innerHTML = '<div class="empty">Pas assez de favoris en commun dans le catalogue pour un tournoi.</div>'; return; }
  if (round.length % 2) round.pop();
  let nx = [], i = 0;
  const draw = () => {
    if (i >= round.length) { if (nx.length === 1) { const w = nx[0]; pb.innerHTML = `<div class="deb glass" style="text-align:center"><div style="font-weight:700">Le film de la soirée</div><div style="max-width:240px;margin:16px auto;aspect-ratio:2/3;border-radius:12px;overflow:hidden">${poster(w)}</div><h2>${esc(title(w))}</h2><div class="act" style="justify-content:center"><a class="btn" href="#film-${esc(w.id)}">Voir la fiche</a><button class="btn gl" id="tr">Nouveau tournoi</button></div></div>`; $('#tr').onclick = tournament; return; } round = nx; nx = []; i = 0; }
    const a = round[i], b = round[i + 1]; const stage = { 16: 'Huitièmes', 8: 'Quarts de finale', 4: 'Demi-finales', 2: 'Finale' }[round.length] || 'Tour';
    pb.innerHTML = `<div class="deb glass"><div style="font-weight:700">${stage} · duel ${i / 2 + 1}/${round.length / 2}</div><p style="margin:6px 0 18px">Votez à main levée, puis touchez le gagnant.</p><div class="duel"><button data-w="0"><div class="po">${poster(a)}</div>${esc(title(a))}</button><div class="vs">VS</div><button data-w="1"><div class="po">${poster(b)}</div>${esc(title(b))}</button></div></div>`;
    $$('[data-w]', pb).forEach(btn => btn.onclick = () => { nx.push(btn.dataset.w === '0' ? a : b); i += 2; draw(); });
  };
  draw();
}
function defend() {
  const pb = $('#pb'); const G = PARTY.guests; const low = [];
  G.forEach((g, gi) => g.p.films.filter(x => x.r && x.r <= 1.5).forEach(x => low.push({ gi, x })));
  if (!low.length) { pb.innerHTML = '<div class="empty">Personne n\'a détesté de film. Suspect.</div>'; return; }
  const go = () => {
    const it = pick(low); const others = G.map((g, i) => i).filter(i => i !== it.gi); const def = G[pick(others.length ? others : [it.gi])]; const f = findFilm(it.x.n, it.x.y);
    let left = 90; clearInterval(window._dT);
    pb.innerHTML = `<div class="deb glass"><div style="font-weight:700">Défends l'indéfendable</div><h2 style="margin-top:12px">${esc(def.name)}, tu as 90 secondes pour défendre ${f ? esc(title(f)) : esc(it.x.n)} (${it.x.y}).</h2><div class="who">${esc(G[it.gi].name)} lui a mis ${stars(it.x.r)}. Convaincs la table.</div><div class="score" id="dc" style="margin-top:14px">90</div><div class="act"><button class="btn" id="ds">Top chrono</button><button class="btn gl" id="dn2">Autre film</button>${S.sample ? '<button class="btn gl" id="dh">Un argument du Critique</button>' : ''}</div><div id="dho" class="prose" style="margin-top:12px"></div></div>`;
    $('#ds').onclick = () => { clearInterval(window._dT); left = 90; window._dT = setInterval(() => { left--; const c = $('#dc'); if (!c) return clearInterval(window._dT); c.textContent = left; if (left <= 0) { clearInterval(window._dT); c.textContent = 'Temps !'; } }, 1000); };
    $('#dn2').onclick = go;
    const dh = $('#dh'); if (dh) dh.onclick = async () => { dh.disabled = true; try { await ask(`${CRITIC}\n\nDonne UN argument fort, inattendu et précis pour défendre ${it.x.n} (${it.x.y}) face à quelqu'un qui l'a détesté. 3 phrases maximum.`, { cache: false, onText: ({ text }) => { $('#dho').innerHTML = md(text); } }); } catch (e) { $('#dho').textContent = aiMsg(e); } };
  };
  go();
}
function accords() {
  const pb = $('#pb'); const G = PARTY.guests;
  const M = new Map(); G.forEach((g, gi) => g.p.films.forEach(x => { const k = norm(x.n) + '|' + x.y; const e = M.get(k) || { n: x.n, y: x.y, r: [], seen: new Set() }; e.seen.add(gi); if (x.r) e.r.push(x.r); M.set(k, e); }));
  const common = [...M.values()].filter(e => e.seen.size === G.length);
  const loved = common.filter(e => e.r.length === G.length && Math.min(...e.r) >= 4).map(e => findFilm(e.n, e.y)).filter(Boolean);
  const wl = new Map(); G.forEach(g => g.p.wl.forEach(x => { const k = norm(x.n) + '|' + x.y; wl.set(k, (wl.get(k) || 0) + 1); }));
  const watchTogether = [...wl.entries()].filter(([, n]) => n >= 2).map(([k]) => { const [n, y] = k.split('|'); const g = G.flatMap(x => x.p.wl).find(x => norm(x.n) === n && String(x.y) === y); return g && findFilm(g.n, g.y); }).filter(Boolean);
  const nobody = recos(40).filter(f => G.every(g => !g.p.map.has(f.id))).slice(0, 14);
  const pairs = []; for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) { let s = 0, n = 0; for (const [id, x] of G[i].p.map) { const y = G[j].p.map.get(id); if (x.r && y?.r) { s += Math.abs(x.r - y.r); n++; } } if (n >= 3) pairs.push([G[i].name, G[j].name, Math.round(100 - s / n / 4.5 * 100), n]); }
  pairs.sort((a, b) => b[2] - a[2]);
  pb.innerHTML = `${pairs.length ? `<div class="glass panel"><h3 style="font-size:24px;margin-bottom:10px">Affinités</h3><div class="bars">${pairs.map(([a, b, p, n]) => `<div class="b"><span>${esc(a)} &amp; ${esc(b)}</span><span class="t"><i style="width:${Math.max(4, p)}%"></i></span><span class="mut">${p} % · ${n} films</span></div>`).join('')}</div></div>` : ''}
   <div class="sec"><div class="sech"><div><h2>Vous l'avez tous adoré</h2><p>${plural(common.length, 'film')} vus par toute la table.</p></div></div>${rowOf(loved.slice(0, 20), 'Pas encore de coup de cœur unanime.')}</div>
   <div class="sec"><div class="sech"><div><h2>Dans plusieurs watchlists</h2><p>Le film à lancer ce soir ?</p></div></div>${rowOf(watchTogether.slice(0, 20), 'Aucun film commun dans vos watchlists.')}</div>
   <div class="sec"><div class="sech"><div><h2>Personne ne l'a vu</h2><p>De quoi découvrir ensemble.</p></div></div>${rowOf(nobody)}</div>`;
}

/* Images partout : mur d'affiches en fond, affiche liée à chaque question */
function bgWall() { const L = shuffle(S.films.filter(f => f.cn)).slice(0, 32); return `<div style="position:fixed;inset:0;z-index:-1;overflow:hidden;opacity:.2;pointer-events:none"><div class="wall" style="opacity:1">${mosaic(L, 32)}</div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,rgb(10 10 12/.3),var(--bg) 78%)"></div></div>`; }
function qPoster(q) {
  const txt = norm(q.q + ' ' + (q.a?.[0] || '') + ' ' + (q.x || ''));
  let f = null;
  for (const x of S.films) { for (const tt_ of [x.t, x.fr]) { const k = norm(tt_); if (k.length >= 4 && (' ' + txt + ' ').includes(' ' + k + ' ')) { if (!f || k.length > norm(f.t).length) f = x; } } }
  if (!f) f = pick(S.films.filter(x => x.cn));
  return `<div style="width:clamp(90px,14vw,170px);perspective:800px" class="card" data-tilt><div class="po">${posterHTML(f)}</div></div>`;
}


/* ---------- « Ce soir, on regarde quoi ? » : envies et limites de chacun, propositions équitables, vote ---------- */
const TN = { people: [], votes: {}, picks: [] };
const LIMS = [['vio', 'Pas de violence'], ['peur', 'Pas d\'horreur'], ['long', 'Moins de 2 h'], ['lourd', 'Rien de déprimant'], ['cpx', 'Pas trop exigeant'], ['vu', 'Pas déjà vu']];
function tonight() {
  const el = $('#tonight'); if (!el) return;
  if (!TN.people.length) TN.people = (ls.get('players', []).slice(0, 4).length ? ls.get('players', []).slice(0, 4) : ['', '']).map(n => ({ n, mo: [], lim: [] }));
  el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:14px">${TN.people.map((p, i) => `<div class="panel" style="display:grid;gap:10px"><div style="display:flex;gap:8px"><input type="text" data-tn="${i}" value="${esc(p.n)}" placeholder="Prénom ${i + 1}" maxlength="24" aria-label="Prénom">${TN.people.length > 2 ? `<button class="btn ghost icon sm" data-tnx="${i}" aria-label="Retirer">✕</button>` : ''}</div>
     <div class="t-meta">Envies</div><div class="chips">${FEEL.map(e => `<button class="chip" data-tm="${i}:${e.k}" aria-pressed="${p.mo.includes(e.k)}">${esc(e.t)}</button>`).join('')}</div>
     <div class="t-meta">Limites</div><div class="chips">${LIMS.map(([k, t]) => `<button class="chip neg" data-tl="${i}:${k}" aria-pressed="${p.lim.includes(k)}">${esc(t)}</button>`).join('')}</div></div>`).join('')}</div>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn ghost" id="tnAdd">+ Une personne</button><button class="btn accent" id="tnGo">Trouver nos films</button></div>
   <p class="t-ann" style="margin-top:8px">Calcul fait sur cet appareil. Si des invités Letterboxd sont ajoutés plus bas, les films déjà vus par l'un d'eux sont écartés quand « Pas déjà vu » est coché, sans révéler qui les a vus.</p><div id="tnOut" style="margin-top:22px"></div>`;
  $$('[data-tn]', el).forEach(x => x.oninput = () => { TN.people[+x.dataset.tn].n = x.value.trim(); });
  $$('[data-tm]', el).forEach(b => b.onclick = () => { const [i, k] = b.dataset.tm.split(':'); const a = TN.people[+i].mo; a.includes(k) ? a.splice(a.indexOf(k), 1) : a.push(k); b.setAttribute('aria-pressed', a.includes(k)); });
  $$('[data-tl]', el).forEach(b => b.onclick = () => { const [i, k] = b.dataset.tl.split(':'); const a = TN.people[+i].lim; a.includes(k) ? a.splice(a.indexOf(k), 1) : a.push(k); b.setAttribute('aria-pressed', a.includes(k)); });
  $$('[data-tnx]', el).forEach(b => b.onclick = () => { TN.people.splice(+b.dataset.tnx, 1); tonight(); });
  $('#tnAdd').onclick = () => { if (TN.people.length < 10) { TN.people.push({ n: '', mo: [], lim: [] }); tonight(); } };
  $('#tnGo').onclick = () => tonightRun();
}
function tonightRun() {
  const P = TN.people.map((p, i) => ({ ...p, n: p.n || 'Personne ' + (i + 1) }));
  const lim = new Set(P.flatMap(p => p.lim));
  const seenBy = new Set(); if (lim.has('vu')) { (PARTY.guests || []).forEach(g => g.p?.map?.forEach((x, id) => seenBy.add(id))); Object.keys(S.state.seen || {}).forEach(id => seenBy.add(id)); S.me?.map?.forEach((x, id) => seenBy.add(id)); }
  const C = S.films.filter(f => f.m && !isNope(f.id) && f.k !== 's').filter(f => {
    const d = f.m.d; if (lim.has('vio') && d[6] >= 2) return false; if (lim.has('peur') && (f.g.includes('ho') || f.m.mo.includes('eff'))) return false;
    if (lim.has('long') && (durOf(f) || 999) > 120) return false; if (lim.has('lourd') && (d[8] >= 3 || d[11] >= 3) && d[9] < 2) return false; if (lim.has('cpx') && (d[5] >= 3 || d[7] >= 3)) return false; if (seenBy.has(f.id)) return false; return true;
  });
  const happy = (p, f) => { if (!p.mo.length) return 1.5; let s = 0; p.mo.forEach(k => { const e = FEEL.find(x => x.k === k); s += e.m.filter(m => f.m.mo.includes(m)).length * 1.4; }); return s; };
  const R = C.map(f => { const h = P.map(p => happy(p, f)); return { f, h, s: Math.min(...h) * 1.5 + h.reduce((a, b) => a + b, 0) / h.length + (f.m.cx.includes('a') || f.m.cx.includes('d') ? .4 : 0) + (f.m.pop <= 2 ? .2 : 0) }; }).sort((a, b) => b.s - a.s);
  const picks = []; for (const x of R) { if (picks.length >= 3) break; if (picks.every(p => !p.f.d.some(d => x.f.d.includes(d)) && !p.f.g.every(g => x.f.g.includes(g)))) picks.push(x); }
  TN.picks = picks; TN.votes = {};
  const out = $('#tnOut');
  if (!picks.length) { out.innerHTML = '<div class="empty">Aucun film ne respecte toutes les limites réunies. Retirez-en une.</div>'; return; }
  out.innerHTML = `<div class="split" style="grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))">${picks.map((x, k) => { const f = x.f; return `<article class="panel" style="padding:0;overflow:hidden"><a href="#film-${esc(f.id)}" style="display:block;aspect-ratio:16/9;overflow:hidden" data-bd="${esc(f.id)}">${backHTML(f)}</a><div style="padding:18px;display:grid;gap:8px"><h3 style="font-size:30px">${tt(f)}</h3><div class="t-meta seps"><span>${f.y}</span><span>${esc(f.d[0] || '')}</span>${durOf(f) ? `<span>${rtLabel(durOf(f))}</span>` : ''}</div>${accroche(f) ? `<p class="t-acc" style="font-size:20px">${esc(accroche(f))}</p>` : ''}<ul class="why sm">${P.map((p, i) => { const m = p.mo.map(k => FEEL.find(e => e.k === k)).filter(e => e.m.some(mm => f.m.mo.includes(mm))).map(e => e.t.toLowerCase()); return `<li>${esc(p.n)} : ${m.length ? esc(m.join(', ')) : p.mo.length ? 'un compromis' : 'pas d\'envie précise'}</li>`; }).join('')}</ul><div class="t-meta" style="margin-top:6px">Votes</div><div class="chips">${P.map((p, i) => `<button class="chip" data-vt="${k}:${i}" aria-pressed="false">${esc(p.n)}</button>`).join('')}</div></div></article>`; }).join('')}</div><div style="margin-top:16px"><button class="btn accent" id="tnRes">Révéler le choix de la soirée</button></div><div id="tnWin" style="margin-top:16px"></div>`;
  $$('[data-vt]', out).forEach(b => b.onclick = () => { const [k, i] = b.dataset.vt.split(':'); TN.votes[i] = +k; $$(`[data-vt$=":${i}"]`, out).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#tnRes').onclick = () => { const c = [0, 0, 0]; Object.values(TN.votes).forEach(k => c[k]++); if (!Object.keys(TN.votes).length) return toast('Votez d\'abord'); const max = Math.max(...c); const W = picks.map((x, k) => [x, c[k]]).filter(x => x[1] === max); const w = W.length > 1 ? W.sort((a, b) => b[0].s - a[0].s)[0][0] : W[0][0]; snd && snd('win');
    $('#tnWin').innerHTML = `<a class="band" href="#film-${esc(w.f.id)}" style="text-decoration:none;min-height:300px"><div class="bd">${backHTML(w.f)}</div><div><div class="t-meta">${W.length > 1 ? 'Égalité départagée par l\'accord du groupe' : `${max} vote${max > 1 ? 's' : ''}`}</div><h2 class="t-col" style="margin-top:8px">Ce soir : ${esc(title(w.f))}</h2><span class="btn" style="margin-top:12px">Voir la fiche et où le regarder</span></div></a>`; };
}
