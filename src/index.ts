// Le calendrier du Missel de 1962 : l'universel, d'après l'Ordo figé dans ordo.json, et ceux des diocèses.
import ordo from "../ordo.json" with { type: "json" };
import { estApresEpiphanie, nomFrancais, REPORTE } from "./noms.ts";
import type { Commun, Diocese } from "./propres.ts";
import { jourDiocesain, nomsPropres, PROPRES } from "./propres.ts";
import { genre, messe, temps } from "./rubriques.ts";

export { PROPRES } from "./propres.ts";
export type { Commun, Diocese, Propre } from "./propres.ts";

export interface Jour {
  nom: string;
  /** Nom latin, tel que Divinum Officium l'écrit. */
  latin: string;
  classe: 1 | 2 | 3 | 4;
  genre: "dimanche" | "fête" | "férie" | "vigile" | "octave";
  couleur: string;
  temps: string;
  /** Semaine dans le temps liturgique ; 0 quand elle n'a pas de sens. */
  semaine: number;
  commemoraisons: { nom: string; latin: string }[];
  /** null le Vendredi saint, qui n'a pas de messe. */
  messe: { gloria: boolean; credo: boolean } | null;
}

const COULEURS: Record<string, string> = {
  albus: "blanc",
  ruber: "rouge",
  viridis: "vert",
  violaceus: "violet",
  roseus: "rose",
  niger: "noir",
};
const TEMPS: Record<string, string> = {
  A: "Avent",
  N: "Noël",
  E: "Temps après l’Épiphanie",
  S: "Septuagésime",
  C: "Carême",
  Q: "Temps de la Passion",
  P: "Temps pascal",
  U: "Temps après la Pentecôte",
};
const GENRES = { dominica: "dimanche", festum: "fête", feria: "férie", vigilia: "vigile", octava: "octave" } as const;

// The shape scripts/ordo.ts writes: date → [Célébration, classe, couleur, Commémoraisons].
const JOURS = ordo.jours as unknown as Record<string, [string, 1 | 2 | 3 | 4, string, string[]] | undefined>;

/** Un jour de l'Ordo en noms français, avec ce que les rubriques en déduisent. */
function composer(iso: string, latin: string, classe: Jour["classe"], couleur: string, commemoraisons: string[], nomme = nomFrancais): Jour {
  const [a = NaN, m = NaN, j = NaN] = iso.split("-").map(Number);
  const [codeTemps, semaine] = temps(a, m, j);
  const bits = messe(iso, latin, classe, codeTemps);
  const reporte = codeTemps === "U" && estApresEpiphanie(latin);
  return {
    nom: nomme(latin) + (reporte ? REPORTE : ""),
    latin,
    classe,
    genre: GENRES[genre(latin)],
    couleur,
    temps: lu(TEMPS, codeTemps, iso),
    semaine,
    commemoraisons: commemoraisons.map((c) => ({ nom: nomme(c), latin: c })),
    messe: bits < 0 ? null : { gloria: (bits & 1) === 1, credo: (bits & 2) === 2 },
  };
}

function lu(table: Record<string, string>, cle: string, iso: string): string {
  const valeur = table[cle];
  if (!valeur) throw new Error(`Ordo illisible le ${iso} : « ${cle} »`);
  return valeur;
}

/** Le jour liturgique d'une date « 2026-12-25 », ou null hors de la plage de l'Ordo. */
export function jour(iso: string): Jour | null {
  const trouve = JOURS[iso];
  if (!trouve) return null;
  const [latin, classe, couleur, commemoraisons] = trouve;
  return composer(iso, latin, classe, lu(COULEURS, couleur, iso), commemoraisons);
}

/** Un jour dans le calendrier d'un diocèse ; `propre` quand la Célébration du jour est la sienne. */
export type JourDuDiocese = Jour & { propre: { commun: Commun | null } | null };

/** Le jour liturgique d'une date dans un diocèse, selon son Propre et les rubriques de 1960. */
export function jourDuDiocese(iso: string, diocese: Diocese): JourDuDiocese | null {
  const universel = jour(iso);
  const noms = nomsPropres(PROPRES[diocese]);
  const j = jourDiocesain(iso, PROPRES[diocese], enLatin);
  if (!universel || !j) return null;
  const nomme = (latin: string) => noms.get(latin) ?? nomFrancais(latin);
  const compose = composer(iso, j.latin, j.classe, j.fete?.couleur ?? universel.couleur, j.commemoraisons, nomme);
  return { ...compose, propre: j.fete && { commun: j.fete.commun } };
}

const enLatin = (iso: string) => {
  const trouve = JOURS[iso];
  return trouve ? { latin: trouve[0], classe: trouve[1], commemoraisons: trouve[3] } : null;
};

/** Les dates de l'Ordo, dans l'ordre. */
export const DATES: readonly string[] = Object.keys(JOURS).sort();
