// Fige l'Ordo du Missel de 1962 (calendrier universel) dans ordo.json.
// Source : Divinum Officium (DivinumOfficium/divinum-officium, licence MIT), rubriques de 1960.
// - la page calendrier, un appel par mois : Célébration retenue, classe et couleur ;
// - les Laudes de chaque jour : toutes les Commémoraisons, que la page calendrier tronque à une seule.
// Usage : pnpm ordo --base http://localhost:8080 [--de 2026] [--a 2035]
// Environ 3 800 pages pour dix ans : il faut sa propre instance de Divinum Officium (le site public refuse les robots).
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { corriger } from "./ecarts.ts";

const { values } = parseArgs({ options: { de: { type: "string" }, a: { type: "string" }, base: { type: "string" } } });
const de = Number(values.de ?? 2026);
const a = Number(values.a ?? 2035);
const base = values.base;
if (!base) throw new Error("Donner l'adresse d'une instance de Divinum Officium : --base http://localhost:8080");
const VERSION = "version=Rubrics%201960%20-%201960";
const APPELS_SIMULTANES = 6;

const MOIS_LATINS = "Januarii|Februarii|Martii|Aprilis|Maji|Junii|Julii|Augusti|Septembris|Octobris|Novembris|Decembris";
/**
 * The name of a Célébration: spaces collapsed, and without the week of the month
 * that Divinum Officium appends after Pentecost (« Dominica X Post Pentecosten II. Augusti »), which
 * only says which Scripture is read at Matins.
 */
const cle = (nom: string) =>
  nom.replace(/\s+/g, " ").trim().replace(new RegExp(` [IV]+\\. (?:${MOIS_LATINS})$`), "");

// Couleur du titre sur la page calendrier → couleur liturgique. Sans couleur : blanc ; bleu : une fête
// de la Vierge, en blanc ; rose vif : Gaudete et Laetare.
const COULEURS: Record<string, string> = {
  "": "albus",
  blue: "albus",
  red: "ruber",
  green: "viridis",
  purple: "violaceus",
  deeppink: "roseus",
  grey: "niger",
};
const CLASSES: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 };
// Saint Pierre à la Conversion de saint Paul, saint Paul à la Chaire de saint Pierre et le 30 juin :
// une oraison du formulaire de la fête, pas une Célébration qui tombe ce jour-là.
const ORAISONS_DE_LA_FETE = new Set(["S. Petri Apostoli", "S. Pauli Apostoli"]);

async function lirePage(url: string): Promise<string> {
  for (let essai = 1; ; essai++) {
    try {
      const reponse = await fetch(url);
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      return await reponse.text();
    } catch (erreur) {
      if (essai === 3) throw new Error(`${url} : ${String(erreur)}`);
    }
  }
}

/** Jours d'un mois sur la page calendrier : date ISO → [Célébration, classe, couleur]. */
async function mois(annee: number, m: number): Promise<Map<string, [string, number, string]>> {
  const url = `${base}/cgi-bin/horas/kalendar.pl?${VERSION}&kmonth=${m}&kyear=${annee}`;
  const html = (await lirePage(url)).replace(/\n/g, "");
  const jours = new Map<string, [string, number, string]>();
  for (const [, ligne = ""] of html.matchAll(/<TR>([\s\S]*?)<\/TR>/gi)) {
    const date = /callbrevi\('(\d\d)-(\d\d)-(\d{4})'\)/.exec(ligne);
    if (!date) continue;
    // La Célébration retenue : le nom en gras, dans sa couleur, suivi de sa classe.
    const retenue =
      /<B><FONT\s*(?:COLOR="([a-z]+)")?\s*>([^<]*)<\/FONT><\/B><FONT SIZE='1' COLOR="maroon">&ensp;[^<]*?\b([IV]+)\. classis/i.exec(
        ligne,
      );
    const iso = `${date[3]}-${date[1]}-${date[2]}`;
    const couleur = COULEURS[retenue?.[1] ?? ""];
    const classe = CLASSES[retenue?.[3] ?? ""];
    if (!retenue?.[2] || !couleur || !classe) throw new Error(`Page calendrier illisible le ${iso} : ${ligne.slice(0, 300)}`);
    jours.set(iso, [cle(retenue[2]), classe, couleur]);
  }
  return jours;
}

/** Commémoraisons des Laudes d'un jour, dans leur ordre. */
async function commemoraisons(iso: string): Promise<string[]> {
  const [annee, m, j] = iso.split("-");
  const url = `${base}/cgi-bin/horas/officium.pl?command=prayLaudes&${VERSION}&lang1=Latin&lang2=Latin&content=1&date1=${m}-${j}-${annee}`;
  const html = await lirePage(url);
  if (!html.includes("Laudes")) throw new Error(`Laudes illisibles le ${iso}`);
  return [...html.matchAll(/<FONT COLOR="red"><I>Commemoratio ([^<]+)<\/I><\/FONT>/g)]
    .map(([, nom = ""]) => cle(nom))
    .filter((nom) => !ORAISONS_DE_LA_FETE.has(nom));
}

const jours = new Map<string, [string, number, string]>();
for (let annee = de; annee <= a; annee++) {
  for (let m = 1; m <= 12; m++) for (const [iso, jour] of await mois(annee, m)) jours.set(iso, jour);
}
const attendus = Math.round((Date.UTC(a + 1, 0, 1) - Date.UTC(de, 0, 1)) / 86400000);
if (jours.size !== attendus) throw new Error(`Page calendrier : ${jours.size} jours lus sur ${attendus}`);

const dates = [...jours.keys()].sort();
const comms = new Map<string, string[]>();
let suivant = 0;
await Promise.all(
  Array.from({ length: APPELS_SIMULTANES }, async () => {
    while (suivant < dates.length) {
      const iso = dates[suivant++] ?? "";
      comms.set(iso, await commemoraisons(iso));
    }
  }),
);

const sortie = {
  source: "Divinum Officium (DivinumOfficium/divinum-officium, licence MIT), rubriques de 1960",
  extrait: new Date().toISOString().slice(0, 10),
  // Date → [Célébration, classe, couleur, [Commémoraisons]], en noms latins.
  jours: Object.fromEntries(
    dates.map((iso) => {
      const jour = jours.get(iso);
      if (!jour) throw new Error(`Jour manquant : ${iso}`);
      return [iso, corriger(iso, [...jour, comms.get(iso) ?? []])];
    }),
  ),
};
const lignes = Object.entries(sortie.jours).map(([iso, jour]) => `  ${JSON.stringify(iso)}: ${JSON.stringify(jour)}`);
writeFileSync(
  new URL("../ordo.json", import.meta.url),
  `{\n"source": ${JSON.stringify(sortie.source)},\n"extrait": ${JSON.stringify(sortie.extrait)},\n"jours": {\n${lignes.join(",\n")}\n}}\n`,
);
console.log(`ordo.json : ${dates.length} jours, de ${de} à ${a}`);
