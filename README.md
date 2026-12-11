# Pocket Lab — site vitrine DS / DSi

Site statique HTML/CSS/JavaScript, prêt pour GitHub Pages.

## Aperçu local
Ouvre `index.html` dans ton navigateur, ou lance un petit serveur local :
`python3 -m http.server 8000` puis ouvre `http://localhost:8000`.

## Personnaliser
- Nom / textes : `index.html`
- Jeux, descriptions, versions, liens de téléchargement et captures : `games.js`
- Style : `styles.css`
- Images : dossier `assets/`

Pour publier un jeu :
1. Ajoute le fichier `.nds` à une release GitHub ou sur un hébergeur de fichiers.
2. Mets son URL dans la propriété `download` du jeu dans `games.js`.
3. Remplace les visuels dans `assets/` et adapte `screenshots`.

## Déploiement GitHub Pages
1. Crée un dépôt GitHub public, par exemple `pocket-lab`.
2. Envoie tous les fichiers de ce dossier à la racine du dépôt.
3. Dans Settings → Pages, choisis `Deploy from a branch`, branche `main`, dossier `/ (root)`.
4. Attends la publication : GitHub affiche l'adresse du site dans Settings → Pages.

## Important : notes et commentaires
Dans cette première maquette, les notes et commentaires sont enregistrés dans le `localStorage` du navigateur. Ils sont visibles uniquement sur le même navigateur/appareil : ce n'est PAS encore un système communautaire partagé.
Pour rendre les avis visibles à tous les visiteurs, il faudra brancher une base de données avec une API publique protégée (par exemple Supabase) et ajouter une protection anti-spam/modération. GitHub Pages seul ne fournit pas de base de données ni de traitement serveur.


## Palette graphique
- Space Indigo `#2b2d42` — fond principal
- Lavender Grey `#8d99ae` — textes secondaires et détails
- Platinum `#edf2f4` — textes et surfaces claires
- Punch Red `#ef233c` — accent principal / boutons
- Flag Red `#d90429` — accent secondaire / états actifs

Les variables sont centralisées au début de `styles.css`.


## Panel administrateur (Supabase)
Le site comprend maintenant `/admin/` pour gérer le catalogue depuis le navigateur.

### Installation unique
1. Crée un projet gratuit sur https://supabase.com/.
2. Dans Authentication > Users, crée ton compte admin avec ton e-mail et un mot de passe.
3. Copie l'UUID de cet utilisateur.
4. Dans SQL Editor, ouvre `supabase-setup.sql`, remplace `YOUR_AUTH_USER_UUID` dans la dernière instruction SQL (décommente-la), puis exécute le script. Important : exécute l'INSERT admin après la création du compte Auth.
5. Dans Project Settings > API, copie Project URL et la clé publishable (ou anon legacy) dans `supabase-config.js`.
6. Envoie tous les fichiers sur GitHub et active GitHub Pages.

### Utilisation
- Ouvre `https://TON-SITE/admin/`.
- Connecte-toi avec l'e-mail et le mot de passe admin créés dans Supabase.
- Remplis le formulaire, choisis une jaquette, des captures et éventuellement le fichier `.nds`.
- Clique sur « Publier le jeu ». Le catalogue public charge automatiquement les jeux publiés.

### Sécurité et limites
- Ne mets JAMAIS la clé `service_role` dans le site.
- La clé publishable/anon est faite pour être utilisée dans le navigateur ; l'accès en écriture est limité par les politiques RLS et la table `admins`.
- Les fichiers du bucket sont publics pour que les visiteurs puissent télécharger les jeux sans compte. Ne publie que des homebrews dont tu détiens les droits.
- Le stockage gratuit a des quotas et limites de taille qui peuvent évoluer. La limite configurée ici est 50 Mio par fichier ; les quotas du projet peuvent être plus bas.
- Cette V1 du panel gère les jeux. Les notes et commentaires publics sont encore dans le navigateur et ne sont pas encore synchronisés entre visiteurs.
