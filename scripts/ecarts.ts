// Là où Divinum Officium s'écarte du Code des rubriques de 1960 : corrigé à la génération de l'ordo.
import { paques } from "../src/rubriques.ts";

/** Un jour de l'ordo : [Célébration, classe, couleur, Commémoraisons], en noms latins. */
export type JourLatin = [string, number, string, string[]];

const LITANIES_MAJEURES = "Litaniæ majores";
const JOUR = 86400000;

/**
 * Le 25 avril, jour des Litanies majeures ; le mardi de Pâques quand le 25 avril est le dimanche ou
 * le lundi de Pâques (n. 80).
 */
function litaniesMajeures(annee: number): string {
  const avril = Date.UTC(annee, 3, 25);
  const jours = (avril - paques(annee)) / JOUR;
  return new Date(jours === 0 || jours === 1 ? paques(annee) + 2 * JOUR : avril).toISOString().slice(0, 10);
}

// Un dimanche, ou une férie de l'Avent, du Carême et de la Passion : les seules Commémoraisons
// privilégiées que Divinum Officium donne un jour de Ire classe.
const PRIVILEGIEE = /^Dominica|(?:Adventus|Quadragesima|Passionis)$/;

/** Le jour `iso` de Divinum Officium, corrigé. Corriger deux fois ne change rien. */
export function corriger(iso: string, [nom, classe, couleur, commemoraisons]: JourLatin): JourLatin {
  // Un jour de Ire classe n'admet qu'une Commémoraison privilégiée (n. 111) : saint Vincent Ferrier
  // ne se dit pas quand l'Annonciation, reportée, tombe le 5 avril.
  let comms = classe === 1 ? commemoraisons.filter((c) => PRIVILEGIEE.test(c) || c === LITANIES_MAJEURES) : commemoraisons;
  // Les Litanies majeures se disent à la messe seule (n. 81) : les Laudes, d'où viennent les
  // Commémoraisons, n'en parlent pas. Commémoraison privilégiée (n. 109), elle passe en premier ; un
  // dimanche, elle prend à la messe la place de saint Marc (n. 111), qui reste aux Laudes.
  if (iso === litaniesMajeures(Number(iso.slice(0, 4)))) comms = [LITANIES_MAJEURES, ...comms.filter((c) => c !== LITANIES_MAJEURES)];
  // Lundi et mardi des Rogations : une férie du temps pascal, en blanc. Le violet est celui de la
  // messe des Rogations, liée à la procession (n. 88).
  return [nom, classe, nom.endsWith("in Rogationibus") ? "albus" : couleur, comms];
}
