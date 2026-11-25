# Format éditorial des sujets

Chaque fiche présente deux textes courts, chacun visant 250 à 500 caractères, espaces et ponctuation compris. Le titre est compté séparément. La cible est éditoriale : ne pas remplir artificiellement un texte ni tronquer une nuance essentielle pour satisfaire un compteur.

## Synthèse

Répondre à « de quoi parle-t-on ? » : faits essentiels, acteurs, lieu/date si utiles, état de l’événement. Distinguer un fait établi, une déclaration attribuée et une hypothèse d’enquête. Éviter les avis, l’analyse du traitement et les détails secondaires.

## Angle de traitement

Répondre à « quelles grandes tendances se dégagent, entre quels groupes et sur quel axe ? ». Privilégier les mouvements collectifs observés dans les publications : convergences, divergences, cadrages dominants et intensité du clivage. Éviter l’énumération d’acteurs, qui surreprésente les noms cités et invisibilise les autres. Conserver la cible de 250 à 500 caractères.

Choisir les groupes utiles au sujet, sans liste fermée ni obligation de les faire tous apparaître : droite, gauche, centre, écologistes, communistes, anarchistes ; presse éditoriale, télévision, radio, presse indépendante ; responsables politiques, influenceurs, universitaires ; mouvements féministes, ouvriers, citadins, habitants des campagnes ou des régions, par exemple. Ces catégories peuvent se recouper. Leur pertinence et les positions comparées doivent être documentées par le corpus : ne pas déduire une opinion du seul classement politique, du métier, du genre ou du lieu de vie, ni inférer une appartenance sociale ou géographique. Ne pas assimiler une poignée de publications à l’avis de tout un groupe ; préciser « une partie de… » ou « dans les publications consultées » si nécessaire. Si les éléments ne permettent pas d’identifier une tendance collective, le dire plutôt que forcer un regroupement.

Citer un acteur seulement si sa prise de position apporte une nuance saillante : expression particulièrement forte, position singulière ou divergence documentée avec son groupe. Une rupture avec sa ligne habituelle doit elle aussi être étayée ; les axes de la cartographie ne suffisent pas à l’établir. Aucune citation nominative n’est obligatoire.

Utiliser faible, modéré ou marqué/fort seulement si le corpus le permet ; sinon indiquer que le clivage n’est pas établi. Distinguer un désaccord entre groupes d’une simple différence de cadrage ou de format entre médias. Ne pas créer une opposition gauche/droite ou une unanimité artificielle.

Éviter les inventaires de liens, décomptes de publications, répétitions de la synthèse et longs développements méthodologiques. Conserver les preuves et limites détaillées dans le dossier de revue. Une réserve indispensable peut rester en une formule courte dans le texte public. Ne pas extrapoler aux médias absents du corpus.

## Graphiques et publications

La cartographie et les sources documentées par type dérivent des publications liées au sujet et de leurs acteurs, sans comptage à partir du texte éditorial. Les cartes de publications restent aussi complètes que possible. Le raccourcissement des textes n’entraîne aucune suppression de lien ni modification des axes politiques des acteurs.

## Patrimoine et rédaction future

Les cinq dossiers sourcés présents au 11 novembre 2026 ont été harmonisés dans cette fourchette. Les anciennes fiches retraites/municipales sont des données de démonstration avec des liens example.com ; leurs textes ne sont pas étoffés avec des faits ou des opinions inventés. La règle s’applique aux nouvelles rédactions et révisions de dossiers sourcés.


## Périmètre et classement

Publier uniquement des sujets de société à portée politique : politiques publiques, institutions, droits, rapports sociaux, économie, environnement, justice, médias ou relations internationales. Une convergence d’avis est recevable ; ne pas inventer un clivage. Un résultat sportif, une prouesse technique ou un bulletin météo ne suffisent pas sans dimension politique documentée.

Chaque sujet porte une `category` : `politique`, `social`, `economie`, `international`, `environnement`, `justice`, `medias` ou `societe`. Choisir le thème dominant ; conserver les autres dimensions dans les textes. `editorialStatus` vaut `published` ou `archived`. Une archive reste dans les JSON sources, mais ne figure ni dans l’index ni dans les fiches de la publication active. Pour la réactiver, documenter sa pertinence et passer explicitement à `published`. Les anciennes données de démonstration non sourcées restent archivées.

`startAt` désigne le début du sujet (date de l’événement connue, sinon première publication liée). `created_at` sert de secours si cette date manque ; une simple révision ne rajeunit pas le dossier. La Une choisit, indépendamment des filtres de liste, le sujet publié de moins de sept jours ayant le plus de publications liées ; égalité départagée par la date de début puis l’identifiant. En l’absence de candidat, elle n’est pas affichée. Le compteur `articleCount` est calculé par la publication, jamais saisi manuellement.
