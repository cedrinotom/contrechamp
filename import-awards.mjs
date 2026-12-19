#!/usr/bin/env node
/* Contrechamp — palmarès des films et des personnes, d'après Wikidata (données libres, CC0).
   Lancé par le workflow GitHub (ou à la main : node import-awards.mjs). Aucune clé nécessaire.
   Produit data/cat/x/awards.json :
     { at, fam: {code: nom}, f: { tmFilm: [[fam, catégorie, année, gagné?1:0], …] }, p: { tmPersonne: [[fam, catégorie, année, gagné, tmFilm|0], …] } }
   Les films et personnes sont reliés par leurs numéros TMDB inscrits dans Wikidata (P4947 film, P4985 personne).
   Seules les récompenses réellement enregistrées dans Wikidata sont reprises ; rien n'est complété à la main. */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.argv[2] || '.', 'data/cat/x');
const UA = 'Contrechamp/1.0 (https://contrechamp-t8x9.vercel.app; awards import)';
const EP = 'https://query.wikidata.org/sparql';
// familles de récompenses : « groupe » = cérémonie dont chaque catégorie est une instance ; « unique » = un seul prix
const FAMS = [
  { code: 'oscar', nom: 'Oscars', group: 'Academy Awards' },
  { code: 'bafta', nom: 'BAFTA', group: 'British Academy Film Awards' },
  { code: 'cesar', nom: 'César', group: 'César Awards' },
  { code: 'globe', nom: 'Golden Globes', group: 'Golden Globe Awards' },
  { code: 'cannes', nom: 'Festival de Cannes', single: ["Palme d'Or", 'Grand Prix (Cannes Film Festival)', 'Jury Prize (Cannes Film Festival)', 'Cannes Film Festival Award for Best Director', 'Cannes Film Festival Award for Best Actor', 'Cannes Film Festival Award for Best Actress', 'Cannes Film Festival Award for Best Screenplay'] },
  { code: 'venise', nom: 'Mostra de Venise', single: ['Golden Lion', 'Grand Jury Prize (Venice Film Festival)', 'Silver Lion', 'Volpi Cup for Best Actor', 'Volpi Cup for Best Actress'] },
  { code: 'berlin', nom: 'Berlinale', single: ['Golden Bear', 'Silver Bear Grand Jury Prize', 'Silver Bear for Best Director'] }
];

const sleep = ms => new Promise(r => setTimeout(r, process.env.FAST ? 0 : ms));
async function sparql(q, tries = 4) {
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(EP, { method: 'POST', headers: { 'user-agent': UA, accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) });
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * (k + 1)); continue; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).results.bindings;
    } catch (e) { if (k === tries - 1) throw e; await sleep(4000 * (k + 1)); }
  }
  return [];
}
const lit = s => '"' + String(s).replace(/"/g, '\\"') + '"@en';
const qid = u => String(u || '').split('/').pop();
const yr = v => v ? +String(v).slice(0, 4) || 0 : 0;

async function awardItems(F) {
  // trouve les catégories de récompense de la famille, avec leur nom en français (sinon en anglais)
  if (F.group) {
    const fam = await sparql(`SELECT ?f (COUNT(?a) AS ?n) WHERE { ?f rdfs:label ${lit(F.group)} . ?a wdt:P31 ?f } GROUP BY ?f ORDER BY DESC(?n) LIMIT 1`);
    const f = qid(fam[0]?.f?.value); if (!f) return [];
    const L = await sparql(`SELECT ?a ?fr ?en WHERE { ?a wdt:P31 wd:${f} . OPTIONAL { ?a rdfs:label ?fr FILTER(lang(?fr)="fr") } OPTIONAL { ?a rdfs:label ?en FILTER(lang(?en)="en") } }`);
    return L.map(b => ({ q: qid(b.a.value), l: b.fr?.value || b.en?.value || '' }));
  }
  const out = [];
  for (const name of F.single) {
    // parmi les éléments qui portent ce nom, celui qui a été le plus souvent décerné
    const L = await sparql(`SELECT ?a (SAMPLE(?fr0) AS ?fr) (COUNT(?x) AS ?n) WHERE { ?a rdfs:label ${lit(name)} . ?x wdt:P166 ?a . OPTIONAL { ?a rdfs:label ?fr0 FILTER(lang(?fr0)="fr") } } GROUP BY ?a ORDER BY DESC(?n) LIMIT 1`);
    if (L[0]) out.push({ q: qid(L[0].a.value), l: L[0].fr?.value || name });
    await sleep(300);
  }
  return out;
}
async function winners(items, prop, idProp, extraFor) {
  // prop : P166 (reçu) ou P1411 (nommé) ; idProp : P4947 (film TMDB) ou P4985 (personne TMDB)
  const rows = [];
  for (let i = 0; i < items.length; i += 40) {
    const vals = items.slice(i, i + 40).map(x => 'wd:' + x.q).join(' ');
    const L = await sparql(`SELECT ?id ?a ?t ?for WHERE { VALUES ?a { ${vals} } ?x p:${prop} ?st . ?st ps:${prop} ?a . ?x wdt:${idProp} ?id . OPTIONAL { ?st pq:P585 ?t } ${extraFor ? 'OPTIONAL { ?st pq:P1686 ?w . ?w wdt:P4947 ?for }' : ''} }`);
    rows.push(...L); await sleep(600);
  }
  return rows;
}

const res = { at: new Date().toISOString(), fam: Object.fromEntries(FAMS.map(F => [F.code, F.nom])), f: {}, p: {} };
let total = 0;
for (const F of FAMS) {
  try {
    const items = await awardItems(F); if (!items.length) { console.log(`${F.nom} : aucune catégorie trouvée`); continue; }
    const lab = new Map(items.map(x => [x.q, x.l]));
    for (const [prop, won] of [['P166', 1], ['P1411', 0]]) {
      for (const [idProp, key] of [['P4947', 'f'], ['P4985', 'p']]) {
        const L = await winners(items, prop, idProp, key === 'p');
        for (const b of L) {
          const id = String(b.id.value).replace(/\D/g, ''); if (!id) continue;
          const e = [F.code, lab.get(qid(b.a.value)) || '', yr(b.t?.value), won]; if (key === 'p') e.push(+String(b.for?.value || '').replace(/\D/g, '') || 0);
          const arr = res[key][id] || (res[key][id] = []);
          // une victoire remplace la nomination de la même catégorie la même année
          const same = arr.findIndex(x => x[0] === e[0] && x[1] === e[1] && x[2] === e[2] && (key === 'f' || x[4] === e[4]));
          if (same >= 0) { if (won) arr[same] = e; continue; }
          arr.push(e); total++;
        }
      }
    }
    console.log(`${F.nom} : ${items.length} catégories`);
  } catch (e) { console.log(`${F.nom} : interrompu (${e.message})`); }
}
for (const key of ['f', 'p']) for (const id in res[key]) res[key][id].sort((a, b) => b[3] - a[3] || (b[2] || 0) - (a[2] || 0));
if (total) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'awards.json'), JSON.stringify(res));
  console.log(`Palmarès : ${Object.keys(res.f).length} films et ${Object.keys(res.p).length} personnes, ${total} lignes.`);
} else console.log('Palmarès : rien récupéré, le fichier précédent est conservé.');
