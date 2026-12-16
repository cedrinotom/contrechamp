/* Contrechamp — adaptateur « vrai site » : remplace les capacités Claude par les API du site (dossier /api) */
if (!window.claude) {
  window.CC_SITE = true;
  const post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'http ' + r.status), { code: j.code || (r.status === 429 ? 'rate_limited' : r.status === 501 ? 'not_granted' : 'upstream_error'), status: r.status }); return j; };

  /* Le Critique : appelle /api/claude (clé Anthropic côté serveur) */
  const sample = async (input, opts = {}) => {
    const j = await post('/api/claude', { input, tier: opts.modelTier || 'default', web: !!opts.webSearch });
    if (opts.onText && j.text) opts.onText({ text: j.text, delta: j.text });
    return { text: j.text, truncated: !!j.truncated, sources: j.sources || [] };
  };
  sample.json = async (input, opts = {}) => {
    const { text } = await sample(typeof input === 'string' ? input + '\n\nRéponds uniquement avec le JSON demandé, sans texte autour.' : input, opts);
    const t = String(text).trim(); const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
    const tries = [t, fence && fence[1], (() => { const a = Math.min(...['{', '['].map(c => t.indexOf(c)).filter(i => i >= 0)); const b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); return a >= 0 && b > a ? t.slice(a, b + 1) : null; })()];
    for (const x of tries) { if (!x) continue; try { return JSON.parse(x); } catch { } }
    throw { code: 'invalid_json', text };
  };
  sample.limits = async () => ({ maxPromptBytes: 262144 });

  /* Stockage partagé : /api/store (Upstash Redis), sinon le navigateur */
  let remote = null;
  const local = { get: p => { try { const v = localStorage.getItem('ccdb:' + p); return v ? JSON.parse(v) : undefined; } catch { return undefined; } }, set: (p, v) => { try { localStorage.setItem('ccdb:' + p, JSON.stringify(v)); } catch { } }, del: p => { try { localStorage.removeItem('ccdb:' + p); } catch { } }, list: c => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ccdb:' + c + '/') && k.split('/').length === c.split('/').length + 1) out.push([k.slice(5), JSON.parse(localStorage.getItem(k))]); } } catch { } return out; } };
  const call = async (op, path, value) => {
    if (remote === false) return null;
    try { const j = await post('/api/store', { op, path, value }); remote = true; return j; } catch (e) { if (e.status === 501 || e.status === 404) remote = false; else throw e; return null; }
  };
  const snap = (id, v) => ({ id, exists: v !== undefined && v !== null, data: () => v ?? undefined, metadata: { fromCache: false, hasPendingWrites: false } });
  const doc = path => ({ id: path.split('/').pop(), path,
    get: async () => { const j = await call('get', path); return snap(path.split('/').pop(), j ? j.value : local.get(path)); },
    set: async v => { const j = await call('set', path, v); if (!j) local.set(path, v); },
    update: async v => { const cur = (await doc(path).get()).data() || {}; await doc(path).set({ ...cur, ...v }); },
    delete: async () => { const j = await call('del', path); if (!j) local.del(path); },
    collection: c => col(path + '/' + c), onSnapshot: (fn) => { doc(path).get().then(fn); return () => { }; } });
  const col = path => ({ path, doc: id => doc(path + '/' + (id || Math.random().toString(36).slice(2))),
    get: async () => { const j = await call('list', path); const rows = j ? j.items : local.list(path); const docs = rows.map(([k, v]) => snap(k.split('/').pop(), v)); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [] }; },
    where() { return this; }, orderBy() { return this; }, limit() { return this; } });
  const db = { doc, collection: col };

  /* Identité : un identifiant par navigateur */
  let uid = null; try { uid = localStorage.getItem('cc:uid'); if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 12); localStorage.setItem('cc:uid', uid); } } catch { uid = 'u' + Math.random().toString(36).slice(2, 12); }
  const user = { id: async () => uid, can: async () => true, canEdit: async () => true, isOwner: async () => true, me: async () => ({ id: uid }), profiles: async () => ({}) };

  const status = fetch('/api/film?op=status').then(r => r.json()).catch(() => ({}));
  window.siteStatus = status;
  window.claude = { use: async n => { const st = await status; if (n === 'sample') return st.claude ? sample : null; return ({ db, user })[n] ?? null; } };
  window.sitePerson = async n => { const r = await fetch('/api/film?op=person&n=' + encodeURIComponent(n)); if (!r.ok) throw new Error('personne'); return r.json(); };
  /* Affiches réelles : chargées au fil de l'eau pour les cartes visibles */
  const queue = [], busy = new Set(); let running = 0;
  const pump = () => { while (running < 5 && queue.length) { const f = queue.shift(); running++; fetch(`/api/film?op=img&t=${encodeURIComponent(f.t)}&y=${f.y || ''}&k=${f.k || 'f'}&fr=${encodeURIComponent(f.fr || '')}`).then(r => r.ok ? r.json() : {}).then(j => { if (j.poster) window.ccPosterFound?.(f.id, j.poster, j.backdrop); else window.ccPosterMissing?.(f.id); }).catch(() => { }).finally(() => { running--; pump(); }); } };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const id = e.target.dataset.need; const f = window.S?.byId?.get(id); if (f && !busy.has(id)) { busy.add(id); queue.push(f); pump(); } } }, { rootMargin: '300px' }) : null;
  new MutationObserver(() => { if (!io) return; document.querySelectorAll('[data-need]:not([data-obs])').forEach(el => { el.dataset.obs = 1; io.observe(el); }); }).observe(document.documentElement, { childList: true, subtree: true });

  /* Données de films en direct : TMDB + OMDb + AlloCiné + Letterboxd (voir /api/film) */
  window.siteFilm = async f => { const u = `/api/film?t=${encodeURIComponent(f.t)}&y=${f.y || ''}&k=${f.k || 'f'}&fr=${encodeURIComponent(f.fr || '')}`; const r = await fetch(u); if (!r.ok) throw new Error('film'); return r.json(); };
  window.siteLetterboxd = async pseudo => { const r = await fetch('/api/letterboxd?u=' + encodeURIComponent(pseudo)); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'letterboxd'); return j; };
}

/* Image de fond d'un film précis (héros) */
if (window.CC_SITE) window.siteImg = async f => { const r = await fetch(`/api/film?op=img&t=${encodeURIComponent(f.t)}&y=${f.y || ''}&k=${f.k || 'f'}&fr=${encodeURIComponent(f.fr || '')}`); return r.ok ? r.json() : {}; };
