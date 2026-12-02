import { test } from "node:test";
import assert from "node:assert/strict";
import { DATES, jour } from "../src/index.ts";

const lire = (iso: string) => jour(iso) ?? assert.fail(iso);

test("un jour : nom, classe, genre, couleur, temps, commémoraisons, messe", () => {
  assert.deepEqual(lire("2026-12-25"), {
    nom: "In Nativitate Domini",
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
  assert.match(lire("2026-02-01").nom, /Septuagesima/);
  assert.equal(lire("2026-02-01").couleur, "violet");
  assert.equal(lire("2026-02-01").messe?.gloria, false);
});

test("l'Annonciation tombée en Semaine sainte est transférée (5 avril 2027)", () => {
  assert.match(lire("2027-04-05").nom, /Annuntiatione/);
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
  assert.equal(lire("2026-03-04").commemoraisons.length, 2);
});

test("le Vendredi saint n'a pas de messe", () => {
  assert.equal(lire("2026-04-03").messe, null);
});

test("chaque jour de 2026 à 2035 se lit, sans trou ; null en dehors", () => {
  assert.equal(DATES.length, 3652);
  for (const iso of DATES) assert.ok(jour(iso), iso);
  assert.equal(jour("2036-01-01"), null);
});
