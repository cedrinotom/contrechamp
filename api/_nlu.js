// Moteur maison de Contrechamp : compréhension des demandes en français, SANS intelligence artificielle externe.
// Il transforme une conversation en critères structurés (même format que celui produit par une IA), à partir :
//   - d'un lexique français du cinéma (genres, émotions, thèmes, esthétiques, contextes, plateformes, pays, langues),
//   - de la portée des négations (« sans », « pas de », « ni… ni », « rien de »…),
//   - d'extracteurs de durées, d'époques et d'âges,
//   - de la reconnaissance des titres et des personnes présents dans la base (avec tolérance aux fautes),
//   - des commandes de conversation (« plus récent », « remplace le premier », « oublie Netflix »…).
// Il n'invente rien : il ne fait que reconnaître ce qui est écrit, et le dit quand il ne comprend pas.
import { norm } from './_tmdb.js';

/* ---------- utilitaires ---------- */
const N = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`']/g, ' ').replace(/œ/g, 'oe').replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b, max = 2) { if (Math.abs(a.length - b.length) > max) return max + 1; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) { let best = 99; for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); best = Math.min(best, d[i][j]); } if (best > max) return max + 1; } return d[a.length][b.length]; }
const uniq = a => [...new Set(a)];
const YEAR = new Date().getFullYear();

/* ---------- lexique : expression → actions ----------
   g genres · m émotions · kw mots-clés anglais (vocabulaire TMDB) · fr mots de recherche français · vs esthétique
   et réglages : pace, cx (complexité), att (attention), viol, ctx, fam (notoriété), kind */
const LEX = [];
const L = (phrases, act) => phrases.split('|').forEach(p => LEX.push([N(p), act]));
// genres
L('thriller|thrillers|suspense', { g: ['th'] });
L('thriller psychologique|psychologique|psycho', { g: ['th'], m: ['tro'], kw: ['psychological thriller'] });
L('comedie|comedies|comique', { g: ['co'], m: ['dro'] });
L('comedie romantique|romcom|rom com', { g: ['co', 'ro'], m: ['rom'] });
L('science fiction|sf|sci fi|scifi|anticipation|futuriste', { g: ['sf'] });
L('dystopie|dystopique', { g: ['sf'], kw: ['dystopia'] });
L('horreur|epouvante|horrifique|film d\'horreur|slasher', { g: ['ho'] });
L('romance|romances|histoire d\'amour|love story', { g: ['ro'], m: ['rom'] });
L('action|film d\'action', { g: ['ac'] });
L('aventure|aventures|film d\'aventure', { g: ['av'], m: ['ave'] });
L('animation|film d\'animation|dessin anime|dessins animes|anime|animes|ghibli|pixar', { g: ['an'] });
L('guerre|film de guerre', { g: ['gu'], kw: ['war'] });
L('western|westerns', { g: ['we'] });
L('policier|polar|polars|flic|flics|detective|enquete policiere', { g: ['cr'] });
L('film noir|neo noir', { g: ['no'], m: ['noi'] });
L('comedie musicale|musical|comedies musicales', { g: ['mu'] });
L('fantastique|fantasy|magie|sorcier|sorciere|conte de fees', { g: ['fa'] });
L('historique|film d\'epoque|reconstitution|peplum|film en costumes', { g: ['hi'] });
L('documentaire|documentaires|docu', { g: ['do'], kind: 'documentaire' });
L('experimental', { g: ['ex'] });
L('biopic|biographie|histoire vraie|faits reels|inspire de faits reels', { g: ['bi'], kw: ['based on true story', 'biography'] });
L('drame|drames|dramatique|melo|melodrame', { g: ['dr'] });
L('drame familial', { g: ['dr'], kw: ['family', 'family relationships'], fr: ['famille'] });
L('familial|pour enfants|pour les enfants|tous publics', { g: ['fm'], ctx: 'famille', viol: 'faible' });
L('nanar|navet|nanars', { kw: ['b movie', 'cult film'], m: ['fou', 'dro'], cx: 'faible' });
L('super heros|superheros|super heroes|marvel|dc comics', { kw: ['superhero', 'superhero team', 'based on comic'], fr: ['super heros'] });
L('serie|series|serie tele', { kind: 'serie' });
L('court metrage', { maxRt: 40 });
L('heist|braquage|braquages|casse|cambriolage', { kw: ['heist', 'robbery'], fr: ['braquage'] });
L('coming of age|passage a l\'age adulte|adolescence|teen movie|ado|ados', { kw: ['coming of age', 'teenager'], fr: ['adolescent'] });
L('road movie|road trip', { kw: ['road movie', 'road trip'], m: ['ave'] });
L('huis clos', { kw: ['single location', 'claustrophobia'], fr: ['huis clos'], m: ['opp'] });
L('plot twist|twist|retournement|retournements|fin surprenante|rebondissements', { kw: ['twist ending', 'plot twist'], m: ['mys'] });
L('slow burn', { pace: 'lent', m: ['ten'] });
L('film culte|culte|incontournable|classique|classiques|chef d\'oeuvre', { fam: 'connu' });
L('meconnu|meconnus|peu connu|pas connu|pepite|pepites|confidentiel|rare|que je n\'ai probablement pas vu|que je n\'ai surement pas vu|que personne ne connait', { fam: 'meconnu' });
L('blockbuster|grand public|celebre|tres connu', { fam: 'connu' });
L('revoir|re regarder|deja adore', { rewatch: true });
// émotions et ambiances
L('melancolique|melancolie|triste|tristesse|spleen', { m: ['mel'] });
L('nostalgique|nostalgie', { m: ['nos'] });
L('mal a l\'aise|malaise|malsain|malsaine|derangeant|derangeante|glauque|perturbant', { m: ['tro', 'opp'], kw: ['psychological thriller'] });
L('oppressant|etouffant|claustrophobe', { m: ['opp'] });
L('elegant|elegante|classe|raffine|chic|sophistique', { m: ['elg'] });
L('troublant|ambigu|trouble', { m: ['tro'] });
L('reconfortant|feel good|feelgood|doudou|cocooning|qui fait du bien|rechauffe le coeur|rechauffer le coeur|bonne humeur|leger|legere', { m: ['rec', 'tdr'] });
L('epique|grandiose|spectaculaire|souffle epique', { m: ['epi'] });
L('angoissant|angoisse|stressant', { m: ['ang'] });
L('poetique|poesie|onirique|reveur', { m: ['poe'] });
L('contemplatif|contemplatifs|lent|lenteur|meditatif', { m: ['con'], pace: 'lent' });
L('solaire|soleil|ensoleille|lumineux|lumiere|estival', { m: ['sol'] });
L('fin d\'ete|fin de l\'ete|ete|vacances', { m: ['sol', 'nos'], kw: ['summer', 'vacation'], fr: ['ete', 'vacances'] });
L('sombre|noir|deprimant|deprimants|plombant|lourd|desespere|glacial', { m: ['noi'] });
L('dejante|barre|absurde|loufoque|wtf|zinzin|completement fou', { m: ['fou'] });
L('tendu|tendue|tension|haletant|sous tension|nerfs', { m: ['ten'] });
L('pleurer|larmes|emouvant|emouvants|bouleversant|chialer|touchant|mal au coeur|fait mal au coeur|emotion|emotions', { m: ['emo'] });
L('inspirant|motivant|donne envie|tout plaquer|feel good inspirant', { m: ['ins'] });
L('intelligent|intelligents|cerebral|reflechir|fait reflechir|complexe|retourne le cerveau|retourner le cerveau|casse tete|mindfuck|qui retourne le cerveau', { m: ['cer'], cx: 'elevee' });
L('peur|effrayant|flippant|flippants|fout les jetons|foutre les jetons|frissons|frisson|terrifiant|faire peur|avoir peur', { m: ['eff'] });
L('satirique|satire|critique sociale|grincant|cynique', { m: ['sat'], kw: ['satire', 'social satire'] });
L('mysterieux|mystere|mysteres|enigme|enigmatique', { m: ['mys'] });
L('humaniste|humain|humanite', { m: ['hum'] });
L('tendre|tendresse|doux|douce|douceur', { m: ['tdr', 'rec'] });
L('aventureux|depaysant|depaysement|evasion', { m: ['ave'] });
L('sensuel|sensuelle|sexy|erotique|torride', { m: ['sen'] });
L('emerveillement|emerveiller|feerique|merveilleux|magique|emerveille', { m: ['inv', 'poe'] });
L('original|inventif|ovni|singulier|decale', { m: ['inv'] });
L('apaisant|apaiser|calme|zen|relaxant|reposant|serein|stresse|stressee', { m: ['con', 'rec'], pace: 'lent', avoid: ['ang', 'eff', 'opp'] });
L('drole|droles|rire|rigoler|marrant|rigolo|hilarant|humour|fun|rire aux larmes|mourir de rire|poilant', { m: ['dro'] });
L('rire aux larmes|mourir de rire|tres drole', { g: ['co'], m: ['dro'] });
L('romantique|romantiques|amoureux', { m: ['rom'] });
L('tension entre les personnages|alchimie', { m: ['ten', 'rom'] });
L('pas cliche|sans cliches|original', { m: ['inv'] });
L('ca pete|qui pete|ca explose|explosions|explosion|bourrin|bourrins|fusillades|baston|cascades|course poursuite', { g: ['ac'], pace: 'rapide', m: ['epi', 'ten'], kw: ['explosion', 'shootout', 'car chase'] });
L('qui dechire|ca dechire|qui bouge|nerveux|rythme|rythmé|adrenaline|qui pulse|dynamique', { pace: 'rapide', m: ['epi'] });
L('chill|tranquille|pose|cool|detente|detendu', { m: ['rec'], cx: 'faible', att: 'faible' });
L('debattre|debat|debats|discuter a la fin|en debattre|polemique', { m: ['cer'], kw: ['moral dilemma'] });
L('vraie histoire|personnages attachants|on s\'attache aux personnages|s\'attache aux personnages|personnages', { m: ['hum', 'emo'], kw: ['character study'] });
// esthétiques
L('neon|neons|neons et la nuit|nocturne|nuit', { vs: ['néons, nuit'], kw: ['neon', 'night', 'nightlife'], fr: ['nuit'] });
L('pastel|couleurs pastel|symetrique|symetrie|composition symetrique', { vs: ['couleurs pastel, symétrie'], m: ['inv', 'elg'], kw: ['quirky'] });
L('grain de pellicule|pellicule|35 mm|16 mm|grain', { vs: ['grain de pellicule'] });
L('pluie|pluvieux|pluvieuse|sous la pluie', { vs: ['pluie'], kw: ['rain'], m: ['mel'] });
L('paysages|paysage|photographie|beaux plans|a couper le souffle|images magnifiques|grands espaces|immense|immenses', { vs: ['paysages, photographie'], m: ['con', 'epi'], kw: ['nature', 'landscape'] });
L('noir et blanc', { vs: ['noir et blanc'], kw: ['black and white'], bw: true });
L('muet|muets|cinema muet|film muet', { maxY: 1929, kw: ['silent film'] });
L('riche|riches|luxe|luxueux|hotel|hotels|belles maisons|villa|villas|manoir|privilegies|jet set|grande bourgeoisie|fortune', { kw: ['wealth', 'luxury', 'rich', 'upper class', 'mansion'], fr: ['riche', 'luxe', 'fortune', 'hotel'], m: ['elg'] });
// thèmes (mots-clés anglais TMDB + mots français pour les synopsis)
export const KWFR = new Map([['explosion', 'explosions'], ['shootout', 'fusillades'], ['car chase', 'course-poursuite'], ['war', 'guerre'], ['superhero', 'super-héros'], ['psychological thriller', 'thriller psychologique'], ['dystopia', 'dystopie'], ['based on true story', 'histoire vraie'], ['satire', 'satire'], ['moral dilemma', 'dilemme moral'], ['character study', 'portrait de personnage'], ['silent film', 'cinéma muet'], ['black and white', 'noir et blanc'], ['twist ending', 'fin à retournement'], ['heist', 'braquage'], ['coming of age', 'passage à l\'âge adulte'], ['road movie', 'road movie'], ['single location', 'huis clos']]);
const T = (p, kw, fr = '') => { const first = p.split('|')[0]; kw.split(',').forEach(k => KWFR.has(k) || KWFR.set(k, first)); L(p, { kw: kw.split(','), fr: fr ? fr.split(',') : [] }); };
T('relation pere fille|pere et fille|avec sa fille|sa fille|pere fille', 'father daughter relationship,parent child relationship', 'fille,pere');
T('pere et fils|pere fils|avec son fils|son fils', 'father son relationship,parent child relationship', 'fils,pere');
T('mere et fille|mere fille', 'mother daughter relationship', 'mere,fille');
T('famille|familles|famille dysfonctionnelle', 'family,family relationships,dysfunctional family', 'famille');
T('maladie|maladies|cancer|malade|maladie incurable', 'illness,terminal illness,cancer,disease,hospital', 'maladie,cancer');
T('animal qui meurt|animal meurt|mort d\'un animal|chien qui meurt|animal|animaux|chien|chat', 'death of pet,dog,animal death,pet', 'chien,animal');
T('espace|spatial|astronaute|astronautes|cosmos|galaxie|planete', 'space,astronaut,space travel,outer space', 'espace');
T('reve|reves|songe', 'dream,dreams', 'reve');
T('memoire|amnesie|souvenirs', 'amnesia,memory loss,memory', 'memoire');
T('ile|une ile', 'island', 'ile');
T('hopital|asile|psychiatrique', 'hospital,asylum,mental institution', 'hopital,asile');
T('vengeance|venger', 'revenge', 'vengeance');
T('mafia|gangster|gangsters|pegre|mafieux', 'mafia,gangster,organized crime', 'mafia');
T('prison|prisonnier|evasion de prison', 'prison,prison escape', 'prison');
T('tueur en serie|serial killer|tueur', 'serial killer,murder', 'tueur');
T('enquete|enqueteur', 'investigation,detective', 'enquete');
T('complot|conspiration', 'conspiracy', 'complot');
T('manipulation|manipulateur|manipulatrice', 'manipulation', 'manipulation');
T('secret|secrets|secret de famille', 'secret,family secrets', 'secret');
T('boucle temporelle|meme journee|la meme journee', 'time loop', 'journee');
T('voyage dans le temps', 'time travel', 'temps');
T('zombie|zombies', 'zombie', 'zombie');
T('vampire|vampires', 'vampire', 'vampire');
T('extraterrestre|extraterrestres|extra terrestre|aliens|ovni', 'alien,extraterrestrial', 'extraterrestre');
T('robot|robots|intelligence artificielle|androide', 'artificial intelligence,robot,android', 'robot');
T('sport|sports|sportif|sportive', 'sport,sports,athlete,competition', 'sport');
T('boxe|boxeur', 'boxing', 'boxe');
T('football|foot', 'football,soccer', 'football');
T('musique|musicien|musiciens|musicale|groupe de rock|rock', 'music,musician,band', 'musique');
T('jazz', 'jazz', 'jazz');
T('batteur|batterie', 'drummer,drums', 'batteur');
T('danse|danseuse|danseur|ballet', 'dance,dancer,ballet', 'danse');
T('cuisine|chef|gastronomie|restaurant|repas|repas dehors|manger dehors', 'cooking,chef,food,restaurant', 'cuisine,repas');
T('mariage|noces', 'wedding,marriage', 'mariage');
T('divorce|rupture|separation', 'divorce,breakup', 'divorce,rupture');
T('deuil|perte d\'un proche', 'grief,loss of loved one', 'deuil');
T('premier amour|amour de jeunesse', 'first love', 'amour');
T('amitie|amis d\'enfance', 'friendship', 'amitie');
T('freres|frere|deux freres|soeurs|soeur|fratrie', 'brother brother relationship,brother sister relationship,sister sister relationship,siblings,brother', 'frères,sœurs');
T('solitude|isolement', 'loneliness', 'solitude');
T('lycee|lyceens|ecole|college', 'high school,school', 'lycee');
T('politique|election|pouvoir', 'politics,politician', 'politique');
T('journaliste|journalisme|presse', 'journalism,journalist', 'journaliste');
T('proces|tribunal|avocat|avocate|justice', 'courtroom,trial,lawyer', 'proces');
T('nazi|nazis|seconde guerre mondiale|deuxieme guerre mondiale|occupation', 'nazi,world war ii', 'guerre');
T('esclavage', 'slavery', 'esclavage');
T('drogue|drogues|dealer', 'drug,drugs,drug dealer', 'drogue');
T('cartel|narcos', 'drug cartel', 'cartel');
T('trafic d\'armes|marchand d\'armes|armes', 'arms dealer,weapon', 'armes');
T('arnaque|escroc|escrocs|escroquerie|arnaqueur', 'con artist,scam,swindle', 'arnaque');
T('casino|las vegas|jeu d\'argent', 'casino,las vegas,gambling', 'casino');
T('startup|silicon valley|reseau social|facebook|internet', 'social network,entrepreneur,internet,technology', 'reseau');
T('finance|wall street|trader|traders|bourse', 'wall street,stock market,finance', 'finance');
T('lutte des classes|pauvres et riches|riches et pauvres|classes sociales', 'class differences,social class,poverty', 'riches,pauvres');
T('television|telerealite|filmee|filme|camera cachee', 'reality show,television,surveillance', 'television');
T('folie|devient fou|paranoia|paranoiaque', 'madness,paranoia,insanity', 'folie');
T('identite|double vie|sosie', 'identity,double life,doppelganger', 'identite');
T('desert', 'desert', 'desert'); T('montagne|montagnes', 'mountain', 'montagne'); T('mer|ocean|plage|bord de mer', 'sea,ocean,beach', 'mer,plage');
T('foret', 'forest', 'foret'); T('neige|hiver', 'snow,winter', 'neige,hiver');
T('voiture|voitures|course poursuite|chauffeur|pilote', 'car,car chase,driver', 'voiture');
T('ecrivain|ecrivaine|livre|roman|romancier', 'writer,novel,book', 'ecrivain,livre');
T('peintre|peinture|art|artiste', 'painter,art,artist', 'peintre,art');
T('tournage|cinema dans le cinema|hollywood', 'filmmaking,hollywood,movie business', 'tournage,hollywood');
T('femme dans le role principal|heroine|personnage feminin|une femme forte|personnage principal feminin', 'female protagonist,strong woman', 'femme');
T('tokyo', 'tokyo', 'tokyo'); T('paris', 'paris', 'paris'); T('new york', 'new york city', 'new york'); T('en italie|italie', 'italy', 'italie'); T('au japon|japon', 'japan', 'japon'); T('en coree|coree', 'south korea', 'coree'); T('a rome|rome', 'rome', 'rome'); T('a londres|londres', 'london', 'londres');
// contexte de visionnage et attention
L('en famille|avec les enfants|avec mes enfants|avec des enfants|avec mes parents|avec ma famille|enfants', { ctx: 'famille', viol: 'faible', g_soft: ['fm'] });
L('a deux|en couple|en amoureux|premier rendez vous|rendez vous|date|avec mon copain|avec ma copine|avec mon mari|avec ma femme', { ctx: 'couple' });
L('entre amis|entre potes|entre copains|entre copines|entre collegues|soiree pizza|en groupe|avec des amis|avec mes amis|avec mes potes', { ctx: 'amis' });
L('seul|seule|tout seul|toute seule', { ctx: 'seul' });
L('manger|en mangeant|discuter|en discutant|en fond|en faisant autre chose|fatigue|fatiguee|creve|crevee|pas prise de tete|sans prise de tete|ne prend pas la tete|ne pas me prendre la tete|cerveau eteint', { att: 'faible', cx: 'faible' });
L('sans que je sois obligee|sans que je sois oblige|sans explication|pas besoin d\'explication', { cx: 'moderee', neutral: true });
L('accessible|accessibles|pour debuter|pour commencer|facile d\'acces|grand public', { cx: 'faible', fam: 'connu' });
// plateformes
const PLAT = [['netflix', 'Netflix'], ['prime video|amazon prime|amazon|prime', 'Prime Video'], ['disney+|disney plus|disney', 'Disney Plus'], ['canal+|canal plus|canal', 'Canal+'], ['hbo max|hbo|max', 'Max'], ['apple tv+|apple tv|apple', 'Apple TV'], ['arte', 'Arte'], ['france tv|france.tv|france televisions', 'France TV'], ['mubi', 'MUBI'], ['ocs', 'OCS'], ['paramount+|paramount', 'Paramount Plus']];
for (const [p, n] of PLAT) L(p.replace(/\+/g, ' plus').replace(/\./g, ' '), { prov: n }), p.includes('+') && L(p.split('|')[0].replace('+', ''), { prov: n });
// pays (adjectifs → pays d'origine) et langues
const CO = { francais: 'FR', francaise: 'FR', francaises: 'FR', americain: 'US', americaine: 'US', americains: 'US', hollywoodien: 'US', anglais: 'GB', anglaise: 'GB', britannique: 'GB', italien: 'IT', italienne: 'IT', espagnol: 'ES', espagnole: 'ES', allemand: 'DE', allemande: 'DE', japonais: 'JP', japonaise: 'JP', coreen: 'KR', coreenne: 'KR', chinois: 'CN', chinoise: 'CN', hongkongais: 'HK', taiwanais: 'TW', indien: 'IN', indienne: 'IN', bollywood: 'IN', iranien: 'IR', iranienne: 'IR', danois: 'DK', suedois: 'SE', norvegien: 'NO', finlandais: 'FI', islandais: 'IS', russe: 'RU|SU', sovietique: 'SU', polonais: 'PL', tcheque: 'CZ', hongrois: 'HU', roumain: 'RO', grec: 'GR', turc: 'TR', israelien: 'IL', libanais: 'LB', egyptien: 'EG', marocain: 'MA', algerien: 'DZ', tunisien: 'TN', senegalais: 'SN', nigerian: 'NG', 'sud africain': 'ZA', mexicain: 'MX', bresilien: 'BR', argentin: 'AR', chilien: 'CL', colombien: 'CO', cubain: 'CU', quebecois: 'CA', canadien: 'CA', australien: 'AU', 'neo zelandais': 'NZ', belge: 'BE', suisse: 'CH', irlandais: 'IE', portugais: 'PT', neerlandais: 'NL', hollandais: 'NL', autrichien: 'AT', thailandais: 'TH', vietnamien: 'VN', philippin: 'PH', indonesien: 'ID', asiatique: 'JP|KR|CN|HK|TW|TH', europeen: 'FR|GB|IT|ES|DE|BE|SE|DK|NO|PL|NL|PT|AT|CH|IE|GR', 'latino americain': 'MX|AR|BR|CL|CO|CU|PE', africain: 'SN|ML|NG|ZA|BF|CM|ET|KE|CI|GH' };
for (const [k, v] of Object.entries(CO)) L(k + '|' + k + 's|' + k + 'e|' + k + 'es', { co: v.split('|') });
const LANG = { francais: 'fr', anglais: 'en', espagnol: 'es', italien: 'it', allemand: 'de', japonais: 'ja', coreen: 'ko', chinois: 'zh', mandarin: 'zh', cantonais: 'cn', portugais: 'pt', russe: 'ru', persan: 'fa', farsi: 'fa', hindi: 'hi', arabe: 'ar', turc: 'tr', suedois: 'sv', danois: 'da', polonais: 'pl', grec: 'el', hebreu: 'he' };
for (const [k, v] of Object.entries(LANG)) L('en ' + k + '|parle ' + k + '|langue ' + k, { la: v });
L('francophone|en vf|en version francaise', { la: 'fr' });
// violence
L('sans violence|pas violent|pas de violence|aucune violence|non violent|zero violence', { viol: 'aucune', neutral: true });
L('pas trop violent|peu violent|pas trop de violence|un peu violent', { viol: 'moderee', neutral: true });
L('pas gore|sans gore|pas sanglant|pas trop gore', { viol: 'faible', neutral: true, ex: ['gore'] });
L('violent|violente|violents|gore|sanglant|brutal|tres violent|ultra violent', { violPos: true, m: ['ten'] });

// index du lexique : par premier mot, phrases longues d'abord
const LX = new Map(); for (const e of LEX) { const k = e[0].split(' ')[0]; if (!LX.has(k)) LX.set(k, []); LX.get(k).push(e); }
for (const a of LX.values()) a.sort((x, y) => y[0].length - x[0].length);
const VOCAB = [...new Set(LEX.flatMap(e => e[0].split(' ')).filter(w => w.length >= 5))];
const STOP = new Set('movie movies melange trois deux je j m t n c s qu jusqu tu il elle on nous vous ils elles me moi te le la les l un une des du de d a au aux en dans sur pour par avec et ou mais donc or ni car que qui quoi dont ou ce cet cette ces ca cela ceci mon ma mes ton ta tes son sa ses leur leurs notre votre nos vos y est sont etre etait ai as a avons avez ont avoir fait faire veux voudrais aimerais envie besoin cherche chercher trouve trouver regarder voir film films truc trucs chose choses quelque bien bon bonne tres trop plus moins pas peu beaucoup assez vraiment juste quand meme tout tous toute toutes ce soir soiree aujourd hui demain genre style type comme si alors aussi encore deja jamais rien propose proposer conseille conseiller donne donner idee idees peux pourrais merci svp stp sais savoir moment temps fois devant derriere apres avant quelqu un histoire'.split(' '));

/* ---------- correction des fautes de frappe sur les mots du lexique ---------- */
const FIX = new Map([['flim', 'film'], ['flims', 'films'], ['trhiller', 'thriller'], ['triller', 'thriller'], ['thriler', 'thriller'], ['psycologique', 'psychologique'], ['psychologik', 'psychologique'], ['romantik', 'romantique'], ['comedi', 'comedie'], ['tro', 'trop'], ['scifi', 'sf'], ['ouf', 'fou'], ['qqch', 'quelque'], ['bcp', 'beaucoup'], ['pr', 'pour'], ['ds', 'dans'], ['ss', 'sans']]);
function fixTypos(s, keep = new Set()) {
  return s.split(' ').map((w, i) => { if (keep.has(i)) return w; if (FIX.has(w)) return FIX.get(w); if (w.length < 6 || LX.has(w) || STOP.has(w) || /\d/.test(w)) return w; let best = null, bd = 9; for (const v of VOCAB) { if (Math.abs(v.length - w.length) > 2) continue; const d = lev(w, v, 2); if (d < bd) { bd = d; best = v; } } return bd <= (w.length >= 9 ? 2 : 1) ? best : w; }).join(' ').replace(/\s+/g, ' ').trim();
}

/* ---------- index des titres et des personnes de la base (construit une fois par instance) ---------- */
function indexes(C) {
  if (C._nlu) return C._nlu;
  const titles = new Map(); const byLen = new Map(); const persons = new Map(); const lastN = new Map();
  const add = (k, r) => { if (!k || k.length < 2) return; const a = titles.get(k); if (!a) titles.set(k, [r]); else a.push(r); };
  for (const r of C.rows) {
    for (const t of [r.t, r.fr, r.o]) { const k = N(t); if (!k) continue; add(k, r); add(k.replace(/^(le|la|les|l|the|un|une|a) /, ''), r); }
    for (const [i, n] of [...r.d.map(x => [0, x]), ...r.c.slice(0, 4).map(x => [1, x])]) { const k = N(n); if (!k) continue; const p = persons.get(k) || { n, dir: 0, act: 0, k }; i ? p.act++ : p.dir++; persons.set(k, p); }
  }
  for (const k of titles.keys()) { if (k.includes(' ') || k.length < 5) continue; const L = k.length; if (!byLen.has(L)) byLen.set(L, []); byLen.get(L).push(k); }
  for (const p of persons.values()) { const parts = p.k.split(' '); const ln = parts.slice(1).join(''); if (ln.length >= 4) { const q = lastN.get(ln); if (!q || q.dir + q.act < p.dir + p.act) lastN.set(ln, p); } }
  return C._nlu = { titles, byLen, persons, lastN };
}
const bestRow = rows => rows.slice().sort((a, b) => (b.vc || 0) - (a.vc || 0))[0];
// cherche un titre qui commence à la position i des mots ; renvoie { row, len }
function titleAt(X, words, i, { fuzzy = true, cap = [] } = {}) {
  for (let len = Math.min(9, words.length - i); len >= 1; len--) {
    const k = words.slice(i, i + len).join(' '); if (len === 1 && !cap[i] && (k.length < 4 || STOP.has(k) || LX.has(k))) continue; if (len === 1 && cap[i] && k.length < 2) continue;
    const hit = X.titles.get(k) || X.titles.get(k.replace(/^(le|la|les|the|un|une) /, ''));
    if (hit) return { row: bestRow(hit), len, k };
  }
  if (fuzzy && words[i] && words[i].length >= 6 && !LX.has(words[i]) && !STOP.has(words[i])) {
    const w = words[i]; let best = null, bd = 9; for (let L = w.length - 2; L <= w.length + 2; L++) for (const k of X.byLen.get(L) || []) { const d = lev(w, k, 2); if (d < bd) { bd = d; best = k; } }
    if (best && bd <= (w.length >= 8 ? 2 : 1)) return { row: bestRow(X.titles.get(best)), len: 1, k: best, fuzzy: true };
  }
  // titre plus long contenant la suite de mots (« amelie poulain » → « le fabuleux destin d'amelie poulain »)
  for (let len = Math.min(4, words.length - i); len >= 2; len--) {
    const k = words.slice(i, i + len).join(' '); if (words.slice(i, i + len).every(w => STOP.has(w) || LX.has(w))) continue;
    const hits = []; for (const [t, rows] of X.titles) if (t.length > k.length && (' ' + t + ' ').includes(' ' + k + ' ')) hits.push(...rows);
    if (hits.length) return { row: bestRow(hits), len, k };
  }
  return null;
}
function personAt(X, words, i) {
  for (let len = Math.min(4, words.length - i); len >= 1; len--) {
    const k = words.slice(i, i + len).join(' '); if (STOP.has(k) || LX.has(k)) continue;
    const p = X.persons.get(k) || (len <= 2 && X.lastN.get(k.replace(/ /g, '')));
    if (p && (len >= 2 || k.length >= 5)) return { p, len };
  }
  return null;
}

/* ---------- critères vides ---------- */
export function emptyIntent() {
  return { intent: 'recommend', understood: '', kinds: [], positiveGenres: [], negativeGenres: [], positiveThemes: [], negativeThemes: [], requiredElements: [], excludedElements: [], desiredEmotions: [], undesiredEmotions: [], visualStyle: [], referenceMovies: [], preferredAspects: [], excludedAspects: [], pace: '', complexity: '', violenceTolerance: '', minRuntime: 0, maxRuntime: 0, minYear: 0, maxYear: 0, providers: [], countries: [], excludedCountries: [], languages: [], people: [], excludedPeople: [], excludeWatched: true, viewingContext: '', familiarity: '', attention: '', searchQueryFr: '', keywordsEn: [], excludedKeywordsEn: [], choices: [], replaceIndices: [], seenIndices: [], likeIndex: 0, needsClarification: false, clarificationQuestion: '' };
}
const VSTEP = ['elevee', 'moderee', 'faible', 'aucune'];
const ORD = { premier: 1, '1er': 1, '1': 1, un: 1, deuxieme: 2, second: 2, seconde: 2, '2e': 2, '2eme': 2, '2': 2, troisieme: 3, '3e': 3, '3eme': 3, '3': 3, dernier: 3 };
const FOLLOW = /^(plus|moins|et |mais|plutot|finalement|non|oublie|remplace|garde|quelque chose comme le|un truc comme le|comme le (premier|deuxieme|troisieme|second)|j ai deja vu|deja vu|avec |sans |pas |en fait|assouplis|autre chose|change|encore|d autres|un autre|une autre|pareil|idem|toujours)/;

/* ---------- analyse d'un message ---------- */
export function parseTurn(C, text, prev, shown = []) {
  const X = indexes(C);
  const raw = String(text || '');
  let s = N(raw);
  // retrait d'un critère depuis l'interface : les critères ont déjà été modifiés côté navigateur
  if (/^\(?retirez le critere/.test(s)) return { I: { ...emptyIntent(), ...(prev || {}), needsClarification: false, clarificationQuestion: '' }, notes: ['retrait'] };
  const follow = !!prev && (FOLLOW.test(s) || s.split(' ').length <= 4);
  const I = follow ? JSON.parse(JSON.stringify({ ...emptyIntent(), ...prev })) : emptyIntent();
  I.needsClarification = false; I.clarificationQuestion = ''; I.replaceIndices = []; I.seenIndices = []; I.likeIndex = 0; I.choices = []; I.intent = follow ? 'refine' : 'recommend';
  const notes = []; const posHits = new Set(); let violPos = false, violNeg = false;

  // assouplir une contrainte nommée par l'interface
  const relax = s.match(/assouplis la contrainte (.+)$/);
  if (relax) { const c = relax[1]; if (/duree maximale/.test(c)) I.maxRuntime = 0; if (/duree minimale/.test(c)) I.minRuntime = 0; if (/annee/.test(c)) I.minYear = I.maxYear = 0; if (/pays/.test(c)) I.countries = [], I.excludedCountries = []; if (/langue/.test(c)) I.languages = []; if (/violence/.test(c)) I.violenceTolerance = ''; if (/plateforme/.test(c)) I.providers = []; if (/genre/.test(c)) I.negativeGenres = []; if (/emotion/.test(c)) I.undesiredEmotions = []; if (/theme/.test(c)) I.negativeThemes = [], I.excludedKeywordsEn = [], I.excludedElements = []; if (/deja vus/.test(c)) I.excludeWatched = false; if (/personne/.test(c)) I.excludedPeople = []; return { I, notes: ['assouplissement'] }; }

  /* commandes de conversation */
  if (prev) {
    const med = (k) => { const v = shown.map(x => x[k]).filter(Boolean).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; };
    if (/\bplus recents?\b|\bplus moderne|\bplus actuel/.test(s)) { I.minYear = Math.min(YEAR - 2, Math.max(I.minYear || 0, med('y') ? med('y') + 6 : 2005, 2005)); if (I.maxYear && I.maxYear < I.minYear) I.maxYear = 0; notes.push('plus récent'); }
    if (/\bplus (ancien|vieux)|\bmoins recent/.test(s)) { I.maxYear = Math.max(1920, (med('y') || 2000) - 10); if (I.minYear > I.maxYear) I.minYear = 0; }
    if (/\bmoins violent|\bmoins dur|\bplus soft|\bmoins brutal/.test(s)) { I.violenceTolerance = VSTEP[Math.min(3, Math.max(1, VSTEP.indexOf(I.violenceTolerance || 'elevee') + 1))]; }
    if (/\bplus violent|\bplus dur|\bplus brutal/.test(s)) I.violenceTolerance = '';
    if (/\bmoins long|\bplus court|\bpas aussi long/.test(s)) I.maxRuntime = Math.max(70, Math.min(I.maxRuntime || 999, (med('rt') || 125) - 15));
    if (/\bplus long\b/.test(s)) { I.minRuntime = Math.max(I.minRuntime || 0, (med('rt') || 110) + 15); I.maxRuntime = 0; }
    if (/\bplus (drole|leger|marrant|fun)/.test(s)) { I.desiredEmotions = uniq([...I.desiredEmotions, 'dro']); I.undesiredEmotions = I.undesiredEmotions.filter(x => x !== 'dro'); I.desiredEmotions = I.desiredEmotions.filter(x => x !== 'noi'); }
    if (/\bplus sombre|\bplus noir/.test(s)) I.desiredEmotions = uniq([...I.desiredEmotions, 'noi']);
    if (/\bmoins connu|\bplus rare|\bmoins mainstream/.test(s)) I.familiarity = 'meconnu';
    if (/\bplus connu|\bplus populaire|\bplus mainstream/.test(s)) I.familiarity = 'connu';
    if (/\bmoins complique|\bplus simple|\bmoins prise de tete/.test(s)) I.complexity = 'faible';
    const rep = s.match(/remplace (uniquement |seulement |juste )?le (premier|deuxieme|second|troisieme|dernier|1er|2e|3e)/); if (rep) { I.replaceIndices = [ORD[rep[2]]]; I.intent = 'refine'; notes.push('remplacement'); }
    const seen = s.match(/deja vu (les trois|les 3|tous|toutes|les deux|le premier|le deuxieme|le second|le troisieme|le dernier)/); if (seen) { const w = seen[1]; I.seenIndices = /trois|3|tous|toutes/.test(w) ? [1, 2, 3] : /deux/.test(w) ? [1, 2] : [ORD[w.split(' ')[1]]]; notes.push('déjà vus'); }
    const like = s.match(/comme (le|la) (premier|deuxieme|second|troisieme|dernier|1er|2e|3e)/); if (like) { I.likeIndex = ORD[like[2]]; notes.push('comme le n°' + I.likeIndex); }
    if (/garde (l esthetique|l ambiance|le style|l atmosphere).*(change|autre).*(genre)/.test(s)) { I.negativeGenres = uniq([...I.negativeGenres, ...I.positiveGenres]); I.positiveGenres = []; notes.push('changement de genre'); }
    // « oublie Netflix », « plus de Netflix », « peu importe la plateforme »
    for (const [p, n] of PLAT) for (const w of p.split('|')) { const ww = N(w.replace('+', ' plus')); if (new RegExp(`(oublie|sans|pas|plus de|laisse tomber|peu importe) (sur |de |la plateforme |le |la )?${ww}\\b`).test(s)) I.providers = I.providers.filter(x => x !== n); }
    if (/peu importe la plateforme|n importe quelle plateforme|oublie (la|les) plateformes?/.test(s)) I.providers = [];
  }

  /* références à des films et à des personnes (sur le texte brut, avant correction des fautes) */
  const words = s.split(' ');
  const cap = []; for (const t of raw.replace(/[’'`]/g, ' ').split(/\s+/)) { const n = N(t).split(' ').filter(Boolean); for (let q = 0; q < n.length; q++) cap.push(/^[A-ZÀ-Ý0-9]/.test(t)); }
  if (cap.length !== words.length) cap.length = 0;
  const used = new Set(); // positions consommées par un titre ou un nom
  const MARK = /^(comme|facon|style|type|esprit|veine|maniere|ressemble|proche|entre|melange|adore|aime|kiffe|genre)$/;
  const negBefore = (i) => { for (let j = i - 1; j >= Math.max(0, i - 4); j--) { if (/^(sans|pas|ni|aucun|aucune|evite|eviter|hors|sauf|excepte|surtout)$/.test(words[j])) return true; if (/^(mais|et|plutot|comme)$/.test(words[j])) return false; } return false; };
  const SMALL = /^(of|the|in|and|for|a|an|de|du|des|la|le|les|et|a|on|to|from|with|d|l)$/;
  function unknownTitle(j) {
    if (!cap[j] || used.has(j)) return null; let e = j; while (e + 1 < words.length && (cap[e + 1] || (SMALL.test(words[e + 1]) && cap[e + 2] && words[e + 1] !== 'et')) && e - j < 7) e++;
    const t = raw.replace(/[’'`]/g, ' ').split(/\s+/).filter(x => N(x)).slice(0, 0); // (positions brutes non nécessaires)
    const span = words.slice(j, e + 1); if (span.every(w => STOP.has(w) || LX.has(w))) return null;
    for (let q = j; q <= e; q++) used.add(q);
    return { title: span.map(w => w[0].toUpperCase() + w.slice(1)).join(' '), year: 0, aspect: '', unverified: true };
  }
  for (let i = 0; i < words.length; i++) {
    if (!MARK.test(words[i]) && !(words[i] === 'de' && /^(tension|humour|ambiance|esthetique|style|rythme|univers|photo|musique)$/.test(words[i - 1] || ''))) continue;
    let j = i + 1; while (j < words.length && /^(a|de|d|du|des|le|la|les|l|un|une|entre|celui|ceux|ce|que|qu|j|ai|on|dans|en|style|genre|film|films)$/.test(words[j]) && j - i < 5) j++;
    // plusieurs références enchaînées : « entre Parasite et The Menu », « Her et Lost in Translation »
    for (let k = 0; k < 3 && j < words.length; k++) {
      const P = personAt(X, words, j); const T = titleAt(X, words, j, { cap });
      const pick = T && (!P || T.len > P.len || (T.len === P.len && !T.fuzzy && (T.row.vc || 0) > 200)) ? T : P ? { person: P } : null;
      if (!pick) { const u = unknownTitle(j); if (u && !negBefore(i)) I.referenceMovies.push(u); break; }
      const len = pick.person ? pick.person.len : pick.len; for (let q = j; q < j + len; q++) used.add(q);
      if (pick.person) { const p = pick.person.p; const role = p.dir >= p.act ? 'realisation' : 'interpretation'; if (negBefore(i)) I.excludedPeople.push(p.n); else I.people.push({ name: p.n, role, style: true }); }
      else if (negBefore(i)) I.excludedElements.push('ressemblance avec ' + pick.row.t);
      else I.referenceMovies.push({ title: pick.row.t, year: pick.row.y, aspect: '', tm: pick.row.tm });
      j += len; while (j < words.length && /^(et|ou|avec|a|de)$/.test(words[j]) && j < words.length - 1 && (titleAt(X, words, j + 1, { fuzzy: false, cap }) || personAt(X, words, j + 1) || cap[j + 1])) j++;
      if (!(titleAt(X, words, j, { fuzzy: false, cap }) || personAt(X, words, j))) { const u = unknownTitle(j); if (u) { I.referenceMovies.push(u); } break; }
    }
  }
  // « de Kubrick », « avec Di Caprio », « réalisé par », « pas de Wes Anderson »
  for (let i = 0; i < words.length; i++) {
    if (used.has(i) || !/^(de|par|avec)$/.test(words[i])) continue;
    const P = personAt(X, words, i + 1); if (!P) continue; if (words[i + 1] && LX.has(words[i + 1]) && P.len === 1) continue;
    for (let q = i + 1; q <= i + P.len; q++) used.add(q);
    const p = P.p; const role = words[i] === 'avec' ? 'interpretation' : (p.dir >= p.act ? 'realisation' : 'interpretation');
    if (negBefore(i + 1)) I.excludedPeople.push(p.n); else if (!I.people.some(x => x.name === p.n)) I.people.push({ name: p.n, role, style: false });
  }
  // correction des fautes sur les mots qui ne font pas partie d'un titre ou d'un nom (même nombre de mots)
  s = fixTypos(s, used); words.splice(0, words.length, ...s.split(' '));
  // aspect d'une référence : « uniquement pour la relation avec sa fille »
  const asp = s.match(/(uniquement|seulement|juste|surtout) pour (.{4,80}?)(\.|,| je | mais |$)/); if (asp && I.referenceMovies.length) I.referenceMovies[I.referenceMovies.length - 1].aspect = asp[2].trim();
  if (/pas forcement (un film )?dans l espace|pas forcement le meme genre|pas forcement de la science fiction/.test(s)) notes.push('genre de la référence non exigé');

  /* choisir entre plusieurs titres */
  const ch = raw.match(/(?:h[ée]site|choisir|balance|d[ée]partager)\s+entre\s+([^.?!]+)/i);
  if (ch) {
    const parts = ch[1].split(/,|\s+et\s+|\s+ou\s+/i).map(x => x.trim()).filter(Boolean);
    for (const p of parts) { const w = fixTypos(N(p)).split(' '); const T = titleAt(X, w, 0); I.choices.push({ title: T && T.len >= w.length - 1 ? T.row.t : p.slice(0, 120), year: T && T.len >= w.length - 1 ? T.row.y : 0 }); }
    if (I.choices.length >= 2) { I.intent = 'choose_between'; I.referenceMovies = []; }
  }

  /* lexique avec portée des négations */
  const clauses = s.split(/[.;!?,]| mais | sauf | plutot | par contre | en revanche /);
  let offset = 0;
  for (const cl of clauses) {
    const w = cl.trim().split(' ').filter(Boolean); let neg = false; let softNeg = false; let ignore = false;
    const base = words.indexOf(w[0], offset); offset = base >= 0 ? base + w.length : offset;
    for (let i = 0; i < w.length; i++) {
      const gi = base + i;
      if (/^(sans|ni|aucun|aucune|eviter|evite|hors|excepte|jamais|oublie|oubliez|oublier)$/.test(w[i]) || (w[i] === 'pas' && w[i + 1] !== 'trop' && w[i + 1] !== 'forcement' && w[i + 1] !== 'mal') || (w[i] === 'rien' && w[i + 1] === 'de')) { neg = true; softNeg = false; }
      if (w[i] === 'pas' && w[i + 1] === 'trop') softNeg = true;
      if (w[i] === 'pas' && w[i + 1] === 'forcement') ignore = true;
      if (/^(veux|voudrais|plutot|mais|juste|seulement|quelque|surtout)$/.test(w[i]) && !/^(pas|ne)$/.test(w[i + 1] || '')) neg = false;
      if (used.has(gi) || !LX.has(w[i])) continue;
      let hit = null; for (const [ph, act] of LX.get(w[i])) { const n = ph.split(' ').length; if (w.slice(i, i + n).join(' ') === ph) { hit = [ph, act, n]; break; } }
      if (!hit) continue;
      const [ph, a, n] = hit; i += n - 1; posHits.add(ph); if (ignore) continue;
      const isNeg = neg && !a.neutral;
      if (a.violPos) { if (isNeg) violNeg = true, I.violenceTolerance = I.violenceTolerance || 'faible'; else if (!softNeg) violPos = true; continue; }
      if (a.viol && a.neutral) { violNeg = violNeg || a.viol === 'aucune'; I.violenceTolerance = a.viol; if (a.ex) I.excludedKeywordsEn.push(...a.ex); continue; }
      if (softNeg) { if (a.cx === 'elevee') I.complexity = 'moderee'; if (ph === 'long') I.maxRuntime = I.maxRuntime || 130; continue; }
      if (isNeg) {
        if (a.g) { I.negativeGenres.push(...a.g); I.positiveGenres = I.positiveGenres.filter(x => !a.g.includes(x)); }
        if (a.m && !a.g) { const mm = a.m.filter(x => !['rec', 'tdr', 'hum'].includes(x) || a.m.length === 1); I.undesiredEmotions.push(...mm); I.desiredEmotions = I.desiredEmotions.filter(x => !mm.includes(x)); }
        if (a.kw) { I.excludedKeywordsEn.push(...a.kw); I.negativeThemes.push(ph); }
        if (a.co) I.excludedCountries.push(...a.co);
        if (a.prov) I.providers = I.providers.filter(x => x !== a.prov);
        if (a.bw) { I.minYear = Math.max(I.minYear || 0, 1966); I.excludedKeywordsEn.push('black and white'); }
        if (a.kind === 'serie') I.kinds = ['film'];
        if (a.fam === 'connu') I.familiarity = 'meconnu';
        if (a.maxY) I.minYear = Math.max(I.minYear || 0, 1930);
        if (a.cx === 'elevee') I.complexity = 'faible';
        if (a.pace === 'lent') I.pace = 'rapide';
        continue;
      }
      if (a.g) { I.positiveGenres.push(...a.g); I.negativeGenres = I.negativeGenres.filter(x => !a.g.includes(x)); }
      if (a.g_soft) I.positiveGenres.push(...a.g_soft.filter(() => false));
      if (a.m) { I.desiredEmotions.push(...a.m); I.undesiredEmotions = I.undesiredEmotions.filter(x => !a.m.includes(x)); }
      if (a.avoid) I.undesiredEmotions.push(...a.avoid);
      if (a.kw) { I.keywordsEn.push(...a.kw); I.positiveThemes.push(...(a.fr && a.fr.length ? a.fr : [])); }
      if (a.fr && !a.kw) I.positiveThemes.push(...a.fr);
      if (a.vs) I.visualStyle.push(...a.vs);
      if (a.pace) I.pace = a.pace; if (a.cx && I.complexity !== 'faible') I.complexity = a.cx; if (a.cx === 'faible' && !posHits.has('intelligent')) I.complexity = 'faible';
      if (a.att) I.attention = a.att; if (a.ctx) I.viewingContext = a.ctx; if (a.fam) I.familiarity = a.fam; if (a.viol && !I.violenceTolerance) I.violenceTolerance = a.viol;
      if (a.kind) I.kinds = uniq([...(I.kinds.length ? I.kinds : []), a.kind]);
      if (a.prov) I.providers = uniq([...I.providers, a.prov]);
      if (a.co) I.countries = uniq([...I.countries, ...a.co]);
      if (a.la) I.languages = uniq([...I.languages, a.la]);
      if (a.maxY) I.maxYear = a.maxY; if (a.maxRt) I.maxRuntime = a.maxRt;
      if (a.bw && !I.maxYear) { I.maxYear = 1965; notes.push('noir et blanc ≈ avant 1966'); }
      if (a.rewatch) I.excludeWatched = false;
    }
  }
  // « intelligent » mais « devant lequel je peux manger » → complexité modérée
  if (posHits.has('intelligent') && I.attention === 'faible') I.complexity = 'moderee';
  // un film « japonais » + « anime » : on garde le pays ; « un film japonais qui n'est pas un anime » est traité par la négation
  if (/\bqui n est pas (un|une) (anime|animation|dessin anime)/.test(s)) { I.negativeGenres = uniq([...I.negativeGenres, 'an']); I.positiveGenres = I.positiveGenres.filter(g => g !== 'an'); }
  // « en espagnol » : langue, pas pays
  for (const [k, v] of Object.entries(LANG)) if (new RegExp(`\\ben ${k}\\b`).test(s)) { const c = CO[k]; if (c) I.countries = I.countries.filter(x => !c.split('|').includes(x)); }
  if (I.languages.includes('fr') && /\bfilm francais|cinema francais/.test(s)) I.languages = I.languages.filter(x => x !== 'fr');

  /* durées */
  const num = { une: 1, un: 1, deux: 2, trois: 3, quatre: 4 };
  const dur = [];
  for (const m of s.matchAll(/(\d{1,2})\s*h\s*(\d{1,2})?\b/g)) dur.push([+m[1] * 60 + (+m[2] || 0), m.index]);
  for (const m of s.matchAll(/\b(\d{2,3})\s*(min|minutes|mn|mins)\b/g)) dur.push([+m[1], m.index]);
  for (const m of s.matchAll(/\b(une|un|deux|trois|quatre|\d) heures?( et demie| et quart| trente)?\b/g)) dur.push([(num[m[1]] || +m[1]) * 60 + (m[2] ? (/demie|trente/.test(m[2]) ? 30 : 15) : 0), m.index]);
  for (const [v, at] of dur) {
    const before = s.slice(Math.max(0, at - 28), at); if (/(explication|video|attente|trajet|retard|route|train|vol|avion|cours|reunion|travail)\s+(de|d)?\s*$/.test(before)) continue;
    if (/(plus de|au moins|minimum|superieur a|plus que|depasse)\s*$/.test(before)) I.minRuntime = v;
    else if (/(j ai|on a|nous avons|dispose de|devant moi|seulement|que)\s*(environ |a peu pres |juste |maximum )?$/.test(before)) I.maxRuntime = v + 5;
    else I.maxRuntime = v;
  }
  if (!dur.length) {
    if (/\b(court|courts|pas long|rapide a regarder|vite vu|je me leve tot|pas beaucoup de temps|peu de temps)\b/.test(s) && !/court metrage/.test(s)) I.maxRuntime = I.maxRuntime || 110;
    if (/\bpas trop long/.test(s)) I.maxRuntime = 130;
    if (/\b(film long|tres long|fleuve|longs films|un long film)\b/.test(s)) I.minRuntime = I.minRuntime || 150;
  }
  if (I.minRuntime && I.maxRuntime && I.minRuntime >= I.maxRuntime) I.maxRuntime = 0;

  /* époques */
  const dec = (d) => { d = +d; return d < 100 ? (d <= 30 ? 2000 + d : 1900 + d) : d; };
  const decs = [...s.matchAll(/\bannees\s*((?:18|19|20)?\d0)\b/g)].map(m => dec(m[1]));
  for (const m of s.matchAll(/\b((?:19|20)?[0-9]0)s\b/g)) decs.push(dec(m[1]));
  if (decs.length) { const a = Math.min(...decs), b = Math.max(...decs); I.minYear = a; I.maxYear = b + 9; if (/annees 1800|\b18\d0s?\b|annees 18\d0/.test(s) || a < 1880) { I.minYear = a; I.maxYear = a + 99; } }
  const yr = [...s.matchAll(/\b(18[89]\d|19\d\d|20[0-3]\d)\b/g)].map(m => [+m[1], m.index]).filter(([y]) => !decs.some(d => y >= d && y <= d + 9));
  for (const [y, at] of yr) { const b = s.slice(Math.max(0, at - 16), at); if (/(avant|jusqu a|anterieur a)\s*$/.test(b)) I.maxYear = y - 1; else if (/(apres|depuis|a partir de|post)\s*$/.test(b)) I.minYear = y; else { I.minYear = y; I.maxYear = y; } }
  if (/annees 1800|\bdes 1800/.test(s)) { I.minYear = 1800; I.maxYear = 1899; }
  if (/\brecents?\b|\brecemment\b|\bnouveaute|\bactuel|\bdernierement/.test(s) && !/plus recent/.test(s) && !I.minYear) I.minYear = YEAR - 8;
  if (/\b(vieux film|vieux films|ancien|anciens|d antan|a l ancienne)\b/.test(s) && !I.maxYear) I.maxYear = 1979;
  // âge des enfants
  const age = s.match(/enfants? de (\d{1,2}) ans/); if (age) { I.viewingContext = 'famille'; I.violenceTolerance = +age[1] < 12 ? 'faible' : 'moderee'; if (+age[1] < 12) I.negativeGenres = uniq([...I.negativeGenres, 'ho']); }
  if (I.viewingContext === 'famille' && !I.negativeGenres.includes('ho') && !I.positiveGenres.includes('ho')) I.negativeGenres.push('ho');
  const CTXM = { couple: ['rom', 'tdr', 'dro', 'emo'], amis: ['dro', 'fou', 'ten', 'cer'], famille: ['rec', 'ave', 'dro', 'tdr'], seul: [] };
  if (I.viewingContext && !I.desiredEmotions.length && !follow) { I.desiredEmotions = CTXM[I.viewingContext].filter(m => !I.undesiredEmotions.includes(m)); if (I.viewingContext === 'famille') I.positiveGenres = uniq([...I.positiveGenres, 'fm', 'an', 'av'].filter(g => !I.negativeGenres.includes(g))); }
  if (/dimanche pluvieux|jour de pluie|il pleut/.test(s) && !I.desiredEmotions.length) I.desiredEmotions = ['mel', 'rec', 'tdr'];
  if (posHits.has('revoir') || /\brevoir\b/.test(s)) { I.excludeWatched = false; I.rewatch = true; }
  if (/\bfemme dans le role principal|\bhero(i|ï)ne\b|personnage principal feminin|une femme comme personnage principal/.test(s)) I.requiredElements.push('personnage principal féminin');

  /* intention */
  if (/surprends?[ -]moi|au hasard|n importe quoi de bien|fais moi decouvrir|etonne moi/.test(s) && I.intent !== 'choose_between') I.intent = 'surprise';
  if (I.intent === 'surprise' || /\bsurprends?\b/.test(s)) I.intent = 'surprise';
  if (I.violenceTolerance === 'aucune' && violPos) { I.needsClarification = true; I.clarificationQuestion = 'Vous parlez à la fois de violence et d\'absence de violence : préférez-vous un film intense mais sans violence montrée, ou un film franchement violent ?'; }
  if (violPos && !violNeg && !I.violenceTolerance) I.violenceTolerance = '';

  /* nettoyage et requête plein texte */
  for (const k of ['positiveGenres', 'negativeGenres', 'desiredEmotions', 'undesiredEmotions', 'positiveThemes', 'negativeThemes', 'keywordsEn', 'excludedKeywordsEn', 'visualStyle', 'countries', 'excludedCountries', 'excludedPeople', 'requiredElements', 'excludedElements']) I[k] = uniq(I[k]);
  I.countries = I.countries.filter(c => !I.excludedCountries.includes(c));
  I.desiredEmotions = I.desiredEmotions.filter(m => !I.undesiredEmotions.includes(m));
  const extra = words.filter((w, i) => !used.has(i) && w.length >= 5 && !STOP.has(w) && !LX.has(w) && !/\d/.test(w) && !/^(veux|voudrais|aimerais|cherche|regarde|envie|besoin|quelque|chose|vraiment|surtout|plutot|uniquement|seulement|forcement|probablement|completement|personnes|personne|partout|quelqu|ambiance|esthetique|atmosphere|histoire|filme|films|cette|celle|celui|autres|autre|faire|donne|donner|propose|proposer|pourrais|pouvez|pourriez|sois|obligee|oblige|regarder|explication|heures|minutes|semaine|dimanche|samedi|vendredi|fasse|mette|meurt|meurent|donne|rende|plaise|emmene|raconte|parle|parlent|passe|montre|puisse|aient|soient|serait|etre|avoir|aille|fasses|quand|comment|pourquoi|chose|choses|aussi|encore|apres|avant|pendant|depuis|toujours|souvent|jamais|beaucoup|vraiment|tellement)$/.test(w));
  I.searchQueryFr = uniq([...I.positiveThemes, ...extra]).join(' ').slice(0, 300);
  if (follow && prev?.searchQueryFr && !I.searchQueryFr) I.searchQueryFr = prev.searchQueryFr;

  /* rien compris : on demande au lieu d'inventer */
  const hasAny = I.positiveGenres.length || I.negativeGenres.length || I.desiredEmotions.length || I.keywordsEn.length || I.referenceMovies.length || I.people.length || I.maxRuntime || I.minRuntime || I.minYear || I.maxYear || I.countries.length || I.excludedCountries.length || I.languages.length || I.providers.length || I.visualStyle.length || I.intent === 'surprise' || I.choices.length >= 2 || I.viewingContext || I.familiarity || I.attention || I.violenceTolerance || I.kinds.length || I.undesiredEmotions.length || I.excludedKeywordsEn.length || I.replaceIndices.length || I.seenIndices.length || I.likeIndex || notes.length;
  if (!hasAny && !follow) {
    I.needsClarification = true;
    I.clarificationQuestion = /(l autre|le mec|la meuf|le truc|tu sais|celui ou|celui la|celui qui)/.test(s) ? 'Pouvez-vous me donner un détail sur ce film : un acteur, une scène, une époque ou le pays ? Vous pouvez aussi utiliser « J\'ai oublié le titre ».' : 'Pour vous proposer des films vraiment justes, dites-m\'en un peu plus : une ambiance, un genre, une durée, ou un film que vous avez aimé ?';
  }
  I.understood = understood(I);
  return { I, notes };
}

/* ---------- reformulation de ce qui a été compris (vouvoiement) ---------- */
const GFR = { dr: 'drame', co: 'comédie', th: 'thriller', sf: 'science-fiction', ho: 'horreur', ro: 'romance', ac: 'action', av: 'aventure', an: 'animation', gu: 'guerre', we: 'western', cr: 'policier', no: 'film noir', mu: 'comédie musicale', fa: 'fantastique', hi: 'film historique', do: 'documentaire', ex: 'cinéma expérimental', bi: 'biopic', fm: 'film familial' };
export const MFR = { mel: 'mélancolique', rom: 'romantique', inv: 'inventif', opp: 'oppressant', elg: 'élégant', tro: 'troublant', dro: 'drôle', rec: 'réconfortant', epi: 'épique', ang: 'angoissant', poe: 'poétique', con: 'contemplatif', sol: 'solaire', noi: 'sombre', fou: 'déjanté', ten: 'tendu', emo: 'bouleversant', ins: 'inspirant', nos: 'nostalgique', cer: 'cérébral', eff: 'effrayant', sat: 'satirique', mys: 'mystérieux', hum: 'humaniste', tdr: 'tendre', ave: 'aventureux', sen: 'sensuel' };
const join = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1);
const rtl = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : m + ' min';
export function understood(I) {
  if (I.intent === 'choose_between') return `Vous hésitez entre ${join(I.choices.map(c => c.title))}.`;
  if (I.intent === 'surprise' && !I.positiveGenres.length) return 'Vous voulez être surpris : je choisis des films très bien notés, en variant les genres et les époques.';
  const p = [];
  if (I.positiveGenres.length) p.push(join(I.positiveGenres.map(g => GFR[g])));
  if (I.desiredEmotions.length) p.push('ton ' + join(I.desiredEmotions.slice(0, 4).map(m => MFR[m])));
  if (I.positiveThemes.length) p.push('thèmes : ' + I.positiveThemes.slice(0, 5).join(', '));
  if (I.visualStyle.length) p.push('esthétique : ' + I.visualStyle.join(', '));
  if (I.referenceMovies.length) p.push('proche de ' + join(I.referenceMovies.map(r => r.title + (r.aspect ? ` (pour ${r.aspect})` : ''))));
  if (I.people.length) p.push(join(I.people.map(x => (x.style ? 'dans l\'esprit de ' : x.role === 'realisation' ? 'réalisé par ' : 'avec ') + x.name)));
  if (I.requiredElements.length) p.push(I.requiredElements.join(', '));
  if (I.maxRuntime) p.push('moins de ' + rtl(I.maxRuntime)); if (I.minRuntime) p.push('plus de ' + rtl(I.minRuntime));
  if (I.minYear && I.maxYear) p.push(I.minYear === I.maxYear ? 'sorti en ' + I.minYear : `entre ${I.minYear} et ${I.maxYear}`); else if (I.minYear) p.push('à partir de ' + I.minYear); else if (I.maxYear) p.push('jusqu\'à ' + I.maxYear);
  if (I.countries.length) p.push('pays : ' + I.countries.join(', ')); if (I.languages.length) p.push('langue : ' + I.languages.join(', ')); if (I.providers.length) p.push('sur ' + join(I.providers));
  if (I.viewingContext) p.push({ seul: 'à regarder seul', couple: 'à deux', amis: 'entre amis', famille: 'en famille' }[I.viewingContext]);
  if (I.rewatch) p.push('à revoir parmi vos films déjà vus');
  if (I.attention === 'faible') p.push('sans exiger une attention totale'); if (I.complexity === 'faible') p.push('pas prise de tête'); if (I.familiarity === 'meconnu') p.push('plutôt méconnu'); if (I.familiarity === 'connu') p.push('plutôt connu');
  if (I.pace) p.push('rythme ' + { lent: 'lent', modere: 'modéré', rapide: 'soutenu' }[I.pace]);
  if (I.violenceTolerance && I.violenceTolerance !== 'elevee') p.push({ aucune: 'sans violence', faible: 'peu violent', moderee: 'violence modérée au plus' }[I.violenceTolerance]);
  const gn = new Set(I.negativeGenres.map(g => GFR[g]));
  const n = [...I.negativeGenres.map(g => GFR[g]), ...I.negativeThemes.filter(t => !gn.has(t)).slice(0, 4), ...I.excludedCountries.map(c => 'films ' + c), ...I.excludedPeople];
  if (n.length) p.push('sans ' + join(uniq(n)));
  if (I.undesiredEmotions.length) p.push('rien de ' + join(I.undesiredEmotions.map(m => MFR[m])));
  return p.length ? 'Voici ce que j\'ai compris : ' + p.join(' ; ') + '.' : '';
}

/* ---------- conversation complète : on rejoue les messages de la personne ---------- */
export function parseConversation(C, messages, criteria, shown) {
  const users = messages.filter(m => m.role === 'user').map(m => m.content);
  if (!users.length) return { I: emptyIntent(), notes: [] };
  // l'interface envoie les critères actifs : ils sont la mémoire de la conversation
  const prev = criteria && typeof criteria === 'object' && Object.keys(criteria).length ? { ...emptyIntent(), ...criteria } : null;
  if (prev) return parseTurn(C, users.at(-1), prev, shown);
  let st = null, notes = [];
  for (const u of users) { const r = parseTurn(C, u, st, shown); st = r.I; notes = r.notes; }
  return { I: st, notes };
}

/* ---------- fusion : critères d'une IA + garde-fous du moteur maison ---------- */
export function mergeIntents(ai, loc) {
  const I = { ...emptyIntent(), ...ai };
  const U = k => I[k] = uniq([...(I[k] || []), ...(loc[k] || [])]);
  ['negativeGenres', 'excludedKeywordsEn', 'negativeThemes', 'excludedCountries', 'excludedPeople'].forEach(U);
  for (const k of ['maxRuntime', 'minRuntime', 'minYear', 'maxYear']) if (!I[k] && loc[k]) I[k] = loc[k];
  for (const k of ['countries', 'languages', 'people']) if (!(I[k] || []).length && (loc[k] || []).length) I[k] = loc[k];
  if (!I.referenceMovies.length && loc.referenceMovies.length) I.referenceMovies = loc.referenceMovies;
  const order = ['', 'elevee', 'moderee', 'faible', 'aucune']; if (order.indexOf(loc.violenceTolerance) > order.indexOf(I.violenceTolerance)) I.violenceTolerance = loc.violenceTolerance;
  I.positiveGenres = (I.positiveGenres || []).filter(g => !I.negativeGenres.includes(g));
  I.desiredEmotions = (I.desiredEmotions || []).filter(m => !(I.undesiredEmotions || []).includes(m));
  if (loc.rewatch) { I.rewatch = true; I.excludeWatched = false; }
  if (!I.replaceIndices.length) I.replaceIndices = loc.replaceIndices; if (!I.seenIndices.length) I.seenIndices = loc.seenIndices; if (!I.likeIndex) I.likeIndex = loc.likeIndex;
  return I;
}
