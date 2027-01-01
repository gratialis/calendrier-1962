# Calendrier de 1962

Quel jour l'Église célèbre-t-elle selon le **Missel romain de 1962** ? Ce dépôt répond pour le calendrier universel, et pour trois diocèses de France.

## Ce qu'on y trouve

- **10 ans** : de 2026 à 2035.
- Pour chaque jour : le nom français et latin, la classe, la couleur, le temps, les commémoraisons, le Gloria et le Credo.

- **Trois diocèses** : Versailles, Meaux et Nîmes, avec leurs saints propres, sainte Jeanne d'Arc et sainte Thérèse patronnes secondaires de la France.

Il n'y a aucun texte de messe ni de prière.

## Utiliser les données

Rien à installer : un fichier par année, dans `donnees/` ; ceux d'un diocèse dans `donnees/versailles/`, `donnees/meaux/` et `donnees/nimes/`.

```json
// donnees/2026.json
"2026-12-25": {
  "nom": "Nativité du Seigneur",
  "latin": "In Nativitate Domini",
  "classe": 1,
  "genre": "fête",
  "couleur": "blanc",
  "temps": "Noël",
  "semaine": 0,
  "commemoraisons": [],
  "messe": { "gloria": true, "credo": true }
}
```

`messe` vaut `null` le Vendredi saint. `semaine` vaut 0 quand elle n'a pas de sens. Dans un diocèse, `propre` donne le commun de la messe quand la fête du jour lui est propre, et `null` sinon.

## Utiliser le moteur

Il faut Node 24.

```sh
pnpm install
pnpm test
pnpm generer
```

```ts
import { jour, jourDuDiocese } from "./src/index.ts";

jour("2026-12-25");
jourDuDiocese("2026-08-25", "versailles");
```

## D'où viennent les données

- `ordo.json` (nom, classe, couleur, commémoraisons) est lu sur [Divinum Officium](https://github.com/DivinumOfficium/divinum-officium), rubriques de 1960.
- Trois écarts au Code des rubriques de 1960 sont corrigés dans `scripts/ecarts.ts` : l'Annonciation reportée au 5 avril, les Litanies majeures et la couleur des Rogations.
- Pour relire l'ordo, il faut sa propre instance de Divinum Officium : `pnpm ordo --base http://localhost:8080`.
- Les noms français sont traduits de ces noms latins : un dictionnaire pour les saints et les fêtes (`noms-fr.json`), des règles pour les dimanches et les jours de semaine (`src/noms.ts`). Ils n'ont pas encore été relus par quelqu'un qui connaît bien ce missel : les corrections sont bienvenues.
- Le temps, la semaine, le Gloria et le Credo sont calculés dans `src/rubriques.ts`.
- Les calendriers des diocèses (`propres/`) sont recopiés à la main des Propres approuvés par la Congrégation des Rites après le Code des rubriques de 1960, numérisés sur archive.org : [Versailles, 1962](https://archive.org/details/propre-de-versailles-1962-1), [Nîmes, 1963](https://archive.org/details/propre-de-nimes-1963-breviaire-pars-prior), [Meaux, 1964](https://archive.org/details/propre-de-meaux-1965-breviaire). Seuls les noms, les dates et les classes en viennent.
- Ce que le diocèse célèbre quand deux fêtes tombent le même jour est calculé dans `src/propres.ts`, selon les n. 91 à 114 du Code. Les fêtes d'une seule ville ou d'une seule église (Pontoise, Saint-Germain, la dédicace de l'église propre le 6 novembre) n'y sont pas.
- Le diocèse de Versailles est celui de 1962 : il couvrait aussi ce qui est aujourd'hui l'Essonne et le Val-d'Oise.
- Une première version de ce travail suivait l'Ordo de la FSSPX (La Porte Latine). Elle a servi à vérifier celle-ci jour par jour. Les données publiées ici n'en viennent pas.

Ce n'est pas une publication officielle de l'Église.

## Licence

MIT. Celle de Divinum Officium est dans `LICENCES-TIERS.md`.
