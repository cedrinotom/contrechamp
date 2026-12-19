#!/usr/bin/env node
// Import de TOUTE la base de films de TMDB dans le « catalogue étendu » de Contrechamp, puis synchronisation quotidienne.
//
//   node import-all.mjs                       → parcourt la liste officielle de tous les films TMDB (export quotidien), du plus
//                                                au moins populaire, et garde chaque long-métrage qui a une affiche et des votes.
//   node import-all.mjs --changes             → synchronisation : applique les modifications publiées par TMDB depuis la dernière fois
//                                                (Changes API) aux films déjà importés, et signale ceux du catalogue détaillé.
//   Options : --min-votes 3  (0 = tous les films, même sans aucun vote)  --min-runtime 40  --max-minutes 330  --out data/cat
//             --keep-unknown (garder les films à durée inconnue)  --revisit (revérifier une fois les films écartés lors des parcours précédents)
//
// Reprise automatique : chaque film vérifié est noté dans <out>/ext/state.json ; relancer la commande continue où elle s'était arrêtée.
// Les films du catalogue détaillé (data/cat/index.json, import-catalog.mjs) ne sont pas dupliqués ici.
// Aucune donnée n'est inventée : seuls les champs fournis par TMDB sont enregistrés.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import readline from 'node:readline'; import { Readable } from 'node:stream';
import { tget, GEN, latin, norm } from './api/_tmdb.js';

const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
const OUT = A.out || 'data/cat'; const DIR = path.join(OUT, 'ext'); fs.mkdirSync(DIR, { recursive: true });
const MIN_VOTES = A['min-votes'] !== undefined ? +A['min-votes'] : 3; const MIN_RT = +(A['min-runtime'] || 40);
const KEEP_UNK = !!A['keep-unknown'];
const MAXMS = (+(A['max-minutes'] || 330)) * 60000; const T0 = Date.now(); const timeUp = () => Date.now() - T0 > MAXMS;
const FILES = (process.env.TMDB_FILES_BASE || 'https://files.tmdb.org').replace(/\/$/, '');
const WORKERS = +(process.env.IMPORT_WORKERS || 12); const CHUNK = 25000;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJ = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
if (!process.env.TMDB_API_KEY) { console.error('TMDB_API_KEY manquante. Ajoutez-la dans les secrets du dépôt GitHub (Settings → Secrets and variables → Actions).'); process.exit(2); }

/* ---------- état ---------- */
const COLS = ['tm', 't', 'fr', 'y', 'rt', 'g', 'co', 'la', 'p', 'v', 'vc', 'pop'];
const ST = readJ(path.join(DIR, 'state.json'), { v: 1, bits: '', stats: { checked: 0, kept: 0, rejected: {} }, changesAt: '', exportDate: '' });
let BITS = Buffer.alloc(1 << 18); if (ST.bits) { const b = Buffer.from(ST.bits, 'base64'); BITS = Buffer.alloc(Math.max(BITS.length, b.length)); b.copy(BITS); }
const has = id => (id >> 3) < BITS.length && (BITS[id >> 3] & (1 << (id & 7))) !== 0;
const mark = id => { if ((id >> 3) >= BITS.length) { const nb = Buffer.alloc(Math.max((id >> 3) + 1, BITS.length * 2)); BITS.copy(nb); BITS = nb; } BITS[id >> 3] |= 1 << (id & 7); };
const unmark = id => { if ((id >> 3) < BITS.length) BITS[id >> 3] &= ~(1 << (id & 7)); };
const ROWS = new Map();
const man = readJ(path.join(DIR, 'manifest.json'), { chunks: [] });
for (const c of man.chunks || []) for (const a of readJ(path.join(DIR, c.f), { rows: [] }).rows) ROWS.set(a[0], a);
const CORE = new Set((readJ(path.join(OUT, 'index.json'), { rows: [], cols: [] }).rows || []).map(a => a[1]));
for (const tm of CORE) ROWS.delete(tm);
const reject = why => { ST.stats.rejected[why] = (ST.stats.rejected[why] || 0) + 1; };

/* ---------- critères : un long-métrage sorti, avec affiche et votes ---------- */
const today = new Date().toISOString().slice(0, 10);
function evaluate(d) {
  if (!d || d.adult) return reject('adulte ou introuvable'), null;
  if (d.video) return reject('vidéo'), null;
  const y = parseInt(String(d.release_date || '').slice(0, 4)) || 0;
  if (d.status && d.status !== 'Released') return reject('pas encore sorti'), null;
  if (d.release_date && d.release_date > today) return reject('pas encore sorti'), null;
  if (!d.poster_path) return reject('sans affiche'), null;
  if ((d.vote_count || 0) < MIN_VOTES) return reject('trop peu de votes'), null;
  const rt = d.runtime || 0;
  if (rt && rt < MIN_RT) return reject('court-métrage'), null;
  if (!rt && !KEEP_UNK && y >= 1930 && (d.vote_count || 0) < 20) return reject('durée inconnue'), null;
  const orig = d.original_title || ''; const fr = d.title || '';
  const t = latin(orig) ? orig : fr || orig;
  const g = [...new Set((d.genres || []).map(x => GEN[x.id]).filter(Boolean))].slice(0, 4).join(',');
  const co = (d.production_countries || []).map(c => c.iso_3166_1).concat(d.origin_country || []).filter((c, i, a) => c && a.indexOf(c) === i).slice(0, 3).join(',');
  return [d.id, t, fr && norm(fr) !== norm(t) ? fr : '', y, rt, g, co, d.original_language || '', d.poster_path, Math.round((d.vote_average || 0) * 10) / 10, d.vote_count || 0, Math.round((d.popularity || 0) * 100) / 100];
}

/* ---------- liste officielle de tous les identifiants de films (export quotidien TMDB) ---------- */
async function exportList() {
  for (let back = 0; back < 4; back++) {
    const d = new Date(Date.now() - (back + 0.3) * 864e5); const mm = String(d.getUTCMonth() + 1).padStart(2, '0'), dd = String(d.getUTCDate()).padStart(2, '0');
    const url = `${FILES}/p/exports/movie_ids_${mm}_${dd}_${d.getUTCFullYear()}.json.gz`;
    const r = await fetch(url).catch(() => null); if (!r || !r.ok) { log('export indisponible :', url); continue; }
    const L = []; const rl = readline.createInterface({ input: Readable.fromWeb(r.body).pipe(zlib.createGunzip()) });
    for await (const line of rl) { if (!line) continue; try { const x = JSON.parse(line); if (!x.adult && !x.video) L.push([x.id, x.popularity || 0]); } catch { } }
    L.sort((a, b) => b[1] - a[1]); ST.exportDate = `${d.getUTCFullYear()}-${mm}-${dd}`; log(`export du ${ST.exportDate} : ${L.length.toLocaleString('fr-FR')} films (hors contenus adultes et vidéos)`);
    return L;
  }
  throw new Error('Export quotidien TMDB introuvable (files.tmdb.org).');
}

/* ---------- écriture : morceaux de 25 000 films par décennie ---------- */
function save() {
  const byDec = new Map(); for (const a of ROWS.values()) { const k = a[3] ? Math.floor(a[3] / 10) * 10 : 0; if (!byDec.has(k)) byDec.set(k, []); byDec.get(k).push(a); }
  const chunks = []; const keep = new Set(['manifest.json', 'state.json']);
  for (const [dec, L] of [...byDec.entries()].sort((a, b) => a[0] - b[0])) { L.sort((a, b) => b[11] - a[11]); for (let i = 0; i * CHUNK < L.length; i++) { const f = `${dec || 'inconnue'}-${i}.json`; writeJ(path.join(DIR, f), { cols: COLS, rows: L.slice(i * CHUNK, (i + 1) * CHUNK) }); chunks.push({ f, dec, n: Math.min(CHUNK, L.length - i * CHUNK) }); keep.add(f); } }
  for (const f of fs.readdirSync(DIR)) if (f.endsWith('.json') && !keep.has(f)) fs.unlinkSync(path.join(DIR, f));
  writeJ(path.join(DIR, 'manifest.json'), { v: 1, at: new Date().toISOString(), total: ROWS.size, core: CORE.size, minVotes: MIN_VOTES, minRuntime: MIN_RT, exportDate: ST.exportDate, changesAt: ST.changesAt, cols: COLS, chunks });
  ST.bits = BITS.toString('base64'); writeJ(path.join(DIR, 'state.json'), ST);
}

/* ---------- parcours complet ---------- */
async function crawl() {
  const L = await exportList();
  // élargissement : les films écartés auparavant sont revérifiés une seule fois avec les nouveaux critères
  const sig = `mv${MIN_VOTES}-rt${MIN_RT}-unk${KEEP_UNK ? 1 : 0}`;
  if (A.revisit && ST.revisit !== sig) { let k = 0; for (const [id] of L) if (has(id) && !ROWS.has(id) && !CORE.has(id)) { unmark(id); k++; } ST.revisit = sig; ST.stats.rejected = {}; log(`élargissement (${sig}) : ${k.toLocaleString('fr-FR')} films écartés seront revérifiés`); save(); }
  const todo = L.filter(([id]) => !has(id) && !CORE.has(id)); let i = 0, n = 0, req = 0;
  ST.stats.total = L.length; log(`à vérifier : ${todo.length.toLocaleString('fr-FR')} films · déjà dans le catalogue étendu : ${ROWS.size.toLocaleString('fr-FR')}`);
  let lastSave = Date.now();
  const worker = async () => {
    while (i < todo.length && !timeUp()) {
      const [id] = todo[i++];
      try { const d = await tget('movie/' + id, {}, { tries: 3 }); req++; if (!d) { reject('indisponible (réessayé au prochain passage)'); continue; } const row = evaluate(d); if (row) { ROWS.set(id, row); ST.stats.kept++; } mark(id); ST.stats.checked++; }
      catch (e) { if (e.fatal) throw e; }
      if (++n % 5000 === 0) log(`${n.toLocaleString('fr-FR')} vérifiés · ${ROWS.size.toLocaleString('fr-FR')} films gardés · ${Math.round(req / ((Date.now() - T0) / 1000))} req/s`);
      if (Date.now() - lastSave > 10 * 60e3) { lastSave = Date.now(); save(); }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));
  return i >= todo.length;
}

/* ---------- synchronisation : modifications publiées par TMDB (14 jours au plus) ---------- */
async function changes() {
  const start = ST.changesAt && (Date.now() - new Date(ST.changesAt).getTime()) < 13 * 864e5 ? ST.changesAt : new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const ids = new Set(); for (let page = 1; page <= 500; page++) { const j = await tget('movie/changes', { start_date: start, end_date: today, page: String(page) }, { lang: '' }); for (const x of j?.results || []) if (!x.adult) ids.add(x.id); if (!j || page >= (j.total_pages || 0)) break; }
  log(`modifications TMDB depuis le ${start} : ${ids.size.toLocaleString('fr-FR')} films`);
  const core = []; let upd = 0, rem = 0, recheck = 0; const L = [...ids]; let i = 0;
  const worker = async () => { while (i < L.length && !timeUp()) { const id = L[i++];
    if (CORE.has(id)) { core.push(id); continue; }
    if (ROWS.has(id)) { const d = await tget('movie/' + id, {}, { tries: 3 }).catch(() => null); const row = d ? evaluate(d) : null; if (row) { ROWS.set(id, row); upd++; } else if (d) { ROWS.delete(id); rem++; } }
    else if (has(id)) { unmark(id); recheck++; } // déjà écarté : il sera revérifié au prochain parcours (une affiche a peut-être été ajoutée)
  } };
  await Promise.all(Array.from({ length: WORKERS }, worker));
  // fiches du catalogue détaillé à actualiser en priorité par import-catalog.mjs
  const prev = readJ(path.join(OUT, 'changed-core.json'), []); writeJ(path.join(OUT, 'changed-core.json'), [...new Set([...prev, ...core])]);
  ST.changesAt = today; log(`synchronisation : ${upd} actualisés, ${rem} retirés, ${recheck} à revérifier, ${core.length} fiches détaillées signalées`);
}

process.on('SIGTERM', () => { log('interruption : enregistrement'); save(); process.exit(0); });
try {
  let done = true;
  if (A.changes) await changes(); else done = await crawl();
  save();
  const S = ST.stats; log(`terminé · catalogue étendu : ${ROWS.size.toLocaleString('fr-FR')} films (+ ${CORE.size.toLocaleString('fr-FR')} fiches détaillées) · ${S.checked.toLocaleString('fr-FR')} vérifiés au total${A.changes ? '' : done ? ' · parcours complet' : ' · arrêt pour limite de temps : relancez pour continuer'}`);
  log('écartés :', JSON.stringify(S.rejected));
  if (!A.changes && !done) process.exitCode = 3; // le workflow relance automatiquement
} catch (e) { save(); console.error('Erreur :', e.message); process.exit(1); }
