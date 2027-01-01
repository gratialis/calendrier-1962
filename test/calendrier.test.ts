import { test } from "node:test";
import assert from "node:assert/strict";
import ordo from "../ordo.json" with { type: "json" };
import type { JourLatin } from "../scripts/ecarts.ts";
import { corriger } from "../scripts/ecarts.ts";
import { DATES, jour } from "../src/index.ts";

const lire = (iso: string) => jour(iso) ?? assert.fail(iso);

test("un jour : nom, classe, genre, couleur, temps, commémoraisons, messe", () => {
  assert.deepEqual(lire("2026-12-25"), {
    nom: "Nativité du Seigneur",
    latin: "In Nativitate Domini",
    classe: 1,
    genre: "fête",
    couleur: "blanc",
    temps: "Noël",
    semaine: 0,
    commemoraisons: [],
    messe: { gloria: true, credo: true },
  });
});

test("la Septuagésime passe avant le dimanche après l'Épiphanie", () => {
  assert.match(lire("2026-02-01").nom, /Septuagésime/);
  assert.equal(lire("2026-02-01").couleur, "violet");
  assert.equal(lire("2026-02-01").messe?.gloria, false);
});

test("l'Annonciation tombée en Semaine sainte est transférée (5 avril 2027)", () => {
  assert.match(lire("2027-04-05").nom, /^Annonciation/);
  assert.equal(lire("2027-04-05").classe, 1);
});

test("les couleurs du temporal", () => {
  assert.equal(lire("2026-03-15").couleur, "rose"); // Lætare
  assert.equal(lire("2026-12-13").couleur, "rose"); // Gaudete
  assert.equal(lire("2026-04-03").couleur, "noir"); // Vendredi saint
  assert.equal(lire("2026-11-02").couleur, "noir"); // Défunts
  assert.equal(lire("2026-05-24").couleur, "rouge"); // Pentecôte
  assert.equal(lire("2026-09-27").couleur, "vert");
});

test("les temps et leurs semaines", () => {
  const temps = (iso: string) => [lire(iso).temps, lire(iso).semaine];
  assert.deepEqual(temps("2026-01-14"), ["Temps après l’Épiphanie", 1]);
  assert.deepEqual(temps("2026-03-15"), ["Carême", 4]);
  assert.deepEqual(temps("2026-03-22"), ["Temps de la Passion", 1]);
  assert.deepEqual(temps("2026-09-28"), ["Temps après la Pentecôte", 18]);
  assert.deepEqual(temps("2026-12-13"), ["Avent", 3]);
});

test("plusieurs commémoraisons le même jour (4 mars 2026)", () => {
  assert.equal(lire("2026-03-04").commemoraisons.map((c) => c.nom).join(" ; "), "Saint Casimir, confesseur ; Saint Lucius Ier, pape et martyr");
});

test("le Vendredi saint n'a pas de messe", () => {
  assert.equal(lire("2026-04-03").messe, null);
});

test("chaque jour de 2026 à 2035 se lit, sans trou ; null en dehors", () => {
  assert.equal(DATES.length, 3652);
  for (const iso of DATES) assert.ok(jour(iso), iso);
  assert.equal(jour("2036-01-01"), null);
});

const RANGS = ["", "première", "deuxième", "troisième", "quatrième", "cinquième"];

test("le nom français dit le vrai jour de la semaine et la vraie semaine", () => {
  const jours = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  for (const iso of DATES) {
    const { nom, semaine, temps, genre } = lire(iso);
    const vrai = jours[new Date(`${iso}T12:00:00Z`).getUTCDay()];
    const dit = jours.find((j) => nom.startsWith(`${j} `));
    if (dit) assert.equal(dit, vrai, `${iso} ${nom}`);
    if (/ dimanche /.test(nom)) assert.equal(vrai, "Dimanche", `${iso} ${nom}`);
    const n = /de la (\S+) semaine (de l’Avent|de Carême|après l’octave de Pâques)/.exec(nom);
    if (n) assert.equal(RANGS.indexOf(n[1] ?? ""), semaine, `${iso} ${nom} (${temps}, ${genre})`);
  }
});

test("un dimanche après l'Épiphanie célébré en novembre est dit reporté, et lui seul", () => {
  assert.equal(lire("2026-11-08").nom, "Cinquième dimanche après l’Épiphanie (reporté)");
  for (const iso of DATES) {
    const { nom } = lire(iso);
    if (/après l’Épiphanie/.test(nom)) assert.equal(nom.endsWith(" (reporté)"), Number(iso.slice(5, 7)) >= 10, `${iso} ${nom}`);
  }
});

test("la semaine du dernier dimanche après la Pentecôte est la dernière", () => {
  assert.equal(lire("2026-11-22").nom, "Vingt-quatrième et dernier dimanche après la Pentecôte");
  assert.equal(lire("2026-11-27").nom, "Vendredi de la vingt-quatrième et dernière semaine après la Pentecôte");
});

test("un jour de Ire classe n'a pas la commémoraison d'un saint (Annonciation reportée au 5 avril)", () => {
  assert.deepEqual(lire("2027-04-05").commemoraisons, []);
  assert.deepEqual(lire("2032-04-05").commemoraisons, []);
  // Une férie de Carême, privilégiée, y reste.
  assert.equal(lire("2026-03-19").commemoraisons.length, 1);
});

test("les Litanies majeures, le 25 avril, avant les autres commémoraisons", () => {
  const noms = (iso: string) => lire(iso).commemoraisons.map((c) => c.nom);
  assert.deepEqual(noms("2026-04-25"), ["Litanies majeures"]);
  assert.deepEqual(noms("2030-04-25"), ["Litanies majeures"]); // jeudi de Pâques
  assert.deepEqual(noms("2027-04-25"), ["Litanies majeures", "Saint Marc, évangéliste"]); // dimanche
  // Pâques le 25 avril 2038 : reportées au mardi.
  assert.deepEqual(corriger("2038-04-25", ["Dominica Resurrectionis", 1, "albus", []])[3], []);
  assert.deepEqual(corriger("2038-04-27", ["Die III infra octavam Paschæ", 1, "albus", []])[3], ["Litaniæ majores"]);
});

test("lundi et mardi des Rogations : la férie pascale, en blanc, avec Gloria et sans Credo", () => {
  for (const iso of ["2027-05-03", "2028-05-22", "2028-05-23"]) {
    assert.equal(lire(iso).couleur, "blanc", iso);
    assert.deepEqual(lire(iso).messe, { gloria: true, credo: false }, iso);
  }
});

test("l'ordo figé contient déjà les corrections de ecarts.ts", () => {
  for (const [iso, j] of Object.entries(ordo.jours as unknown as Record<string, JourLatin>)) assert.deepEqual(corriger(iso, j), j, iso);
});
