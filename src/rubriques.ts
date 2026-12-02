// Ce que l'Ordo ne dit pas : le temps liturgique, la semaine, le Gloria et le Credo du Missel de 1962.

const JOUR = 86400000;

/** Dimanche de Pâques (comput grégorien), en millisecondes UTC. */
function paques(a: number): number {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100;
  const e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4;
  const m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
  const x = i + m - 7 * n + 114;
  return Date.UTC(a, Math.floor(x / 31) - 1, (x % 31) + 1);
}

/**
 * Temps liturgique de 1962 et semaine dans ce temps (0 = sans objet).
 * Codes : A Avent, N Noël, E après l'Épiphanie, S Septuagésime, C Carême,
 * Q Passion (1 = semaine de la Passion, 2 = Semaine sainte), P pascal
 * (0 = octave de Pâques, 7 = octave de la Pentecôte), U après la Pentecôte.
 */
export function temps(annee: number, mois: number, jour: number): [string, number] {
  const t = Date.UTC(annee, mois - 1, jour);
  const E = paques(annee);
  const noel = Date.UTC(annee, 11, 25);
  const avent = noel - ((new Date(noel).getUTCDay() || 7) + 21) * JOUR;
  const semaines = (depuis: number) => Math.floor((t - depuis) / (7 * JOUR));
  if (t >= noel || t < Date.UTC(annee, 0, 14)) return ["N", 0];
  if (t >= avent) return ["A", semaines(avent) + 1];
  if (t >= E + 56 * JOUR) return ["U", semaines(E + 49 * JOUR)];
  if (t >= E) return ["P", semaines(E)];
  if (t >= E - 14 * JOUR) return ["Q", t < E - 7 * JOUR ? 1 : 2];
  if (t >= E - 46 * JOUR) return ["C", t >= E - 42 * JOUR ? semaines(E - 42 * JOUR) + 1 : 0];
  if (t >= E - 63 * JOUR) return ["S", 0];
  const epiphanie = Date.UTC(annee, 0, 6);
  const dimanche = epiphanie + (7 - new Date(epiphanie).getUTCDay()) * JOUR;
  return ["E", semaines(dimanche) + 1];
}

/**
 * Genre liturgique d'une Célébration, d'après son nom latin dans Divinum Officium : le Gloria et le
 * Credo en dépendent. Vérifié sur 2026-2035 contre le genre que donnait l'Ordo de la FSSPX.
 */
export function genre(cle: string): "dominica" | "festum" | "feria" | "vigilia" | "octava" {
  if (cle === "Dominica Sanctissimæ Trinitatis") return "festum";
  if (cle === "In Commemoratione Omnium Fidelium Defunctorum") return "feria";
  if (cle.startsWith("Dominica")) return "dominica";
  if (/Vigilia/i.test(cle)) return "vigilia";
  // Les Quatre-Temps de Pentecôte tombent dans son octave.
  if (/infra octavam|Sabbato in Albis|Quattuor Temporum Pentecostes/i.test(cle)) return "octava";
  if (/^(Feria|Sabbato)|^Die .* Januarii$|Quattuor Temporum|Sanctæ Mariæ Sabbato|Cineres/i.test(cle)) return "feria";
  return "festum";
}

// Gloria et Credo de la messe du jour, selon les rubriques de 1960 (n. 431 et 471), d'après le
// genre de la Célébration. Ils suivent la messe que donne Divinum Officium.
const CLE = {
  jeudiSaint: "Feria Quinta in Cena Domini",
  vendrediSaint: "Feria Sexta in Passione et Morte Domini",
  samediSaint: "Sabbato Sancto",
  defunts: "In Commemoratione Omnium Fidelium Defunctorum",
};
// Écarts à la règle des classes, tels que Divinum Officium les donne. IIe classe sans Credo : sainte Anne, saint Joachim (deux graphies).
// IIIe classe avec Credo : saint Barnabé, apôtre ; Apparition de Lourdes ; Saint Nom de Marie.
const IIE_CLASSE_SANS_CREDO = new Set([
  "S. Annæ Matris B.M.V.",
  "S. Joachim Confessoris, Patris B. M. V.",
  "S. Ioachim Confessoris, Patris B. M. V.",
]);
const IIIE_CLASSE_AVEC_CREDO = new Set([
  "S. Barnabæ Apostoli",
  "In Apparitione Beatæ Mariæ Virginis Immaculatæ",
  "S. Nominis Beatæ Mariæ Virginis",
]);
// Dimanches sans Gloria : Avent, Septuagésime, Carême, Passion.
const TEMPS_SANS_GLORIA = new Set(["A", "S", "C", "Q"]);
// Féries avec Gloria : celles où l'Office dit le Te Deum, au temps de Noël et au temps pascal.
const TEMPS_DU_TE_DEUM = new Set(["N", "P"]);

/** Bits de la messe du jour : 1 Gloria, 2 Credo ; -1 pas de messe (Vendredi saint). */
export function messe(date: string, cle: string, classe: number, codeTemps: string): number {
  if (cle === CLE.vendrediSaint) return -1;
  if (cle === CLE.defunts) return 0;
  // Messe du soir du Jeudi saint et Vigile pascale : Gloria, sans Credo.
  if (cle === CLE.jeudiSaint || cle === CLE.samediSaint) return 1;
  // Lundi et mardi des Rogations : la messe des Rogations, en violet, sans Gloria ni Credo.
  if (cle.endsWith("in Rogationibus")) return 0;
  const g = genre(cle);
  // Sainte Marie le samedi : une férie, mais une messe de la Vierge, avec Gloria.
  // Vigiles et féries : Gloria au temps de Noël et au temps pascal seuls (vigiles de l'Ascension
  // et de la Pentecôte).
  const gloria =
    g === "dominica"
      ? !TEMPS_SANS_GLORIA.has(codeTemps)
      : g === "festum" || g === "octava" || cle === "Sanctæ Mariæ Sabbato"
        ? true
        : TEMPS_DU_TE_DEUM.has(codeTemps);
  // Le Credo de tout dimanche, même quand une fête en prend la place.
  const dimanche = new Date(`${date}T12:00:00Z`).getUTCDay() === 0;
  const credo =
    dimanche ||
    g === "octava" ||
    (g === "festum" &&
      (classe === 1 ||
        (classe === 2 && !IIE_CLASSE_SANS_CREDO.has(cle)) ||
        (classe === 3 && IIIE_CLASSE_AVEC_CREDO.has(cle))));
  return (gloria ? 1 : 0) + (credo ? 2 : 0);
}
