// Écrit donnees/<année>.json depuis l'Ordo, et donnees/<diocèse>/<année>.json. Usage : pnpm generer
import { mkdirSync, writeFileSync } from "node:fs";
import type { Diocese, Jour } from "../src/index.ts";
import { DATES, jour, jourDuDiocese, PROPRES } from "../src/index.ts";

const parAnnee = Map.groupBy(DATES, (iso) => iso.slice(0, 4));

function ecrire(dossier: string, lire: (iso: string) => Jour | null) {
  mkdirSync(new URL(`../donnees/${dossier}`, import.meta.url), { recursive: true });
  for (const [annee, dates] of parAnnee) {
    const lignes = dates.map((iso) => `${JSON.stringify(iso)}: ${JSON.stringify(lire(iso))}`);
    writeFileSync(new URL(`../donnees/${dossier}${annee}.json`, import.meta.url), `{\n${lignes.join(",\n")}\n}\n`);
  }
}

ecrire("", jour);
for (const diocese of Object.keys(PROPRES) as Diocese[]) ecrire(`${diocese}/`, (iso) => jourDuDiocese(iso, diocese));
console.log(`donnees : ${[...parAnnee.keys()].join(", ")}, calendrier universel et ${Object.keys(PROPRES).join(", ")}`);
