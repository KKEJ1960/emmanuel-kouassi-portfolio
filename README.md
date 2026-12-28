# Portfolio — Kouassi Kacou Emmanuel Jaïrus

Portfolio développeur en Vite (JavaScript vanilla), Three.js et GSAP (ScrollTrigger) + Lenis,
avec une page CV statique (/cv) et son export PDF.

En ligne : https://emmanuel-kouassi-portfolio.vercel.app — CV : https://emmanuel-kouassi-portfolio.vercel.app/cv

## Lancer

```bash
npm install
npm run dev      # http://localhost:5180  (CV : http://localhost:5180/cv)
npm run build    # génère dist/
npm run preview  # sert dist/
```

## Structure

```
index.html            Portfolio : structure, SEO, Open Graph
cv.html               Page CV (/cv), sans Three.js ni scripts du portfolio
vercel.json           Config Vercel : build, cleanUrls (/cv), en-têtes de sécurité, cache
.vercelignore         Fichiers jamais envoyés à Vercel (node_modules, dist, .env*…)
public/
  favicon.svg
  cv/photo.jpg        Photo du CV (si absente, aucune image n'est affichée)
  models/avatar.glb   ← optionnel (sinon personnage provisoire)
src/
  main.js             Orchestration : Lenis, chargement, navigation, suivi du regard
  analytics.js        Mesure d'audience sans cookies (Vercel Web Analytics), en production seulement
  scene.js            Scène Three.js : lumières, bureau, chaise, personnage, regard, respiration, clignement
  animations.js       ScrollTrigger : plans caméra par section, activités, révélations de texte, compteurs
  ui.js               Rendu des projets, modale, accordéon, copie e-mail, burger, curseur, tilt, état de la navigation
  illustrations.js    Maquettes d'interface (SVG) affichées sur les cartes projets
  chat.js / chat.css  Assistant IA : bouton, panneau, streaming, rendu Markdown sécurisé
  data/knowledge-extra.md  Infos complémentaires pour l'assistant (recherche, méthode, disponibilité)
api/
  projets.js          Projets GitHub portant le topic « portfolio »
  chat.js             Fonction serverless : validation, limites, RAG, Gemini en streaming
  _lib/               Gemini, base de connaissances, prompt, limites, sécurité
  _data/knowledge.json  Morceaux du profil + embeddings (généré)
scripts/
  build-knowledge.js  Génère api/_data/knowledge.json
confidentialite.html  Page Confidentialité (/confidentialite)
  style.css
  data/projects.js    Contenu des projets (demoUrl, image, team…)
  data/site.js        E-mail, WhatsApp, GitHub, LinkedIn
  data/cv.js          TOUT le contenu du CV (page /cv + PDF)
  cv/main.js          Rendu de la page CV, bouton PDF
  cv/pdf.js           PDF avec pdfmake (une page A4, une colonne, texte lisible par les ATS)
  cv/shared.js        Sections et textes communs à la page et au PDF
  cv/cv.css           Feuille, version mobile, styles d'impression
```

## À compléter

- `src/data/site.js` → `linkedin` (les liens LinkedIn s'affichent dès qu'il est rempli).
- `src/data/projects.js` → `demoUrl` (affiche « Voir la démo ») et `image` (capture, sinon dégradé).
- `src/data/cv.js` → `linkedin`, `search` (alternance), et les missions des stages Aqualine et HP Resort.

## Ajouter un projet depuis GitHub (automatique)

1. Le dépôt doit être public, sur le compte `KKEJ1960`.
2. Sur la page du dépôt, roue dentée à côté de « About » : écrire une description, puis ajouter le topic `portfolio`.
   Les autres topics (`react`, `python`…) deviennent les technologies affichées, et le champ « Website » le bouton « Voir la démo ».
3. Le projet apparaît sur le site en une heure environ, sans toucher au code ni redéployer. L'assistant IA le connaît aussi.

Pour le retirer, enlever le topic. Les dépôts sans ce topic (TP, essais) ne sont jamais affichés.

Facultatif : un fichier `portfolio.json` à la racine du dépôt pour soigner la fiche (tous les champs sont facultatifs) :

```json
{
  "titre": "Nom affiché",
  "accroche": "Une phrase",
  "description": "Le besoin, la solution, le résultat",
  "categorie": "Data · Python",
  "role": "Ce que j'ai fait",
  "fonctionnalites": ["…"],
  "technologies": ["Python", "Pandas"],
  "ordre": 1
}
```

Fonctionnement : la page appelle `/api/projets` (`api/projets.js`), qui interroge l'API GitHub côté serveur et garde le
résultat une heure en cache. Un projet déjà décrit dans `src/data/projects.js` n'est pas affiché deux fois.
Si GitHub ne répond pas, la page garde simplement les projets écrits à la main.

## Déploiement (Vercel)

Le code est sur GitHub (dépôt `KKEJ1960/emmanuel-kouassi-portfolio`), relié au projet Vercel
`emmanuel-kouassi-portfolio`. Le build est fait chez Vercel (`npm run build` → `dist/`), selon `vercel.json`.

- Chaque `git push` sur `main` met le site en ligne automatiquement.
- Un push sur une autre branche crée un déploiement de prévisualisation (le site public ne change pas).

### Mettre à jour le CV

1. Modifier `src/data/cv.js` (et/ou remplacer `public/cv/photo.jpg`).
2. Vérifier en local : `npm run dev`, ouvrir http://localhost:5180/cv et tester « Télécharger en PDF ».
3. Mettre en ligne :

   ```bash
   git add -A
   git commit -m "Mise à jour du CV"
   git push
   ```

   (`vercel --prod` fonctionne toujours pour publier directement depuis le dossier, sans passer par GitHub.)

Même chose pour le portfolio (`src/data/projects.js`, `src/data/site.js`, etc.).
Pour les vidéos de projets, ajouter dans `public/videos/` les fichiers `<id>.mp4` et/ou `<id>.webm` avec
`<id>-poster.jpg` (ids : `sonapie`, `borne-hotel-president`, `borne-hp-resort`), puis pousser.

### Bon à savoir

- `vercel` sans `--prod` crée seulement un déploiement de prévisualisation (protégé par Vercel) ;
  seuls `vercel --prod` et un push sur `main` mettent à jour le site public.
- Revenir à la version précédente : `vercel rollback <url-du-déploiement>` (liste des déploiements : `vercel ls`).
- `/assets/*` et `/models/*` sont mis en cache 1 an. Les fichiers de `/assets` changent de nom à chaque build,
  mais pas ceux de `/models` : pour remplacer l'avatar, donner un nouveau nom au fichier (ex. `avatar-v2.glb`)
  et mettre à jour son chemin dans `src/scene.js` et `vite.config.js`, sinon les visiteurs garderont l'ancien.
- `.env.local` (créé par `vercel link`) contient un jeton d'accès : il est exclu de Git et des envois
  (`.gitignore`, `.vercelignore`). Ne pas le partager.

## Architecture IA (assistant du portfolio)

Un assistant répond aux questions des recruteurs sur le profil d'Emmanuel et analyse des offres d'emploi.
Il ne s'appuie que sur le contenu du portfolio (RAG), sans base de données.

### Flux d'une question

```
 Navigateur (src/chat.js)
   │  POST /api/chat  { mode: "question", question, history (6 derniers messages) }
   ▼
 Fonction serverless Vercel (api/chat.js)
   1. Origine autorisée ?        → sinon 403        (api/_lib/security.js)
   2. Validation zod             → sinon 400        (question ≤ 500 car., offre ≤ 6000)
   3. Limite anti-abus           → sinon 429        (15/h et 40/jour par IP hachée, Upstash)
   4. Embedding de la question   ── gemini-embedding-2
   5. Recherche des 4 morceaux les plus proches (similarité cosinus)
        dans api/_data/knowledge.json (texte + source + vecteur)
   6. Prompt = règles (prompt système) + <contexte>morceaux</contexte> + <question>…</question>
   7. Gemini (gemini-3.8-flash, temperature 0.3, 600 tokens max) en streaming
   ▼
 Server-Sent Events : data: {"type":"delta","text":"…"} … {"type":"done"}
   ▼
 Affichage progressif, rendu Markdown sécurisé (aucun innerHTML), l'avatar 3D « tape » pendant la réponse
```

Mode « Analyser une offre » : pas de recherche, tout le profil (CV + projets, ~15 morceaux) est envoyé avec
l'offre placée entre `<offre></offre>` ; la réponse suit 4 parties (score /100, points forts, points à développer, conclusion).

### Base de connaissances (RAG sans base de données)

`npm run build:knowledge` (lancé automatiquement avant `npm run build`) :
- découpe `src/data/cv.js`, `src/data/projects.js` et `src/data/knowledge-extra.md` en morceaux thématiques
  (un par expérience, formation, projet, section…) ; les sections encore marquées « À COMPLÉTER » sont ignorées ;
- calcule l'embedding de chaque morceau (768 dimensions, vecteurs normalisés) ;
- réutilise les vecteurs des morceaux inchangés (hash du texte) pour ne payer que les modifications ;
- sans clé `GEMINI_API_KEY`, conserve le `knowledge.json` existant au lieu de faire échouer le build
  (et sans vecteurs du tout, l'API envoie simplement tout le profil, qui est court).

Pourquoi pas de base vectorielle : ~15 morceaux tiennent dans un fichier JSON de quelques dizaines de Ko ;
une recherche linéaire prend moins d'une milliseconde. Une base (pgvector, Upstash Vector…) ne deviendrait utile
qu'avec des milliers de documents.

### Garde-fous

- **Clé API** : uniquement dans les variables d'environnement serveur ; jamais dans le bundle front (vérifié).
- **Hallucinations** : réponse uniquement à partir du contexte fourni ; sinon l'assistant le dit et renvoie vers l'e-mail.
- **Injection de prompt** : questions, historique et offre sont placés entre balises et décrits comme des données ;
  les balises éventuellement tapées par le visiteur sont neutralisées ; le prompt système n'est jamais révélé.
- **Hors sujet** : refus poliment (pas de devoirs, de code ou de tâches pour le visiteur).
- **Données personnelles** : seuls l'e-mail et les liens publics du CV peuvent être donnés.
- **Abus** : origine vérifiée, taille des messages limitée, 15 messages/heure et 40/jour par visiteur (IP hachée en
  SHA-256 avec sel, jamais stockée en clair), historique limité aux 6 derniers messages.
- **Erreurs** : message générique côté visiteur, détail uniquement dans les logs serveur.
- **Vie privée** : aucune conversation stockée côté serveur (voir /confidentialite).

### Limites connues

- Un modèle de langage peut se tromper malgré les consignes : la mention sous le champ le rappelle.
- Le score d'analyse d'offre est indicatif (estimation du modèle, pas un calcul).
- `maxOutputTokens: 600` inclut la réflexion du modèle (niveau `LOW`) : une très longue analyse peut être tronquée.
- Sans Upstash (en local), la limite est en mémoire et n'est pas partagée entre instances serverless.
- Les embeddings sont figés au build : après une modification du CV ou des projets, il faut redéployer.

### Variables d'environnement

Voir `.env.example`. En local : copier dans `.env.local`. Sur Vercel :

```bash
vercel env add GEMINI_API_KEY production
vercel env add UPSTASH_REDIS_REST_URL production
vercel env add UPSTASH_REDIS_REST_TOKEN production
```

En local, `npm run dev` sert aussi `/api/chat` (petit relais dans `vite.config.js`).

## Avatar GLB

Déposer `public/models/avatar.glb` (Draco supporté) puis **relancer** `npm run dev`
(la présence du fichier est détectée au démarrage, cf. `vite.config.js`).

- Les os dont le nom contient `Head` / `Neck` suivent la souris (70 % / 30 %).
- Les animations nommées `Idle`, `Typing`, `Waving` sont enchaînées par `crossFadeTo` selon la section.
- Des morph targets `blink` / `eyesClosed` déclenchent le clignement.
- Taille et position : constante `AVATAR` en haut de `src/scene.js`.

Les plans caméra de chaque section se règlent dans `DESKTOP` / `MOBILE` (`src/animations.js`).
