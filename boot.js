/* Contrechamp — démarrage */
{
  S.tmode = ls.get('tmode', 'vo');
  const tb = $('#tmode');
  const setT = () => { tb.textContent = S.tmode === 'vo' ? 'VO' : 'FR'; tb.setAttribute('aria-label', S.tmode === 'vo' ? 'Titres en version originale. Passer en français' : 'Titres en français. Passer en version originale'); };
  setT();
  tb.onclick = () => { S.tmode = S.tmode === 'vo' ? 'fr' : 'vo'; ls.set('tmode', S.tmode); setT(); toast(S.tmode === 'vo' ? 'Titres en VO. Touchez un titre pour le traduire.' : 'Titres en français. Touchez un titre pour la VO.'); $$('.tt').forEach(el => { const f = S.byId.get(el.dataset.tt); if (!f) return; const o = titleOpts(f); const i = S.tmode === 'fr' && f.fr ? Math.max(0, o.indexOf(f.fr)) : 0; el.dataset.i = i; el.textContent = o[i]; }); };

  const loadText = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.text(); };
  Promise.all([loadText('catalog.csv'), loadText('content.json'), loadText('meta.csv'), loadText('jeux.json')]).then(([cat, con, meta, jeux]) => {
    parseCatalog(cat); S.content = JSON.parse(con); loadMeta(meta); loadJeux(JSON.parse(jeux)); buildUnivers();
    S.state = Object.assign(S.state, ls.get('state', {}));
    const loc = ls.get('me', null); if (loc) { try { S.me = indexProfile(unpackProfile(loc.meta, loc.chunks)); } catch { } }
    for (const [k, v] of Object.entries(ls.get('extra', {}))) addFilm({ ...v, src: 'ai' });
    if (window.siteStatus) window.siteStatus.then(st => { S.tmdbOK = !!st.tmdb; if (current === 'jouer') rerender(); }).catch(() => { });
    route();
    catalogIdle(); document.addEventListener('catalog', () => { if (current === 'explorer' && $('#xgrid')) drawExplore(true); });
    initCaps();
  }).catch(e => { console.error(e); V.innerHTML = '<div class="view wrap pt"><h1 class="t-col">Contrechamp</h1><p class="mut">Le catalogue n\'a pas pu être chargé. Rechargez la page.</p></div>'; });
}
