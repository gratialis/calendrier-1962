import { test } from "node:test";
import assert from "node:assert/strict";
import noms from "../noms-fr.json" with { type: "json" };
import type { Diocese } from "../src/index.ts";
import { DATES, jour, jourDuDiocese, PROPRES } from "../src/index.ts";

const DIOCESES = Object.keys(PROPRES) as Diocese[];
const lire = (iso: string, diocese: Diocese) => jourDuDiocese(iso, diocese) ?? assert.fail(iso);
/** « Sainte Geneviève, vierge · 3 · blanc · [Commémoraisons] » */
const dire = (iso: string, diocese: Diocese) => {
  const j = lire(iso, diocese);
  return [j.nom, j.classe, j.couleur, `[${j.commemoraisons.map((c) => c.nom).join(" ; ")}]`].join(" · ");
};

test("une fête de IIIe classe prend la place d'une férie ou d'un saint universel, commémoré si le livre le dit", () => {
  assert.equal(dire("2028-01-03", "versailles"), "Sainte Geneviève, vierge · 3 · blanc · []");
  assert.equal(dire("2027-02-04", "versailles"), "Sainte Jeanne de Valois, veuve · 3 · blanc · [Saint André Corsini, évêque et confesseur]");
  assert.deepEqual(lire("2027-02-04", "versailles").propre, { commun: "sainte femme" });
  assert.equal(lire("2027-02-05", "versailles").propre, null);
});

test("le patron du diocèse, Ire classe : avant le dimanche, qui reste commémoré", () => {
  assert.equal(dire("2030-08-25", "versailles"), "Saint Louis, roi de France et confesseur, patron principal du diocèse · 1 · blanc · [Onzième dimanche après la Pentecôte]");
  assert.deepEqual(lire("2027-08-25", "versailles").messe, { gloria: true, credo: true });
  assert.match(dire("2026-12-26", "meaux"), /^Saint Étienne, .* · 1 · rouge · \[Deuxième jour dans l’octave de la Nativité\]$/);
});

test("la dédicace de la cathédrale, fête du Seigneur : avant le dimanche, sans le commémorer (n. 16)", () => {
  assert.equal(dire("2028-11-12", "versailles"), "Dédicace de la cathédrale · 1 · blanc · []");
});

test("une fête de Ire classe empêchée par le Christ-Roi est reportée au lendemain (n. 96)", () => {
  assert.match(lire("2031-10-26", "nimes").nom, /Jésus-Christ Roi/);
  assert.equal(dire("2031-10-27", "nimes"), "Dédicace de la cathédrale · 1 · blanc · []");
  assert.notEqual(lire("2032-10-27", "nimes").nom, "Dédicace de la cathédrale");
});

test("sainte Jeanne d'Arc : sans Credo, commémorée un dimanche, omise à l'Ascension et dans l'octave de la Pentecôte", () => {
  for (const diocese of DIOCESES) {
    assert.match(dire("2028-05-30", diocese), /^Sainte Jeanne d’Arc, .* · 2 · blanc · \[Saint Félix Ier, pape et martyr\]$/);
    assert.deepEqual(lire("2028-05-30", diocese).messe, { gloria: true, credo: false });
    assert.match(dire("2027-05-30", diocese), /^Deuxième dimanche après la Pentecôte · 2 · vert · \[Sainte Jeanne d’Arc/);
    assert.equal(dire("2030-05-30", diocese), "Ascension du Seigneur · 1 · blanc · []");
    assert.match(dire("2034-05-30", diocese), /octave de la Pentecôte · 1 · rouge · \[\]$/);
  }
});

test("le Carême et les Quatre-Temps l'emportent sur une fête de IIIe classe ; l'Avent lui cède", () => {
  assert.match(dire("2027-02-18", "versailles"), /Carême · 3 · violet · \[Sainte Bernadette Soubirous, vierge ; Saint Siméon/);
  assert.match(dire("2027-09-22", "meaux"), /^Mercredi des Quatre-Temps de septembre · 2 · violet · \[Saints Saintin[^;]*\]$/);
  assert.equal(dire("2026-12-09", "meaux"), "Sainte Fare, vierge · 3 · blanc · [Mercredi de la deuxième semaine de l’Avent]");
});

test("deux saints de même nom ne se confondent pas : Guillaume de Paris le 6 avril, Guillaume de Verceil le 25 juin", () => {
  assert.equal(lire("2027-04-06", "versailles").nom, "Saint Guillaume de Paris, abbé");
  assert.equal(lire("2026-06-25", "versailles").nom, "Saint Guillaume, abbé");
});

test("une Commémoraison propre : avant les universelles, après le saint que le Carême empêche, jamais un dimanche", () => {
  assert.match(dire("2026-02-03", "nimes"), /\[Bienheureux Réginald de Saint-Gilles, confesseur ; Saint Blaise/);
  assert.match(dire("2035-02-09", "versailles"), /\[Saint Cyrille d’Alexandrie, [^;]* ; Saint Ansbert/);
  assert.match(dire("2027-07-02", "nimes"), /^Visitation .* · \[Saint Pierre de Luxembourg, confesseur\]$/);
  assert.equal(dire("2030-02-03", "nimes"), "Quatrième dimanche après l’Épiphanie · 2 · vert · []");
});

test("chaque jour de chaque diocèse : les Commémoraisons que la classe admet (n. 111), et l'universel hors des dates du Propre", () => {
  for (const diocese of DIOCESES) {
    for (const iso of DATES) {
      const { propre, ...j } = lire(iso, diocese);
      const admises = j.classe <= 2 ? 1 : 2;
      if (PROPRES[diocese].jours[iso.slice(5)]) assert.ok(j.commemoraisons.length <= admises, `${diocese} ${iso}`);
      else if (!propre) assert.deepEqual(j, jour(iso), `${diocese} ${iso}`);
    }
  }
});

test("les Commémoraisons universelles d'un Propre portent le nom de l'Ordo", () => {
  for (const diocese of DIOCESES)
    for (const [date, j] of Object.entries(PROPRES[diocese].jours))
      for (const m of j?.commemoraisons ?? []) if (typeof m === "string") assert.ok(m in noms, `${diocese} ${date} ${m}`);
});

test("le Credo d'une fête de IIe ou de IIIe classe (n. 475 et 476)", () => {
  const credo = (iso: string) => (jour(iso) ?? assert.fail(iso)).messe?.credo;
  for (const iso of ["2026-08-10", "2026-02-11", "2026-09-12", "2027-07-26"]) assert.equal(credo(iso), false, iso);
  for (const iso of ["2026-06-11", "2026-09-08", "2026-08-24", "2026-12-28"]) assert.equal(credo(iso), true, iso);
});
