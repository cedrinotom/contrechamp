// Lecture d'un profil Letterboxd PUBLIC à partir du pseudo (pages publiques + flux RSS).
// Letterboxd n'ouvre son API officielle que sur demande : ce module lit les pages comme un navigateur.
// Il peut cesser de fonctionner si Letterboxd change son site : l'import du fichier .zip reste toujours possible.
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', 'accept-language': 'en-US,en;q=0.9' };
const dec = s => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
const get = async u => { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000); try { return await fetch(u, { headers: UA, signal: ctl.signal }); } finally { clearTimeout(t); } };

function parseGrid(h) {
  const out = [];
  const blocks = h.split(/<li class="(?:poster-container|griditem)[^"]*"/).slice(1);
  for (const b of blocks) {
    let n = '', y = 0;
    const item = b.match(/data-item-name="([^"]+)"/) || b.match(/data-film-name="([^"]+)"/);
    if (item) { const m = dec(item[1]).match(/^(.*?)(?:\s+\((\d{4})\))?$/); n = m[1]; y = +(m[2] || 0); }
    if (!y) { const yy = b.match(/data-film-release-year="(\d{4})"/) || b.match(/data-item-release-year="(\d{4})"/); if (yy) y = +yy[1]; }
    if (!n) { const a = b.match(/alt="([^"]+)"/); if (a) n = dec(a[1]).replace(/^Poster for /, '').replace(/\s+\((\d{4})\)$/, (m, z) => { y = y || +z; return ''; }); }
    if (!n) continue;
    const r = b.match(/rated-(\d+)/); const liked = /icon-liked|class="like[^"]*-on|liked-micro/.test(b);
    out.push({ n, y, r: r ? +r[1] / 2 : 0, l: liked ? 1 : 0, d: '' });
  }
  return out;
}
async function pages(base, max) {
  const all = []; let last = 1;
  for (let p = 1; p <= Math.min(max, last); p++) {
    const r = await get(`${base}page/${p}/`); if (!r.ok) { if (p === 1) throw new Error(r.status === 404 ? 'Profil introuvable ou privé' : 'Letterboxd refuse la lecture (' + r.status + ')'); break; }
    const h = await r.text(); const items = parseGrid(h); if (!items.length) break; all.push(...items);
    if (p === 1) { const nums = [...h.matchAll(/\/page\/(\d+)\//g)].map(m => +m[1]); last = Math.max(1, ...nums); }
  }
  return all;
}

export default async function handler(req, res) {
  const u = String(req.query?.u || '').trim().toLowerCase();
  if (!/^[a-z0-9_]{2,40}$/.test(u)) return res.status(400).json({ error: 'Pseudo Letterboxd invalide' });
  try {
    const [films, wl, rss] = await Promise.all([
      pages(`https://letterboxd.com/${u}/films/`, 60),
      pages(`https://letterboxd.com/${u}/watchlist/`, 30).catch(() => []),
      get(`https://letterboxd.com/${u}/rss/`).then(r => r.ok ? r.text() : '').catch(() => '')
    ]);
    const K = x => x.n.toLowerCase() + '|' + x.y;
    const map = new Map(films.map(x => [x.n.toLowerCase(), x]));
    for (const it of rss.split('<item>').slice(1)) {
      const t = dec((it.match(/<letterboxd:filmTitle>([\s\S]*?)<\/letterboxd:filmTitle>/) || [])[1]); if (!t) continue;
      const y = +((it.match(/<letterboxd:filmYear>(\d{4})/) || [])[1] || 0); const r = parseFloat((it.match(/<letterboxd:memberRating>([\d.]+)/) || [])[1] || 0); const d = (it.match(/<letterboxd:watchedDate>([\d-]+)/) || [])[1] || '';
      const e = map.get(t.toLowerCase()); if (e) { if (!e.y) e.y = y; if (!e.r && r) e.r = r; e.d = e.d || d; } else { const x = { n: t, y, r: r || 0, l: 0, d }; films.push(x); map.set(t.toLowerCase(), x); }
    }
    const seen = new Set(); const uniq = films.filter(x => !seen.has(K(x)) && seen.add(K(x)));
    if (!uniq.length) return res.status(404).json({ error: 'Aucun film lisible sur ce profil. Utilisez l\'export .zip.' });
    res.setHeader('Cache-Control', 's-maxage=1800');
    res.json({ pseudo: u, films: uniq, wl: wl.map(x => ({ n: x.n, y: x.y })), at: new Date().toISOString().slice(0, 10) });
  } catch (e) { res.status(502).json({ error: String(e.message || e) + '. Utilisez l\'export .zip.' }); }
}
