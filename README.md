# Calendrier de 1962

Quel jour l'Église célèbre-t-elle selon le **Missel romain de 1962** ? Ce dépôt répond pour le calendrier universel.

## Ce qu'on y trouve

- **10 ans** : de 2026 à 2035.
- Pour chaque jour : le nom français et latin, la classe, la couleur, le temps, les commémoraisons, le Gloria et le Credo.

Il n'y a aucun texte de messe ni de prière, ni de fête propre à un pays ou à un diocèse.

## Utiliser les données

Rien à installer : un fichier par année, dans `donnees/`.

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

`messe` vaut `null` le Vendredi saint. `semaine` vaut 0 quand elle n'a pas de sens.

## Utiliser le moteur

Il faut Node 24.

```sh
pnpm install
pnpm test
pnpm generer
```

```ts
import { jour } from "./src/index.ts";

jour("2026-12-25");
```

## D'où viennent les données

- `ordo.json` (nom, classe, couleur, commémoraisons) est lu sur [Divinum Officium](https://github.com/DivinumOfficium/divinum-officium), rubriques de 1960.
- Trois écarts au Code des rubriques de 1960 sont corrigés dans `scripts/ecarts.ts` : l'Annonciation reportée au 5 avril, les Litanies majeures et la couleur des Rogations.
- Pour relire l'ordo, il faut sa propre instance de Divinum Officium : `pnpm ordo --base http://localhost:8080`.
- Les noms français sont traduits de ces noms latins : un dictionnaire pour les saints et les fêtes (`noms-fr.json`), des règles pour les dimanches et les jours de semaine (`src/noms.ts`). Ils n'ont pas encore été relus par quelqu'un qui connaît bien ce missel : les corrections sont bienvenues.
- Le temps, la semaine, le Gloria et le Credo sont calculés dans `src/rubriques.ts`.
- Une première version de ce travail suivait l'Ordo de la FSSPX (La Porte Latine). Elle a servi à vérifier celle-ci jour par jour. Les données publiées ici n'en viennent pas.

Ce n'est pas une publication officielle de l'Église.

## Licence

MIT. Celle de Divinum Officium est dans `LICENCES-TIERS.md`.
