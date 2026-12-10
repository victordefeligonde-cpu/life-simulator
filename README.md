# Life Simulator

Une vie simulée en 3D dans le vrai Clermont-Ferrand, avec ses bus et son tram. Le personnage décide de tout tout seul, et l'application cherche la routine qui rapporte le plus : heure de coucher, récup, salle, travail.

Dans « Sa semaine », on saisit les devoirs, les contrôles, les sorties et les rendez-vous. La meilleure semaine se calcule toute seule, heure par heure, et s'ajoute au calendrier du téléphone.

Aucun serveur, aucune clé, aucune installation : ce sont des fichiers statiques.

## Mettre en ligne avec GitHub Pages

1. Sur github.com, crée un dépôt vide et public.
2. Clique sur « uploading an existing file », puis glisse tout le contenu de ce dossier (`index.html`, `css`, `js`, `vendor`, `donnees`, `README.md`). Depuis un ordinateur, les dossiers se glissent d'un coup.
3. Valide avec « Commit changes ».
4. Ouvre Settings, puis Pages. Dans « Branch », choisis `main` et `/ (root)`, puis Save.
5. Une à deux minutes plus tard, l'adresse `https://ton-pseudo.github.io/nom-du-depot/` fonctionne.

Tous les chemins sont relatifs : le site marche dans n'importe quel sous-dossier.

## Retrouver les vraies données

Un site GitHub Pages est visible par tout le monde. Les proches ont donc des prénoms inventés, les horaires sont des exemples et la maison est posée au hasard.

Sur ton appareil, ouvre le site, puis Réglages, Données, « Importer », et choisis ton fichier de données privées. Il reste dans ce navigateur et n'est envoyé nulle part. Ne mets jamais ce fichier dans le dépôt.

## Organisation

| Dossier | Rôle |
| --- | --- |
| `js/data/univers.js` | Personnages, relations, lieux, emplois du temps, trajets, événements, scénarios |
| `js/sim/` | Moteur : besoins, décisions, pilote automatique, recherche de routine, semaine optimale, rapport |
| `js/world/` | 3D, ville, itinéraires T2C, bâtiments, personnages |
| `js/ui/` | Interface, graphiques, sections |
| `donnees/clermont.json` | La ville et le réseau T2C, relevés en décembre 2026 |
| `vendor/` | three.js |

## Le modèle

Les règles (fatigue, récupération, effet des révisions sur les notes) sont des hypothèses écrites dans le code. Le résultat compare des routines à l'intérieur du jeu : ce n'est ni un avis médical ni un avis scolaire.

## Sources et licences

- Carte : IGN, BD TOPO, Licence Ouverte 2.0
- Lignes, arrêts et horaires : T2C, données ouvertes de Clermont Auvergne Métropole
- 3D : three.js, licence MIT
- Icônes : Lucide, licence ISC
