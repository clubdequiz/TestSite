# Quiz Club — V1 statique

Site web de test pour un club de quiz au collège.

## Fonctionnalités

- Connexion par mot de passe admin ou élève
- Import de fichiers CSV issus de Plickers
- Podium par quiz
- Classement général du championnat
- Classement par niveau : `6eme/5eme` et `4eme/3eme`
- Ajout/modification manuelle d’élèves
- Correction manuelle des scores
- Export/import JSON des données
- Design doux, arrondi, responsive

## Mots de passe par défaut

- Admin : `admin123`
- Élèves : `club123`

À modifier dès le premier test dans l’onglet Admin.

## Installation locale

Ouvrir `index.html` dans un navigateur.

## Déploiement GitHub Pages

1. Créer un dépôt GitHub.
2. Ajouter les fichiers `index.html`, `style.css`, `script.js`.
3. Aller dans `Settings > Pages`.
4. Choisir la branche `main` et le dossier `/root`.
5. Ouvrir l’URL GitHub Pages générée.

## Important sécurité / RGPD

Cette V1 est une maquette statique. Les données sont stockées dans le navigateur avec `localStorage`.

Conséquences :
- les données ne sont pas partagées entre plusieurs ordinateurs ;
- les mots de passe ne sont pas une vraie sécurité serveur ;
- ce n’est pas suffisant pour une version définitive en ligne avec données élèves.

Pour une version réelle, il faudra ajouter :
- un serveur backend ;
- une base de données sécurisée ;
- une authentification côté serveur ;
- des sauvegardes ;
- une validation établissement / DPD.


## Nouveautés V1.2
- Import CSV compatible avec le format réel des exports Plickers
- Pop-up RGPD au premier accès
- Option « Ne plus afficher ce message »

- Version 1.2.1 affichée en bas à droite
- Import Plickers corrigé avec filtrage des lignes intermédiaires


## Nouveautés V1.2.2
- Correction de l’encodage CSV Plickers pour les accents
- Casse française améliorée pour les prénoms et noms
- Badge version renforcé
- Podiums visuels sur l’accueil
- Bloc prochain quiz administrable
- Encart inscription Mme DUFOUR / M. THEVENON
- Case RGPD mieux alignée


## Nouveautés V1.2.3
- Affichage des podiums corrigé sur smartphone
- Affichage ordinateur conservé
- Cache busting CSS/JS ajouté avec `?v=1.2.3`


## Nouveautés V1.2.4
- Calendrier pour la date du prochain quiz
- Résultats par quiz
- Footer légal
- Suppression des quiz importés


## Nouveautés V1.2.5
- Bouton « Ajouter à mon agenda » générant un fichier `.ics`
- Événement : Club de Quiz - thème du jour, de 12h30 à 13h30
- Cases « Afficher le mot de passe » sur la connexion et dans l’admin
- Easter egg anti-triche sans modification réelle des scores
- Cache busting mis à jour en `?v=1.2.5`


## Nouveautés V1.2.6
- Bouton « S’inscrire au prochain quiz » sur l’accueil
- Pop-up « en travaux » avec rubalise
- Texte d’inscription mis à jour
- Correction renforcée de la casse des noms/prénoms avec accents, y compris pour les données déjà importées
- Cache busting mis à jour en `?v=1.2.6`
