#!/usr/bin/env node
/* Contrechamp — fichiers annexes fabriqués à partir de la base importée (data/cat).
   Lancé par le workflow GitHub après chaque import, ou à la main : node build-extras.mjs
   Rien n'est inventé : tout vient des fiches TMDB déjà importées et des traductions de etiquettes.tsv.

   Produit dans data/cat/x/ :
   - tags.json : le vocabulaire de la Soirée (mots-clés TMDB traduits, rangés par familles, et groupes « Sensibilités »)
   - ft.json   : pour chaque fiche détaillée, la liste de ses étiquettes (et sa classification d'âge quand TMDB la donne) */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] || '.';
const CAT = path.join(ROOT, 'data/cat');
const OUT = path.join(CAT, 'x');
const MIN_FILMS = 3; // une étiquette doit concerner au moins 3 films pour être proposée

if (!fs.existsSync(path.join(CAT, 'd'))) { console.log('Pas encore de fiches détaillées : rien à fabriquer.'); process.exit(0); }
fs.mkdirSync(OUT, { recursive: true });

/* 1. Traductions et familles */
const clean = s => String(s || '').replace(/\u00a0/g, ' ').trim().toLowerCase();
const TR = new Map();
for (const line of fs.readFileSync(path.join(ROOT, 'etiquettes.tsv'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [en, fr, fam] = line.split('\t');
  if (!en || !fr || fr === '-' || !fam || fam === '-') continue;
  TR.set(clean(en), { fr: fr.trim(), fam: fam.trim() });
}
const FAMS = {
  ton: ['Ambiances', 'Le ton, ce que le film fait ressentir'],
  theme: ['Thèmes', 'De quoi parle le film'],
  rel: ['Relations', 'Amours, familles, amitiés'],
  perso: ['Personnages', 'Qui on suit'],
  crea: ['Surnaturel', 'Créatures, magie, science-fiction'],
  lieu: ['Lieux', 'Pays, villes et décors'],
  epoque: ['Époques', "Moments de l'Histoire"],
  genre: ['Sous-genres', 'Familles de films précises'],
  forme: ['Forme', "D'où vient le film, comment il est fait"]
};

/* 2. Groupes « Sensibilités » : chacun réunit plusieurs mots-clés TMDB. Sert surtout aux no-go. */
const SENS = [
  ['Violences sexuelles', 'rape|sexual abuse|sexual violence|attempted rape|gang rape|rape and revenge|sexual assault|incest|pedophilia|pedophile|child abuse|sexual harassment'],
  ['Gore', 'gore|splatter horror|body horror|decapitation|extreme violence|cannibalism|cannibal|dismemberment|snuff|new french extremism|video nasty|brutality|massacre|slasher|torture'],
  ['Torture', 'torture|sadism|sadist|sadistic|sadomasochism'],
  ['Suicide', 'suicide|suicide attempt|self-destruction|overdose'],
  ['Enfants en danger', 'child abuse|child murder|child kidnapping|child abduction|missing child|child in peril|children in wartime|missing daughter|evil child'],
  ['Scènes de sexe', 'sex|eroticism|erotic movie|erotic thriller|softcore|sexploitation|orgy|threesome|lesbian sex|masturbation|bdsm|pornography|one-night stand|sexual obsession|menage a trois|lust|fetish|bondage|striptease|strip club|stripper|sexual awakening|sex comedy|nudity|female nudity|male nudity'],
  ['Drogues', 'drugs|drug addiction|drug abuse|heroin|cocaine|marijuana|overdose|junkie|lsd|addiction|drug use|illegal drugs|drug dealer|drug dealing|drug lord|drug cartel'],
  ['Alcool', 'alcoholism|alcoholic|alcohol abuse|drunkenness|alcoholic father|alcohol|drunk'],
  ['Fusillades', 'shootout|gunfight|gun violence|school shooting|mass murder|sniper|machine gun|gun battle'],
  ['Horreurs de guerre', 'war crimes|holocaust (shoah)|genocide|concentration camp|jew persecution|atomic bomb|hiroshima, japan|nuclear holocaust'],
  ['Deuil et maladie', 'loss of loved one|grief|terminal illness|cancer|death of mother|death of father|death of wife|death of husband|mourning|dying and death|alzheimer\'s disease|dementia|illness|tuberculosis|aids'],
  ['Violences conjugales', 'domestic violence|domestic abuse|abusive husband|abusive father|toxic relationship'],
  ['Racisme', 'racism|racist|racial segregation|antisemitism|xenophobia|racial prejudice|homophobia'],
  ['Harcèlement', 'bullying|bully|stalker|stalking|sexual harassment'],
  ['Possession et exorcisme', 'demonic possession|exorcism|possession|satanism|satanic cult|satanic ritual'],
  ['Araignées', 'spider|giant spider'],
  ['Serpents', 'snake'],
  ['Requins', 'shark|shark attack'],
  ['Clowns', 'clown'],
  ['Insectes', 'insect|giant insect|ant'],
  ['Chirurgie et hôpital', 'surgery|plastic surgery|surgeon|hospital'],
  ['Noyade', 'drowning|shipwreck'],
  ['Enfermement', 'claustrophobia|trapped|held captive|bunker'],
  ['Accidents d\'avion', 'plane crash|airplane crash'],
  ['Animaux tués', 'animal attack|hunting|slaughterhouse']
];

/* 3. Lecture des fiches détaillées */
const files = fs.readdirSync(path.join(CAT, 'd')).filter(f => f.endsWith('.json'));
const films = [];
const count = new Map();
for (const f of files) {
  let arr; try { arr = JSON.parse(fs.readFileSync(path.join(CAT, 'd', f), 'utf8')); } catch { continue; }
  for (const it of Array.isArray(arr) ? arr : Object.values(arr)) {
    if (!it?.tm) continue;
    const kws = [...new Set((it.kw || []).map(clean).filter(k => TR.has(k)))];
    kws.forEach(k => count.set(k, (count.get(k) || 0) + 1));
    films.push({ tm: it.tm, kws, cert: String(it.cert || '') });
  }
}

/* 4. Vocabulaire : étiquettes assez fréquentes, triées par famille puis fréquence */
const keep = [...count.entries()].filter(([, n]) => n >= MIN_FILMS).sort((a, b) => b[1] - a[1]).map(([k]) => k);
const idx = new Map(keep.map((k, i) => [k, i]));
const kw = keep.map(k => [TR.get(k).fr, TR.get(k).fam, count.get(k)]);
const sens = SENS.map(([label, list]) => [label, [...new Set(list.split('|').map(clean).filter(k => idx.has(k)).map(k => idx.get(k)))]]).filter(s => s[1].length);
const certs = {};
films.forEach(f => { if (f.cert) certs[f.cert] = (certs[f.cert] || 0) + 1; });

const at = new Date().toISOString();
fs.writeFileSync(path.join(OUT, 'tags.json'), JSON.stringify({ v: 1, at, fam: FAMS, kw, sens, certs }));
/* ft.json : « tm » → étiquettes en base 36 séparées par des points, puis la classification après « | » */
const ft = {};
for (const f of films) {
  const ids = f.kws.filter(k => idx.has(k)).map(k => idx.get(k).toString(36));
  if (ids.length || f.cert) ft[f.tm] = ids.join('.') + (f.cert ? '|' + f.cert : '');
}
fs.writeFileSync(path.join(OUT, 'ft.json'), JSON.stringify({ v: 1, at, ft }));

/* legacy.json : affiche et image de fond des œuvres de la base d'origine (catalog.csv), pour les afficher dès l'ouverture
   sans interroger le serveur film par film. « id » → [tm, affiche, image de fond] */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const fid = (t, y) => (norm(t).replace(/ /g, '-').slice(0, 80) || 'x') + '-' + (y || 0);
try {
  const ix = JSON.parse(fs.readFileSync(path.join(CAT, 'index.json'), 'utf8'));
  const ci = k => ix.cols.indexOf(k);
  const byId = new Map(ix.rows.map(r => [r[ci('id')], r]));
  const legacy = {};
  const csv = fs.readFileSync(path.join(ROOT, 'catalog.csv'), 'utf8').trim().split('\n').slice(1);
  for (const l of csv) { const [t, , , y] = l.split('|'); const id = fid(t, +y); const r = byId.get(id); if (r && r[ci('p')]) legacy[id] = [r[ci('tm')], r[ci('p')], r[ci('b')] || '']; }
  fs.writeFileSync(path.join(OUT, 'legacy.json'), JSON.stringify(legacy));
  console.log(`Base d'origine : ${Object.keys(legacy).length} affiches sur ${csv.length} œuvres.`);
} catch (e) { console.log('legacy.json non fabriqué :', e.message); }

const size = n => (fs.statSync(path.join(OUT, n)).size / 1024).toFixed(0) + ' Ko';
console.log(`Soirée : ${kw.length} étiquettes, ${sens.length} sensibilités, ${Object.keys(ft).length} films étiquetés. tags.json ${size('tags.json')}, ft.json ${size('ft.json')}`);
