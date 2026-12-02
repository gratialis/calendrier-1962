// Le calendrier universel du Missel de 1962, d'après l'Ordo figé dans ordo.json.
import ordo from "../ordo.json" with { type: "json" };
import { estApresEpiphanie, nomFrancais, REPORTE } from "./noms.ts";
import { genre, messe, temps } from "./rubriques.ts";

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

/** Le jour liturgique d'une date « 2026-12-25 », ou null hors de la plage de l'Ordo. */
export function jour(iso: string): Jour | null {
  const trouve = JOURS[iso];
  if (!trouve) return null;
  const [latin, classe, couleur, commemoraisons] = trouve;
  const [a = NaN, m = NaN, j = NaN] = iso.split("-").map(Number);
  const [codeTemps, semaine] = temps(a, m, j);
  const bits = messe(iso, latin, classe, codeTemps);
  const lu = (table: Record<string, string>, cle: string) => {
    const valeur = table[cle];
    if (!valeur) throw new Error(`Ordo illisible le ${iso} : « ${cle} »`);
    return valeur;
  };
  const reporte = codeTemps === "U" && estApresEpiphanie(latin);
  return {
    nom: nomFrancais(latin) + (reporte ? REPORTE : ""),
    latin,
    classe,
    genre: GENRES[genre(latin)],
    couleur: lu(COULEURS, couleur),
    temps: lu(TEMPS, codeTemps),
    semaine,
    commemoraisons: commemoraisons.map((c) => ({ nom: nomFrancais(c), latin: c })),
    messe: bits < 0 ? null : { gloria: (bits & 1) === 1, credo: (bits & 2) === 2 },
  };
}

/** Les dates de l'Ordo, dans l'ordre. */
export const DATES: readonly string[] = Object.keys(JOURS).sort();
