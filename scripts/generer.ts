// Écrit donnees/<année>.json depuis l'Ordo. Usage : pnpm generer
import { mkdirSync, writeFileSync } from "node:fs";
import { DATES, jour } from "../src/index.ts";

mkdirSync(new URL("../donnees/", import.meta.url), { recursive: true });
const parAnnee = Map.groupBy(DATES, (iso) => iso.slice(0, 4));
for (const [annee, dates] of parAnnee) {
  const lignes = dates.map((iso) => `${JSON.stringify(iso)}: ${JSON.stringify(jour(iso))}`);
  writeFileSync(new URL(`../donnees/${annee}.json`, import.meta.url), `{\n${lignes.join(",\n")}\n}\n`);
}
console.log(`donnees : ${[...parAnnee.keys()].join(", ")}`);
