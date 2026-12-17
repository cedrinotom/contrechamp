/* Contrechamp — salons de jeu « chacun sur son téléphone », sans serveur à payer.
   L'écran principal (télé, ordinateur) est l'ARBITRE : il crée le salon, envoie les questions, reçoit les réponses en privé,
   mesure le temps avec sa propre horloge et calcule les scores. Les téléphones ne voient que leurs propres réponses.
   Les appareils se parlent directement (WebRTC). Pour se trouver, ils utilisent le service gratuit PeerJS Cloud
   (aucun compte, aucune clé). Si deux appareils ne peuvent pas se joindre directement, PeerJS relaie via son serveur TURN gratuit.
   Interface identique au salon de la version Claude : join(nom, {host}) → { presence, peers, onPeers, on, emit, send, leave, onStatus }. */
(function () {
  let lib = null;
  const loadPeer = () => lib || (lib = new Promise((ok, ko) => { if (window.Peer) return ok(window.Peer); const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = () => ok(window.Peer); s.onerror = () => ko(new Error('peerjs')); document.head.append(s); }));
  const cfg = () => {
    const q = new URLSearchParams(location.search).get('peer'); // essais en local : ?peer=localhost:9000
    if (q) { const [host, port] = q.split(':'); return { host, port: +port || 9000, path: '/', secure: false, debug: 0 }; }
    return { ...(window.CC_PEER || {}), debug: 0 };
  };
  const idOf = name => 'contrechamp-' + String(name).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const err = (code, msg) => Object.assign(new Error(msg), { code });

  async function join(name, opt = {}) {
    const Peer = await loadPeer(); const hostId = idOf(name);
    const L = new Map(); const fire = (t, m) => (L.get(t) || []).forEach(f => { try { f(m); } catch (e) { console.warn(e); } });
    const peersCbs = new Set(); const statusCbs = new Set(); const status = s => statusCbs.forEach(f => f(s));
    const api = { on(t, f) { if (!L.has(t)) L.set(t, []); L.get(t).push(f); return () => L.set(t, L.get(t).filter(x => x !== f)); }, onPeers(f) { peersCbs.add(f); return () => peersCbs.delete(f); }, onStatus(f) { statusCbs.add(f); return () => statusCbs.delete(f); } };

    if (opt.host) {
      /* ---------- écran principal : arbitre ---------- */
      const conns = new Map(); let peer; let left = false;
      const open = () => new Promise((ok, ko) => {
        peer = new Peer(hostId, cfg());
        peer.on('open', () => ok());
        peer.on('error', e => { if (e.type === 'unavailable-id') ko(err('taken', 'Ce code de salon est déjà utilisé.')); else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { status('reseau'); ko(err('network', 'Service de mise en relation injoignable.')); } });
        peer.on('disconnected', () => { if (left) return; status('reconnexion'); setTimeout(() => { try { peer.reconnect(); } catch { } }, 1500); });
        peer.on('connection', c => {
          c.on('open', () => { conns.set(c.peer, { c, presence: null }); });
          c.on('data', m => { if (!m || typeof m !== 'object') return; const e = conns.get(c.peer); if (!e) return; if (m.t === 'presence') { e.presence = m.d || {}; peersCbs.forEach(f => f()); fire('join', { peer: c.peer, data: e.presence }); return; } fire(m.t, { peer: c.peer, data: m.d }); });
          c.on('close', () => { conns.delete(c.peer); peersCbs.forEach(f => f()); fire('leave', { peer: c.peer }); });
        });
      });
      // le code peut rester réservé quelques secondes après un rechargement : on réessaie
      for (let k = 0; ; k++) { try { await open(); break; } catch (e) { try { peer.destroy(); } catch { } if (e.code !== 'taken' || !opt.resume || k >= 8) throw e; await new Promise(r => setTimeout(r, 2500)); } }
      status('ok');
      return Object.assign(api, {
        host: true, presence() { }, peers: () => [...conns.entries()].filter(([, e]) => e.presence).map(([id, e]) => ({ id, presence: e.presence })),
        emit(t, d) { for (const { c } of conns.values()) try { c.send({ t, d }); } catch { } },
        send(id, t, d) { const e = conns.get(id); if (e) try { e.c.send({ t, d }); } catch { } },
        leave() { left = true; try { peer.destroy(); } catch { } }
      });
    }

    /* ---------- téléphone : joueur ---------- */
    let peer, conn, pres = null, left = false, retry = 0;
    peer = await new Promise((ok, ko) => { const p = new Peer(cfg()); p.on('open', () => ok(p)); p.on('error', e => ko(err('network', 'Service de mise en relation injoignable.'))); });
    const connect = () => new Promise((ok, ko) => {
      const c = peer.connect(hostId, { reliable: true }); let done = false;
      const fail = () => { if (!done) { done = true; ko(err('absent', 'Salon introuvable : vérifiez le code, et que l\'écran principal est bien ouvert.')); } };
      const tm = setTimeout(fail, 9000);
      peer.once('error', e => { if (e.type === 'peer-unavailable') { clearTimeout(tm); fail(); } });
      c.on('open', () => { clearTimeout(tm); done = true; conn = c; retry = 0; if (pres) c.send({ t: 'presence', d: pres }); status('ok'); ok(); });
      c.on('data', m => { if (m && typeof m === 'object' && typeof m.t === 'string') fire(m.t, { peer: 'host', data: m.d }); });
      c.on('close', () => { if (left || conn !== c) return; status('reconnexion'); reconnect(); });
    });
    const reconnect = async () => {
      if (left) return; retry++;
      if (retry > 20) { status('perdu'); return; }
      await new Promise(r => setTimeout(r, Math.min(5000, 800 * retry)));
      try { if (peer.disconnected) peer.reconnect(); await connect(); } catch { reconnect(); }
    };
    await connect();
    return Object.assign(api, {
      host: false, presence(p) { pres = p; try { conn.send({ t: 'presence', d: p }); } catch { } }, peers: () => [],
      emit(t, d) { try { conn.send({ t, d }); } catch { } }, send() { }, leave() { left = true; try { peer.destroy(); } catch { } }
    });
  }
  window.ccRoom = { join };
  /* QR code (bibliothèque locale chargée à la demande) */
  let qrLib = null;
  window.ccQR = async (text, el) => { qrLib = qrLib || new Promise((ok, ko) => { if (window.qrcode) return ok(window.qrcode); const s = document.createElement('script'); s.src = 'qrcode.js'; s.onload = () => ok(window.qrcode); s.onerror = ko; document.head.append(s); }); const q = (await qrLib)(0, 'M'); q.addData(text); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); const sv = el.querySelector('svg'); if (sv) { sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', 'QR code pour rejoindre la partie'); } };
})();
