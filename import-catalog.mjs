#!/usr/bin/env node
// Import progressif du catalogue Contrechamp depuis TMDB.
//   node import-catalog.mjs --target 10000            → films (long-métrages), objectif 10 000 fiches de niveau C ou plus
//   node import-catalog.mjs --kind tv --target 2000   → séries
//   Options : --max-minutes 300 (arrêt propre avant la limite de l'hébergeur), --refresh-days 45, --out data/cat
// Reprise : l'état est enregistré régulièrement dans <out>/state.json ; relancer la même commande reprend où l'import s'était arrêté.
// Variable obligatoire : TMDB_API_KEY. Aucune donnée n'est inventée : un champ absent chez TMDB reste vide.
import fs from 'node:fs'; import path from 'node:path';
import { tget, fetchMovie, buildMovie, searchMovie, emoEstimate, level, slug, norm, latin, GEN } from './api/_tmdb.js';

const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
const KIND = A.kind === 'tv' ? 'tv' : 'movie';
const TARGET = +(A.target || (KIND === 'tv' ? 2000 : 10000));
const OUT = A.out || 'data/cat';
const MAXMS = (+(A['max-minutes'] || 300)) * 60000;
const REFRESH_DAYS = +(A['refresh-days'] || 45);
const SURPLUS = 1.35;
const T0 = Date.now(); let REQ = 0;
const P = KIND === 'tv' ? 'tv-' : '';
const f = n => path.join(OUT, n);
fs.mkdirSync(path.join(OUT, P + 'd'), { recursive: true });
const readJ = (n, d) => { try { return JSON.parse(fs.readFileSync(f(n), 'utf8')); } catch { return d; } };
const writeJ = (n, v) => { const tmp = f(n) + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v)); fs.renameSync(tmp, f(n)); };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
if (!process.env.TMDB_API_KEY) { console.error('TMDB_API_KEY manquante. Ajoutez-la dans les secrets du dépôt GitHub (Settings → Secrets and variables → Actions).'); process.exit(2); }

/* ---------- état (reprise) ---------- */
const COLS = ['id', 'tm', 't', 'fr', 'o', 'y', 'k', 'rt', 'g', 'co', 'la', 'd', 'c', 'p', 'b', 'pop', 'v', 'vc', 'lvl', 'e', 'm'];
const ST = readJ(P + 'state.json', { v: 1, kind: KIND, cand: {}, order: [], buckets: {}, done: {}, fail: {}, legacy: {}, phase: 'legacy' });
const ROWS = new Map(); const DET = new Map();
for (const r of readJ(P + 'index.json', { rows: [] }).rows.map(unpack)) ROWS.set(r.tm, r);
for (let s = 0; s < 256; s++) for (const x of readJ(`${P}d/${hex(s)}.json`, [])) DET.set(x.tm, x);
const SHORTS = new Map(readJ(P + 'shorts.json', []).map(r => [r.tm, r])); const ANN = new Map(readJ(P + 'announced.json', []).map(r => [r.tm, r]));
function hex(n) { return n.toString(16).padStart(2, '0'); }
function pack(r) { return COLS.map(k => Array.isArray(r[k]) ? r[k].join(k === 'd' || k === 'c' ? '|' : ',') : r[k]); }
function unpack(a) { const r = Object.fromEntries(COLS.map((k, i) => [k, a[i]])); for (const k of ['g', 'co']) r[k] = r[k] ? String(r[k]).split(',') : []; for (const k of ['d', 'c']) r[k] = r[k] ? String(r[k]).split('|') : []; return r; }
const timeUp = () => Date.now() - T0 > MAXMS;

/* ---------- plan d'échantillonnage : époques × régions × genres × notoriété ---------- */
const DEC = KIND === 'tv'
  ? [['1950-01-01', '1979-12-31', 120], ['1980-01-01', '1989-12-31', 140], ['1990-01-01', '1999-12-31', 240], ['2000-01-01', '2009-12-31', 380], ['2010-01-01', '2019-12-31', 620], ['2020-01-01', '2026-12-31', 500]]
  : [['1895-01-01', '1929-12-31', 250], ['1930-01-01', '1939-12-31', 350], ['1940-01-01', '1949-12-31', 450], ['1950-01-01', '1959-12-31', 650], ['1960-01-01', '1969-12-31', 850], ['1970-01-01', '1979-12-31', 950], ['1980-01-01', '1989-12-31', 1050], ['1990-01-01', '1999-12-31', 1250], ['2000-01-01', '2009-12-31', 1500], ['2010-01-01', '2019-12-31', 1600], ['2020-01-01', '2026-12-31', 1100]];
const REG = [['US', .30], ['FR', .11], ['GB', .06], ['IT', .05], ['ES', .025], ['DE', .03], ['BE', .01], ['PL|CZ|HU|RO|SU|RU|UA|RS|YU|BG|SK|GE|AM', .035], ['SE|DK|NO|FI|IS', .03], ['JP', .065], ['KR', .035], ['CN', .015], ['HK', .02], ['TW', .01], ['IN', .03], ['IR', .015], ['TR|IL|LB|EG|PS|SA|AE|JO|IQ|SY|TN|MA|DZ', .015], ['MX|AR|BR|CL|CO|CU|PE|UY|VE', .04], ['SN|ML|NG|ZA|BF|CM|ET|KE|MR|TD|CI|GH|CD|BJ|NE|RW', .015], ['AU|NZ', .02], ['CA', .02], ['', .05]];
function plan() {
  const B = []; const today = new Date().toISOString().slice(0, 10);
  for (const [a, b, q] of DEC) {
    const old = a < '1970'; const end = b > today ? today : b;
    for (const [co, w] of REG) {
      if (co === 'KR' && a < '1960') continue;
      const quota = Math.ceil(q * w * SURPLUS * (ST.boost || 1)); if (quota < 3) continue;
      const vmin = Math.round((old ? 40 : a < '2000' ? 70 : 110) * (co === 'US' || co === '' ? 1 : .45));
      B.push({ key: `${a.slice(0, 4)}-${co || 'monde'}`, quota, params: { [KIND === 'tv' ? 'first_air_date.gte' : 'primary_release_date.gte']: a, [KIND === 'tv' ? 'first_air_date.lte' : 'primary_release_date.lte']: end, ...(co ? { with_origin_country: co } : {}), sort_by: 'vote_count.desc', 'vote_count.gte': String(Math.max(KIND === 'tv' ? 20 : 15, vmin)), ...(KIND === 'movie' && a >= '1930' ? { 'with_runtime.gte': '60' } : {}) } });
    }
    // pépites : bien notées mais peu votées
    B.push({ key: `${a.slice(0, 4)}-pepites`, quota: Math.ceil(q * .08 * SURPLUS * (ST.boost || 1)), params: { [KIND === 'tv' ? 'first_air_date.gte' : 'primary_release_date.gte']: a, [KIND === 'tv' ? 'first_air_date.lte' : 'primary_release_date.lte']: end, sort_by: 'vote_average.desc', 'vote_count.gte': '40', 'vote_count.lte': '900', 'vote_average.gte': '7.2', ...(KIND === 'movie' ? { 'with_runtime.gte': '60' } : {}) } });
    if (KIND === 'movie') for (const [gid, w] of [[16, .04], [99, .03]]) B.push({ key: `${a.slice(0, 4)}-g${gid}`, quota: Math.ceil(q * w * SURPLUS * (ST.boost || 1)), params: { 'primary_release_date.gte': a, 'primary_release_date.lte': end, with_genres: String(gid), sort_by: 'vote_count.desc', 'vote_count.gte': '25', 'with_runtime.gte': '60' } });
  }
  return B;
}

/* ---------- phase 1 : films historiques de Contrechamp (identifiants conservés pour les données des utilisateurs) ---------- */
async function phaseLegacy() {
  if (KIND !== 'movie' && KIND !== 'tv') return;
  const lines = fs.readFileSync('catalog.csv', 'utf8').trim().split('\n').slice(1);
  let n = 0;
  for (const l of lines) {
    const [t, fr, o, y, d, c, g, co, k] = l.split('|'); const id = slug(t) + '-' + y;
    if (ST.legacy[id] !== undefined) continue; if ((k === 's') !== (KIND === 'tv')) continue;
    if (timeUp()) return false;
    let hit = null;
    if (KIND === 'tv') { const s = await tget('search/tv', { query: t, first_air_date_year: y }); REQ++; hit = s?.results?.[0] || (await tget('search/tv', { query: t }))?.results?.[0] || null; REQ++; }
    else { hit = await searchMovie(t, +y); REQ += 2; }
    ST.legacy[id] = hit ? hit.id : 0;
    if (hit) { ST.cand[hit.id] = ST.cand[hit.id] || { b: 'legacy', legacy: id, lt: t, pr: 0 }; if (!ST.order.includes(hit.id)) ST.order.unshift(hit.id); }
    if (++n % 50 === 0) { save(); log(`historique : ${n} résolus`); }
  }
  return true;
}
/* ---------- phase 2 : candidats ---------- */
async function phaseDiscover() {
  const B = plan(); const need = Math.ceil(TARGET * SURPLUS);
  for (const b of B) {
    const S = ST.buckets[b.key] = ST.buckets[b.key] || { got: 0, page: 0, end: false };
    while (!S.end && S.got < b.quota) {
      if (timeUp()) return false;
      const j = await tget('discover/' + KIND, { ...b.params, include_adult: 'false', page: String(S.page + 1) }); REQ++;
      S.page++; const res = j?.results || [];
      if (!res.length || S.page >= (j?.total_pages || 0) || S.page >= 40) S.end = true;
      for (const x of res) { if (ST.cand[x.id]) continue; ST.cand[x.id] = { b: b.key, pr: S.got }; S.got++; }
    }
  }
  // ordre d'enrichissement : historique d'abord, puis tirage alterné entre seaux pour garder l'équilibre si l'import s'arrête en cours de route
  const byB = {}; for (const [id, c] of Object.entries(ST.cand)) if (c.b !== 'legacy') (byB[c.b] = byB[c.b] || []).push([+id, c.pr]);
  Object.values(byB).forEach(a => a.sort((x, y) => x[1] - y[1]));
  const keys = Object.keys(byB); const seq = ST.order.filter(id => ST.cand[id]?.b === 'legacy');
  for (let i = 0; seq.length < Object.keys(ST.cand).length; i++) { let any = false; for (const k of keys) { const e = byB[k][i]; if (e) { seq.push(e[0]); any = true; } } if (!any) break; }
  ST.order = seq; log(`candidats : ${seq.length} (objectif ${need})`);
  return true;
}
/* ---------- phase 3 : fiches détaillées ---------- */
const EDITORIAL = new Set(fs.existsSync('meta.csv') ? fs.readFileSync('catalog.csv', 'utf8').trim().split('\n').slice(1).map(l => { const p = l.split('|'); return slug(p[0]) + '-' + p[3]; }) : []);
let NC = -1; const countC = () => NC >= 0 ? NC : (NC = [...ROWS.values()].filter(r => r.lvl === 'C' || r.lvl === 'D').length);
const isC = r => r && (r.lvl === 'C' || r.lvl === 'D');
const IDS = new Map(); for (const r of ROWS.values()) IDS.set(r.id, r.tm);
async function phaseDetails() {
  let n = 0;
  for (const id of ST.order) {
    if (ST.done[id] || ST.fail[id] >= 3) continue;
    if (countC() >= TARGET && ST.cand[id]?.b !== 'legacy') break;
    if (timeUp()) return false;
    const c = ST.cand[id] || {};
    try {
      const d = KIND === 'tv' ? await tget('tv/' + id, { append_to_response: 'credits,keywords,images,videos,watch/providers,external_ids,recommendations,translations,alternative_titles', include_image_language: 'null,fr,en', include_video_language: 'fr,en' }) : await fetchMovie(id);
      REQ++;
      if (!d) { ST.fail[id] = (ST.fail[id] || 0) + 1; continue; }
      const B = KIND === 'tv' ? buildTV(d, c) : buildMovie(d, { legacyId: c.legacy || null, legacyT: c.lt || null, editorial: !!(c.legacy && EDITORIAL.has(c.legacy)) });
      if (B.shortFilm) { SHORTS.set(id, B.row); ST.done[id] = 'short'; continue; }
      if (B.announced) { ANN.set(id, B.row); ST.done[id] = 'announced'; continue; }
      // déduplication : même identifiant d'affichage → on suffixe par l'identifiant TMDB (sauf identifiants historiques)
      const clash = IDS.has(B.row.id) && IDS.get(B.row.id) !== id;
      if (clash) { B.row.id = B.row.id + '-' + id; B.detail.id = B.row.id; }
      B.row.at = B.detail.at = new Date().toISOString().slice(0, 10);
      countC(); if (isC(ROWS.get(id))) NC--; if (isC(B.row)) NC++;
      ROWS.set(id, B.row); DET.set(id, B.detail); IDS.set(B.row.id, id); ST.done[id] = B.row.lvl;
    } catch (e) { if (e.fatal) throw e; ST.fail[id] = (ST.fail[id] || 0) + 1; }
    if (++n % 200 === 0) { save(); log(`fiches : ${ROWS.size} (niveau C+ : ${countC()}) · requêtes ${REQ}`); }
  }
  return true;
}
/* ---------- phase 4 : actualisation des fiches anciennes (disponibilités, notes) ---------- */
async function phaseRefresh() {
  const lim = Date.now() - REFRESH_DAYS * 864e5; let n = 0;
  // d'abord les fiches que TMDB a modifiées (liste préparée par import-all.mjs --changes), puis les plus anciennes
  const changed = new Set(KIND === 'movie' ? readJ('changed-core.json', []) : []);
  const order = [...[...DET.entries()].filter(([id]) => changed.has(id)), ...[...DET.entries()].filter(([id]) => !changed.has(id))];
  for (const [id, x] of order) {
    if (timeUp()) return false;
    if (!changed.has(id) && new Date(x.at || 0).getTime() > lim) continue; changed.delete(id);
    const d = KIND === 'tv' ? await tget('tv/' + id, { append_to_response: 'credits,keywords,images,videos,watch/providers,external_ids,recommendations,translations,alternative_titles' }) : await fetchMovie(id); REQ++;
    if (!d) continue; const c = ST.cand[id] || {}; const old = ROWS.get(id);
    const B = KIND === 'tv' ? buildTV(d, c) : buildMovie(d, { legacyId: old?.id || c.legacy, legacyT: c.lt || null, editorial: !!(c.legacy && EDITORIAL.has(c.legacy)) });
    B.row.id = old?.id || B.row.id; B.detail.id = B.row.id; B.row.at = B.detail.at = new Date().toISOString().slice(0, 10);
    countC(); if (isC(old)) NC--; if (isC(B.row)) NC++; ROWS.set(id, B.row); DET.set(id, B.detail); if (++n % 200 === 0) { save(); if (KIND === 'movie') writeJ('changed-core.json', [...changed]); }
  }
  if (KIND === 'movie') writeJ('changed-core.json', [...changed]);
  return true;
}
function buildTV(d, c) {
  const orig = d.original_name || ''; const fr = d.name || ''; const tr = d.translations?.translations || [];
  const en = tr.find(x => x.iso_639_1 === 'en')?.data?.name || '';
  const t = c.lt || (latin(orig) ? orig : (en || fr || orig)); const y = parseInt(String(d.first_air_date || '').slice(0, 4)) || 0;
  const g = [...new Set((d.genres || []).map(x => GEN[x.id]).filter(Boolean))].slice(0, 4);
  const cast = (d.credits?.cast || []).slice().sort((a, b) => a.order - b.order); const kw = (d.keywords?.results || []).map(k => k.name);
  const ov = (d.overview || '').trim(); const ovEn = tr.find(x => x.iso_639_1 === 'en')?.data?.overview || '';
  const imgs = d.images?.backdrops || []; const clean = imgs.filter(x => !x.iso_639_1);
  const vid = (d.videos?.results || []).filter(v => v.site === 'YouTube' && /Trailer|Teaser/.test(v.type))[0];
  const P = d['watch/providers']?.results?.FR || null; const emo = emoEstimate(g, kw);
  const row = { id: c.legacy || (slug(t) + '-' + y), tm: d.id, t, fr: fr && norm(fr) !== norm(t) ? fr : '', o: orig !== t && orig !== fr ? orig : '', y, k: 's', rt: (d.episode_run_time || [])[0] || 0, g, co: (d.origin_country || []).slice(0, 3), la: d.original_language || '', d: (d.created_by || []).map(x => x.name), c: cast.slice(0, 4).map(x => x.name), p: d.poster_path || '', b: d.backdrop_path || '', pop: Math.round((d.popularity || 0) * 10) / 10, v: Math.round((d.vote_average || 0) * 10) / 10, vc: d.vote_count || 0, e: emo.e, m: emo.m, ns: d.number_of_seasons || 0 };
  const detail = { tm: d.id, id: row.id, imdb: d.external_ids?.imdb_id || null, ov, ovl: ov ? 'fr' : (ovEn ? 'en' : ''), oven: ov ? '' : ovEn, tag: d.tagline || '', b: d.backdrop_path || '', gal: (clean.length >= 3 ? clean : imgs).slice(0, 8).map(x => x.file_path), d: (d.created_by || []).map(x => [x.id, x.name]), c: cast.slice(0, 15).map(x => [x.id, x.name, x.character || '', x.profile_path || '']), crew: { sc: [], ph: [], mu: [], ed: [], pr: [] }, dph: (d.created_by || []).map(x => x.profile_path || ''), kw: kw.slice(0, 20), alt: (d.alternative_titles?.results || []).map(a => a.title).slice(0, 8), col: null, prod: (d.production_companies || []).map(x => x.name).slice(0, 4), budget: 0, revenue: 0, rel: d.first_air_date || '', cert: '', status: d.status || '', tr: vid?.key || '', prov: P ? { at: new Date().toISOString().slice(0, 10), link: P.link || null, sub: (P.flatrate || []).map(p => [p.provider_name, p.logo_path]), free: [...(P.free || []), ...(P.ads || [])].map(p => [p.provider_name, p.logo_path]), rent: [...(P.rent || []), ...(P.buy || [])].map(p => [p.provider_name, p.logo_path]) } : null, rec: (d.recommendations?.results || []).slice(0, 12).map(r => r.id), seasons: (d.seasons || []).filter(s => s.season_number > 0).map(s => [s.season_number, s.episode_count, s.air_date || '']) };
  if (!row.rt && row.y < 1930) row.rt = 0;
  const lvl = level({ ...row, rt: row.rt || (row.ns ? 1 : 0) }, detail, !!c.legacy); row.lvl = detail.lvl = lvl;
  return { row, detail, shortFilm: false, announced: false };
}
/* ---------- écriture des fichiers publiés ---------- */
function save(final) {
  const rows = [...ROWS.values()].sort((a, b) => b.pop - a.pop);
  writeJ(P + 'index.json', { v: 2, at: new Date().toISOString(), kind: KIND, cols: COLS, rows: rows.map(pack) });
  const shards = Array.from({ length: 256 }, () => []); for (const x of DET.values()) shards[x.tm % 256].push(x);
  shards.forEach((a, i) => writeJ(`${P}d/${hex(i)}.json`, a));
  writeJ(P + 'state.json', ST); writeJ(P + 'shorts.json', [...SHORTS.values()]); writeJ(P + 'announced.json', [...ANN.values()]);
  if (!final) return;
  // index plein texte pour la recherche serveur (synopsis, mots-clés, titres, interprètes)
  writeJ(P + 'text.json', rows.map(r => { const x = DET.get(r.tm) || {}; return [r.tm, norm([r.t, r.fr, r.o, ...(x.alt || []), x.tag, x.ov || x.oven, ...(x.kw || []), ...r.c, ...r.d].filter(Boolean).join(' '))]; }));
  // index des personnes présentes dans le catalogue
  const PP = new Map(); const add = (id, n, ph, role) => { if (!id) return; const p = PP.get(id) || [id, n, ph || '', '', 0]; if (ph && !p[2]) p[2] = ph; if (!p[3].includes(role)) p[3] += role; p[4]++; PP.set(id, p); };
  for (const x of DET.values()) { (x.d || []).forEach(([id, n], i) => add(id, n, x.dph?.[i], 'R')); (x.c || []).slice(0, 8).forEach(([id, n, , ph]) => add(id, n, ph, 'A')); (x.crew?.sc || []).forEach(([id, n]) => add(id, n, '', 'S')); (x.crew?.ph || []).forEach(([id, n]) => add(id, n, '', 'P')); (x.crew?.mu || []).forEach(([id, n]) => add(id, n, '', 'M')); }
  writeJ(P + 'people.json', [...PP.values()].filter(p => p[4] >= 2 || /R/.test(p[3])).sort((a, b) => b[4] - a[4]));
  // disponibilités par abonnement ou gratuites en France (instantané daté), pour filtrer par plateforme côté serveur
  writeJ(P + 'prov.json', Object.fromEntries([...DET.values()].filter(x => x.prov && (x.prov.sub.length || x.prov.free.length)).map(x => [x.tm, [...x.prov.sub, ...x.prov.free].map(p => p[0]).join('|')])));
  writeJ(P + 'report.json', report(rows));
}
function report(rows) {
  const by = (fn) => rows.reduce((m, r) => { const k = fn(r); m[k] = (m[k] || 0) + 1; return m; }, {});
  const C = rows.filter(r => r.lvl === 'C' || r.lvl === 'D');
  return { at: new Date().toISOString(), kind: KIND, target: TARGET, distinct: new Set(rows.map(r => r.tm)).size, levels: by(r => r.lvl || 'A'), detailedCplus: C.length, reached: C.length >= TARGET,
    byDecade: Object.fromEntries(Object.entries(by(r => r.y < 1930 ? 'muet' : Math.floor(r.y / 10) * 10 + 's')).sort()), byCountry: Object.fromEntries(Object.entries(by(r => r.co[0] || '?')).sort((a, b) => b[1] - a[1]).slice(0, 40)), byGenre: by(r => r.g[0] || '?'),
    legacy: { total: Object.keys(ST.legacy).length, resolved: Object.values(ST.legacy).filter(Boolean).length, unresolved: Object.entries(ST.legacy).filter(([, v]) => !v).map(([k]) => k) },
    shorts: SHORTS.size, announced: ANN.size, failures: Object.keys(ST.fail).length, candidates: Object.keys(ST.cand).length, requestsThisRun: REQ, minutes: Math.round((Date.now() - T0) / 6000) / 10 };
}

/* ---------- déroulé ---------- */
process.on('SIGTERM', () => { log('interruption demandée : enregistrement'); save(true); process.exit(0); });
try {
  log(`import ${KIND} · objectif ${TARGET} fiches de niveau C+ · déjà ${ROWS.size} fiches, ${countC()} de niveau C+`);
  let ok = true;
  if (ST.phase === 'legacy') { ok = await phaseLegacy(); if (ok) ST.phase = 'discover'; save(); }
  if (ok && ST.phase === 'discover') { ok = await phaseDiscover(); if (ok) ST.phase = 'details'; save(); }
  if (ok && ST.phase === 'details') { ok = await phaseDetails(); if (ok && countC() >= TARGET) ST.phase = 'refresh'; else if (ok) { log('candidats épuisés avant l\'objectif : nouveau tirage plus large'); ST.phase = 'discover'; ST.boost = (ST.boost || 1) * 1.5; save(); } }
  for (let round = 0; ok && ST.phase === 'discover' && round < 5; round++) {
    const before = Object.keys(ST.cand).length; ok = await phaseDiscover(); if (!ok) break;
    if (Object.keys(ST.cand).length === before) { log('plus aucun nouveau candidat disponible avec ces critères'); ST.phase = 'details'; break; }
    ST.phase = 'details'; ok = await phaseDetails(); if (!ok) break;
    if (countC() >= TARGET) { ST.phase = 'refresh'; break; } ST.phase = 'discover'; ST.boost = (ST.boost || 1) * 1.5; save();
  }
  if (ok && ST.phase === 'refresh') ok = await phaseRefresh();
  save(true);
  const R = readJ(P + 'report.json', {});
  log(`terminé · ${R.distinct} fiches distinctes · niveau C+ : ${R.detailedCplus} / ${TARGET} · ${REQ} requêtes · ${R.minutes} min${ok ? '' : ' · arrêt pour limite de temps : relancez pour reprendre'}`);
} catch (e) { save(true); console.error('Erreur :', e.message); process.exit(1); }
