// Les calendriers diocésains de 1962, posés sur le calendrier universel : propres/<diocèse>.json dit ce
// que le diocèse célèbre à date fixe, et ce fichier applique les règles d'occurrence du Code des
// rubriques de 1960 (n. 91 à 114).
import meaux from "../propres/meaux.json" with { type: "json" };
import nimes from "../propres/nimes.json" with { type: "json" };
import versailles from "../propres/versailles.json" with { type: "json" };
import { genre } from "./rubriques.ts";

/** Le commun d'où vient la messe d'une fête propre, quand on n'a pas son propre texte. */
export type Commun =
  | "abbé"
  | "confesseur"
  | "confesseur pontife"
  | "dédicace"
  | "martyr"
  | "martyr pontife"
  | "plusieurs martyrs"
  | "sainte femme"
  | "vierge"
  | "Vierge Marie";

export interface FetePropre {
  latin: string;
  nom: string;
  classe: 1 | 2 | 3;
  couleur: "blanc" | "rouge";
  commun: Commun | null;
  /** Fête du Seigneur (la Dédicace) : elle prend la place d'un dimanche de IIe classe, sans le commémorer (n. 16). */
  duSeigneur?: boolean;
}

/** Une Commémoraison propre, ou le nom latin d'une Commémoraison du calendrier universel. */
type Memoire = string | { latin: string; nom: string };

export interface Propre {
  titre: string;
  source: string;
  lien: string;
  /**
   * « 01-16 » → la fête propre, et toutes les Commémoraisons que le livre donne ce jour-là. Sans fête,
   * la Célébration universelle reste.
   */
  jours: Record<string, { fete?: FetePropre; commemoraisons: Memoire[] } | undefined>;
}

export const PROPRES = { meaux, nimes, versailles } as unknown as Record<"meaux" | "nimes" | "versailles", Propre>;
export type Diocese = keyof typeof PROPRES;

/** Un jour, universel ou propre : la Célébration et ses Commémoraisons, en noms latins. */
export interface JourEnLatin {
  latin: string;
  classe: 1 | 2 | 3 | 4;
  commemoraisons: string[];
}
/** Ce que le diocèse célèbre : `fete` quand la Célébration du jour lui est propre. */
export type JourDiocesain = JourEnLatin & { fete: FetePropre | null };

const JOUR = 86400000;
// Les fêtes sans date fixe : du Temps, pour l'occurrence, comme les dimanches et les féries.
const MOBILES = new Set([
  "Sanctissimi Nominis Jesu",
  "Sanctæ Familiæ Jesu Mariæ Joseph",
  "In Ascensione Domini",
  "Festum Sanctissimi Corporis Christi",
  "Sacratissimi Cordis Domini Nostri Jesu Christi",
  "Domini Nostri Jesu Christi Regis",
  "Dominica Sanctissimæ Trinitatis",
  "Septem Dolorum Beatæ Mariæ Virginis",
  "Litaniæ majores",
]);
const duTemps = (latin: string) => genre(latin) !== "festum" || MOBILES.has(latin);
const estDimanche = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay() === 0;
const nomLatin = (m: Memoire) => (typeof m === "string" ? m : m.latin);

/** La fête propre l'emporte-t-elle sur ce jour du Temps (tableau de préséance, n. 91) ? */
function lEmporte(fete: FetePropre, { latin, classe }: JourEnLatin): boolean {
  if (fete.classe < classe) return true;
  // À égalité, seules cèdent les vigiles (n. 21 et 26 du tableau) et les féries de l'Avent jusqu'au 16 décembre (n. 25).
  return fete.classe === classe && (genre(latin) === "vigilia" || (classe === 3 && /Adventus/.test(latin)));
}

/** Combien de Commémoraisons la Célébration admet (n. 111) ; une seule, privilégiée, en Ire classe. */
function admises(iso: string, classe: number, temps: string[], autres: string[]): string[] {
  if (classe === 1) return temps.slice(0, 1);
  if (classe === 2) return [...temps, ...(estDimanche(iso) ? [] : autres)].slice(0, 1);
  return [...temps, ...autres].slice(0, 2);
}

/** Le jour `iso` avec la fête propre `fete`, et les Commémoraisons `memoires` que le livre y joint. */
function avecFete(iso: string, universel: JourEnLatin, fete: FetePropre, memoires: string[]): JourDiocesain {
  const temps = universel.commemoraisons.filter(duTemps);
  if (!duTemps(universel.latin)) return { ...fete, fete, commemoraisons: admises(iso, fete.classe, temps, memoires) };
  if (lEmporte(fete, universel)) {
    // Le jour du Temps qui cède est commémoré, sauf une férie de IVe classe, une vigile devant une
    // fête de Ire classe (n. 33), ou un dimanche devant une fête du Seigneur (n. 16).
    const omis =
      universel.classe === 4 || (fete.classe === 1 && genre(universel.latin) === "vigilia") || (estDimanche(iso) && fete.duSeigneur === true);
    return { ...fete, fete, commemoraisons: admises(iso, fete.classe, omis ? temps : [universel.latin, ...temps], memoires) };
  }
  // Un dimanche de IIe classe ne commémore qu'une fête de IIe classe (n. 111 b).
  const commemoree = estDimanche(iso) && universel.classe === 2 ? (fete.classe === 2 ? [fete.latin] : []) : null;
  return {
    ...universel,
    fete: null,
    commemoraisons: commemoree ? [...temps, ...commemoree].slice(0, 1) : admises(iso, universel.classe, temps, [fete.latin, ...memoires]),
  };
}

/** Le jour `iso` où le livre ne donne que des Commémoraisons : la Célébration universelle reste. */
function avecMemoires(iso: string, universel: JourEnLatin, memoires: string[]): JourDiocesain {
  const jour = { ...universel, fete: null };
  if (universel.classe === 1 || (estDimanche(iso) && universel.classe === 2)) return jour;
  const temps = universel.commemoraisons.filter(duTemps);
  // Sous une férie qui l'emporte (le Carême), la fête universelle du jour est déjà commémorée : elle passe devant.
  const empechee = duTemps(universel.latin) ? universel.commemoraisons.filter((c) => !duTemps(c) && !memoires.includes(c)) : [];
  return { ...jour, commemoraisons: admises(iso, universel.classe, temps, [...empechee, ...memoires]) };
}

/** Le calendrier d'un diocèse : `universel` lit un jour du calendrier universel, null hors de l'Ordo. */
export function jourDiocesain(iso: string, propre: Propre, universel: (iso: string) => JourEnLatin | null): JourDiocesain | null {
  const jour = universel(iso);
  if (!jour) return null;
  const reportee = Object.entries(propre.jours).find(([date, p]) => p?.fete?.classe === 1 && reportDe(`${iso.slice(0, 4)}-${date}`, p.fete, propre, universel) === iso);
  if (reportee?.[1]?.fete) return avecFete(iso, jour, reportee[1].fete, []);
  const du = propre.jours[iso.slice(5)];
  if (!du) return { ...jour, fete: null };
  const memoires = du.commemoraisons.map(nomLatin);
  return du.fete ? avecFete(iso, jour, du.fete, memoires) : avecMemoires(iso, jour, memoires);
}

/** Une fête de Ire classe empêchée passe au premier jour suivant qui n'est ni de Ire ni de IIe classe (n. 96) ; null si elle garde son jour. */
function reportDe(sede: string, fete: FetePropre, propre: Propre, universel: (iso: string) => JourEnLatin | null): string | null {
  const jour = universel(sede);
  if (!jour || !duTemps(jour.latin) || lEmporte(fete, jour)) return null;
  for (let t = Date.parse(`${sede}T12:00:00Z`) + JOUR; ; t += JOUR) {
    const iso = new Date(t).toISOString().slice(0, 10);
    const suivant = universel(iso);
    if (!suivant) return null;
    const classePropre = propre.jours[iso.slice(5)]?.fete?.classe ?? 4;
    if (Math.min(suivant.classe, classePropre) > 2) return iso;
  }
}

/** Les noms français des Célébrations et des Commémoraisons propres, par nom latin. */
export const nomsPropres = (propre: Propre): Map<string, string> =>
  new Map(
    Object.values(propre.jours).flatMap((j): [string, string][] => [
      ...(j?.fete ? [[j.fete.latin, j.fete.nom] as [string, string]] : []),
      ...(j?.commemoraisons ?? []).flatMap((m): [string, string][] => (typeof m === "string" ? [] : [[m.latin, m.nom]])),
    ]),
  );
