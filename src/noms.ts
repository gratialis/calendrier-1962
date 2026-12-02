// Noms français des jours, traduits du latin de Divinum Officium : un dictionnaire pour les saints et
// les fêtes (noms-fr.json), des règles pour les dimanches et les jours de semaine.
import noms from "../noms-fr.json" with { type: "json" };

const DICTIONNAIRE: Record<string, string | undefined> = noms;

const JOURS: Record<string, string> = {
  ii: "Lundi", secunda: "Lundi",
  iii: "Mardi", tertia: "Mardi",
  iv: "Mercredi", quarta: "Mercredi",
  v: "Jeudi", quinta: "Jeudi",
  vi: "Vendredi", sexta: "Vendredi",
};
const DATES = ["prima", "secunda", "tertia", "quarta", "quinta", "sexta", "septima", "octava", "nona", "decima", "undecima", "duodecima"];
const CHIFFRES: Record<string, number> = { I: 1, V: 5, X: 10 };
const ORDINAUX = [
  "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième",
  "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième",
  "dix-neuvième", "vingtième", "vingt et unième", "vingt-deuxième", "vingt-troisième", "vingt-quatrième",
];
/** Ce que compte une semaine ou un dimanche : « deuxième semaine … », « Deuxième dimanche … ». */
const TEMPS: [RegExp, string][] = [
  [/^Adventus$/, "de l’Avent"],
  [/^in Quadr(agesima)?$/, "de Carême"],
  [/^post Epiphaniam$/i, "après l’Épiphanie"],
  [/^post Octavam Paschæ$/, "après l’octave de Pâques"],
  [/^post Pascha$/i, "après Pâques"],
  [/^post Octavam Pentecostes$/, "après la Pentecôte"],
  [/^post Pentecosten$/i, "après la Pentecôte"],
];
const SAISONS: Record<string, string> = {
  Adventus: "de l’Avent",
  Quadragesimæ: "de Carême",
  Pentecostes: "de la Pentecôte",
  Septembris: "de septembre",
};
/** Une semaine ou un jour sans numéro. */
const SEMAINES: Record<string, string> = {
  "infra Hebd Passionis": "de la semaine de la Passion",
  "infra Hebdomadam Passionis": "de la semaine de la Passion",
  "infra Hebd Septuagesimæ": "de la semaine de la Septuagésime",
  "infra Hebd Sexagesimæ": "de la semaine de la Sexagésime",
  "infra Hebd Quinquagesimæ": "de la semaine de la Quinquagésime",
  "infra Hebd post Ascensionem": "de la semaine après l’Ascension",
  "post Ascensionem": "après l’Ascension",
  "post Cineres": "après les Cendres",
  "in Rogationibus": "des Rogations",
  "infra octavam Paschæ": "dans l’octave de Pâques",
  "infra octavam Pentecostes": "dans l’octave de la Pentecôte",
};

/** « XIV » → 14. */
function nombre(romain: string): number {
  const valeurs = [...romain].map((c) => CHIFFRES[c] ?? NaN);
  return valeurs.reduce((n, v, i) => (v < (valeurs[i + 1] ?? 0) ? n - v : n + v), 0);
}

/** « deuxième » ; le premier rang se donne au genre voulu. */
function ordinal(n: number, premier: string): string {
  const mot = n === 1 ? premier : ORDINAUX[n - 2];
  if (!mot) throw new Error(`Rang ${n} inconnu`);
  return mot;
}

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « de l’Avent », « de Carême »… */
const temps = (latin: string) => TEMPS.find(([motif]) => motif.test(latin))?.[1];

function parRegle(nom: string): string | undefined {
  const date = /^Die (\w+) Januarii$/.exec(nom);
  if (date?.[1]) {
    // Temps de Noël jusqu'au 5 janvier, de l'Épiphanie du 6 au 13 (rubriques de 1960, n. 72).
    const n = DATES.indexOf(date[1].toLowerCase()) + 1;
    return `${n} janvier, temps de ${n < 6 ? "Noël" : "l’Épiphanie"}`;
  }
  const octave = /^Diei ([IV]+) infra Octavam Nativitatis$/.exec(nom);
  if (octave?.[1]) return `${majuscule(ordinal(nombre(octave[1]), "premier"))} jour dans l’octave de la Nativité`;
  const dimanche = /^Dominica ([IVX]+) (.+)$/.exec(nom);
  if (dimanche?.[1] && dimanche[2]) {
    const quand = temps(dimanche[2]);
    return quand && `${majuscule(ordinal(nombre(dimanche[1]), "premier"))} dimanche ${quand}`;
  }
  const ferie = /^(?:(?:Feria|Die) (\w+)|Sabbato) (.+)$/.exec(nom);
  const reste = ferie?.[2];
  if (!ferie || !reste) return undefined;
  const jour = ferie[1] ? JOURS[ferie[1].toLowerCase()] : "Samedi";
  if (!jour) return undefined;
  const quatreTemps = /^Quattuor Temporum (\S+)$/.exec(reste);
  if (quatreTemps?.[1]) return SAISONS[quatreTemps[1]] && `${jour} des Quatre-Temps ${SAISONS[quatreTemps[1]]}`;
  if (SEMAINES[reste]) return `${jour} ${SEMAINES[reste]}`;
  const semaine = /^infra Hebd(?:omadam)? ([IVX]+) (.+)$/.exec(reste);
  if (!semaine?.[1] || !semaine[2]) return undefined;
  const n = nombre(semaine[1]);
  const quand = temps(semaine[2]);
  // La semaine du « 24e et dernier dimanche » est toujours la dernière, même quand l'année en compte plus.
  const rang = ordinal(n, "première") + (n === 24 ? " et dernière" : "");
  return quand && `${jour} de la ${rang} semaine ${quand}`;
}

/** Un dimanche après l'Épiphanie (ou sa semaine) célébré en fin d'année, faute de place en janvier. */
export const REPORTE = " (reporté)";
export const estApresEpiphanie = (latin: string) => /post Epiphaniam$/i.test(latin);

/** Le nom français d'un nom latin de l'Ordo. */
export function nomFrancais(latin: string): string {
  const nom = DICTIONNAIRE[latin] ?? parRegle(latin);
  if (!nom) throw new Error(`Pas de nom français pour « ${latin} »`);
  return nom;
}
