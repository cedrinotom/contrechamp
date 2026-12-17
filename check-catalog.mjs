#!/usr/bin/env node
// Contrôle du catalogue : recompte les fiches par niveau à partir des fichiers publiés, sans faire confiance aux compteurs de l'import.
//   node check-catalog.mjs                 → films
//   node check-catalog.mjs --kind tv       → séries
//   node check-catalog.mjs --expect 10000  → code de sortie 1 si moins de 10 000 fiches de niveau C ou plus
import fs from 'node:fs'; import path from 'node:path';
import { level } from './api/_tmdb.js';
const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
const OUT = A.out || 'data/cat'; const P = A.kind === 'tv' ? 'tv-' : '';
const idx = JSON.parse(fs.readFileSync(path.join(OUT, P + 'index.json'), 'utf8'));
const rows = idx.rows.map(a => Object.fromEntries(idx.cols.map((k, i) => [k, a[i]]))).map(r => ({ ...r, g: r.g ? r.g.split(',') : [], co: r.co ? r.co.split(',') : [], d: r.d ? r.d.split('|') : [], c: r.c ? r.c.split('|') : [] }));
const det = new Map(); for (const f of fs.readdirSync(path.join(OUT, P + 'd'))) for (const x of JSON.parse(fs.readFileSync(path.join(OUT, P + 'd', f), 'utf8'))) det.set(x.tm, x);
const lv = { A: 0, B: 0, C: 0, D: 0 }; const issues = { sansDetail: 0, niveauIncoherent: 0, doublonsId: 0, doublonsImdb: 0, sansSynopsisFr: 0, sansAffiche: 0, sansRealisation: 0, horsLongMetrage: 0 };
const ids = new Set(), imdb = new Set(), tms = new Set();
for (const r of rows) {
  if (tms.has(r.tm)) continue; tms.add(r.tm);
  if (ids.has(r.id)) issues.doublonsId++; ids.add(r.id);
  const x = det.get(r.tm); if (!x) { issues.sansDetail++; continue; }
  if (x.imdb) { if (imdb.has(x.imdb)) issues.doublonsImdb++; imdb.add(x.imdb); }
  const L = level(r, x, r.lvl === 'D'); if (L !== r.lvl) issues.niveauIncoherent++;
  lv[L || 'A']++;
  if (x.ovl !== 'fr') issues.sansSynopsisFr++; if (!r.p) issues.sansAffiche++; if (!r.d.length) issues.sansRealisation++; if (r.k !== 's' && r.rt && r.rt < 60 && r.y >= 1930) issues.horsLongMetrage++;
}
const C = lv.C + lv.D;
console.log(`Catalogue ${P ? 'séries' : 'films'} · ${tms.size} œuvres distinctes (TMDB)`);
console.log(`  Niveau A (identifié seulement) : ${lv.A}\n  Niveau B (essentiel)           : ${lv.B}\n  Niveau C (détaillé)            : ${lv.C}\n  Niveau D (éditorialisé)        : ${lv.D}\n  → Fiches détaillées (C + D)    : ${C}`);
console.log('Contrôles :', JSON.stringify(issues));
// catalogue étendu (toute la base TMDB) : recompte, doublons, chevauchement avec les fiches détaillées
const EXT = path.join(OUT, 'ext', 'manifest.json');
if (!P && fs.existsSync(EXT)) {
  const m = JSON.parse(fs.readFileSync(EXT, 'utf8')); const ids = []; for (const c of m.chunks) for (const a of JSON.parse(fs.readFileSync(path.join(OUT, 'ext', c.f), 'utf8')).rows) ids.push(a[0]);
  const set = new Set(ids); const overlap = [...set].filter(tm => tms.has(tm)).length;
  console.log(`Catalogue étendu · ${set.size.toLocaleString('fr-FR')} films (doublons : ${ids.length - set.size}, déjà en fiche détaillée : ${overlap}) · export TMDB du ${m.exportDate || '?'} · synchronisé le ${m.changesAt || 'jamais'}`);
  console.log(`  → Total consultable dans Découvrir : ${(set.size + tms.size).toLocaleString('fr-FR')} films`);
  if (ids.length !== set.size || overlap) process.exitCode = 1;
}
if (A.expect && C < +A.expect) { console.log(`Objectif non atteint : ${C} / ${A.expect}`); process.exit(1); }
