# CuriosInfo

Site statique de comparaison des couvertures médiatiques : React + JSON, servi par Nginx. Node.js 22.12 minimum pour les outils locaux.

```sh
npm ci
npm run dev
```

Modifier `data/actors.json`, `data/topics.json` et `data/articles.json`, puis lancer `npm run publish:data` et recharger le navigateur. `data/mapactors.json` est conservé comme ressource d’enrichissement ; il n’est pas publié automatiquement.

```sh
npm run check
npm test
npm run publish:data
npm run build
npm start
```

La publication valide les données, retire les champs hors contrat et active un ensemble complet de fichiers. Une erreur conserve la publication précédente. Les anciens exports restent disponibles pour les pages déjà ouvertes.

Voir [COMMANDS.md](COMMANDS.md) pour la référence complète des commandes, et [DEPLOYMENT.md](DEPLOYMENT.md) pour Docker et le tunnel SSH. Le site public ne nécessite ni backend Express, ni PostgreSQL, ni administration. Ne jamais publier de secrets dans les données. Les articles de démonstration et le sujet « To delete afterward » sont conservés pour examen éditorial.

## Organisation

- `web/` : interface React, styles et ressources publiques.
- `shared/` : contrats Zod utilisés par le navigateur et la publication.
- `tools/` : validation, normalisation et publication JSON.
- `data/` : sources éditoriales.
- `tests/` : tests de publication.
- `deploy/`, `Dockerfile`, `compose.yaml` : déploiement statique.

En production, utiliser un dossier de contenu externe au clone Git et le monter dans le conteneur ponctuel de publication. Le conteneur Nginx voit uniquement les exports publics en lecture seule. La configuration Git est un dépôt unique, sans sous-module.

Collecte manuelle et préparation de revue : voir [COLLECTION.md](COLLECTION.md). Les candidats restent privés et ne sont pas publiés automatiquement.

Décisions éditoriales, simulation et import : voir [REVIEW.md](REVIEW.md).


Pour surveiller les comptes sociaux et les chaînes YouTube fournis, consulter [SOCIAL_COLLECTION.md](SOCIAL_COLLECTION.md). La collecte doit documenter les publications originales, pas seulement les mentions dans la presse.


## Format des textes publics

La synthèse et l’angle de traitement visent chacun 250 à 500 caractères. La synthèse donne les faits ; l’angle résume les grandes tendances par groupes documentés, leur convergence ou divergence, son axe et son intensité. Il évite les listes de noms et ne cite un acteur que pour une position qui se démarque, sans forcer d’exception. Voir [EDITORIAL.md](EDITORIAL.md). Les graphiques restent calculés à partir des publications liées.


## Collecte et tri dans un fichier unique

Les collecteurs alimentent `collection/collecting.json`. L’opérateur y prépare les rattachements, créations et rejets, puis utilise `npm run collect:apply -- --dry-run` et `npm run collect:apply`. Les éléments traités sortent du fichier après succès, sans perdre l’historique. Voir [COLLECTING.md](COLLECTING.md).
