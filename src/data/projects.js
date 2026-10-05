// Projets affichés dans la section #work.
// Contenu rédigé à partir du code et des README des dépôts (aucune fonctionnalité inventée).
//
// Champs :
// - image   : chemin vers une capture (ex. '/images/borne.webp'), sinon un dégradé `colors` est utilisé
// - demoUrl : lien de démo ; le bouton « Voir la démo » n'apparaît que s'il est rempli
// - team    : true affiche le badge « Projet d'équipe »
// - media   : vidéos de public/videos/<id>.mp4|.webm + <id>-poster.jpg (plusieurs = alternance automatique)
// - category / illustration / accent : libellé, couverture animée (sans vidéo) et couleur de la carte

export const projects = [
  {
    id: 'borne-satisfaction',
    media: [
      { id: 'borne-hotel-president', label: 'Hôtel Président' },
      { id: 'borne-hp-resort', label: 'HP Resort' },
    ],
    category: 'Web full-stack · PWA',
    illustration: 'rating', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#a78bfa',
    title: 'Borne de satisfaction hôtelière',
    subtitle: 'Avis clients et tableau de bord pour deux hôtels de Yamoussoukro',
    description:
      "Les clients de l'Hôtel Président et du HP Resort n'avaient pas de moyen simple de donner leur avis sur leur séjour. J'ai conçu une borne où chacun évalue les services de l'hôtel (accueil, chambres, restaurants, loisirs, propreté…) en quelques touches, avec un parcours propre à chaque établissement. L'administrateur consulte et analyse ensuite ces avis dans un tableau de bord sécurisé, et en exporte les résultats.",
    features: [
      'Questionnaires par service avec notation visuelle, parcours dédié à chaque hôtel',
      'Tableau de bord : notes moyennes par service, répartition des avis, graphiques',
      'Exports CSV, Excel et PDF, archivage des avis et gestion des questions',
      'Espace super-admin (comptes, journal d’activité) et envoi d’e-mails / SMS aux clients',
    ],
    stack: ['React', 'Vite', 'Chart.js', 'Node.js', 'Express', 'MySQL', 'JWT', 'PWA', 'API Brevo'],
    role: 'Développeur full-stack : conception, interfaces, API, base de données et déploiement (Vercel + Render).',
    team: false,
    image: '',
    colors: ['#7c3aed', '#1e1b4b'],
    demoUrl: '',
  },
  {
    id: 'sonapie-logement',
    media: [{ id: 'sonapie', label: 'SONAPIE' }],
    category: 'Web full-stack',
    illustration: 'housing', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#2dd4bf',
    title: 'SONAPIE — Gestion des logements',
    subtitle: 'Plateforme de gestion numérique des logements administratifs',
    description:
      "Objectif : numériser la gestion des logements administratifs de la SONAPIE. J'ai développé une plateforme full-stack qui centralise le parc de logements, les demandes d'attribution et de mutation, et les tickets de maintenance, avec un circuit de validation par la direction. Locataires, administration, direction et super-admin disposent chacun d'un espace adapté à leur rôle.",
    features: [
      'Demandes de logement et de mutation avec circuit de validation par la direction',
      'Tickets de maintenance : constat, intervention d’un technicien, photos, clôture',
      'Messagerie en temps réel et notifications',
      'Tableaux de bord avec graphiques, suivi des paiements, documents et journal d’activité',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Recharts', 'Node.js', 'Express', 'PostgreSQL', 'Prisma', 'Socket.IO', 'Cloudinary', 'PWA'],
    role: 'Développeur full-stack : modélisation (UML, base de données), API REST, temps réel et interfaces par rôle.',
    team: false,
    image: '',
    colors: ['#0f766e', '#052e2b'],
    demoUrl: '',
  },
  {
    id: 'spacefarm-horizon-2080',
    category: 'IoT · Python',
    illustration: 'sensors', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#38bdf8',
    title: 'SpaceFarm — Horizon 2080',
    subtitle: 'Ferme hydroponique spatiale autonome : IoT, règles métier et gestion de crise',
    description:
      "Dans un vaisseau impossible à ravitailler, l'équipage doit produire sa nourriture avec très peu d'eau. SpaceFarm simule une ferme hydroponique qui arrose, gère la lumière, détecte les fuites et, en cas de crise, rationne l'eau en sauvant d'abord les cultures vitales. Résultat mesuré par tests automatisés : 16,1 L consommés sur un budget de 24 L pendant une crise complète, sans jamais passer sous les seuils de survie.",
    features: [
      'Architecture événementielle : capteurs → MQTT → API de décision → dashboard temps réel',
      'Détection de fuite par bilan hydrique : alerte critique en moins de 1,5 s',
      'Mode crise : budget d’eau jamais dépassé, priorité aux cultures vitales',
      'Deux capteurs réels sur ESP32 (humidité du sol, température) intégrés au flux',
    ],
    stack: ['Python', 'FastAPI', 'MQTT', 'Mosquitto', 'Docker', 'React', 'Vite', 'ESP32', 'Tests automatisés'],
    role: "Simulateur, API de décision, règles de gestion de l'eau, dashboard et tests ; intégration du module de vision CropGuard d'un coéquipier.",
    team: false,
    image: '',
    colors: ['#0ea5e9', '#0b1534'],
    demoUrl: '',
  },
  {
    id: 'hotel-president-app',
    category: 'Web full-stack',
    illustration: 'calendar', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#fbbf24',
    title: 'Hôtel Président — Réservation en ligne',
    subtitle: 'Site de l’hôtel avec réservation et back-office par métier',
    description:
      "Pour présenter l'hôtel et recevoir des réservations en ligne, j'ai développé un site où les clients découvrent les chambres et les services, vérifient la disponibilité et réservent. Côté équipe, chaque métier dispose de son tableau de bord : la réception traite les réservations, le service média met à jour chambres, services et photos, et l'administrateur gère les comptes du personnel.",
    features: [
      'Catalogue des chambres et services, vérification de disponibilité et réservation',
      'Espace client avec suivi de ses réservations',
      'Tableaux de bord réception (statuts, notifications), média (contenus, photos) et admin',
      'Sécurité : JWT, rôles, rate limiting, validation des entrées, upload d’images contrôlé',
    ],
    stack: ['React', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Node.js', 'Express', 'MySQL', 'JWT', 'Multer'],
    role: 'Développeur full-stack : front-end React, API Express, base MySQL et gestion des rôles.',
    team: false,
    image: '',
    colors: ['#b45309', '#2a1606'],
    demoUrl: '',
  },
  {
    id: 'e-justice',
    category: 'Web full-stack · TypeScript',
    illustration: 'documents', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#f472b6',
    title: 'JuriConnect (E-Justice)',
    subtitle: 'Plateforme qui met en relation citoyens et professionnels du droit',
    description:
      "Trouver un juriste et s'informer sur ses droits reste compliqué pour beaucoup de citoyens. JuriConnect réunit la recherche de juriste, la prise de rendez-vous, la messagerie et des guides juridiques, avec des espaces dédiés aux citoyens, aux juristes et à l'administration. Le front-end, issu d'une maquette Figma, a été restructuré en modules par rôle et connecté à une API d'authentification.",
    features: [
      'Espace citoyen : recherche de juriste, rendez-vous, guides juridiques',
      'Espace juriste : agenda, clients et publications',
      'Back-office admin et super-admin : modération, validations, utilisateurs, statistiques',
      'Authentification JWT via une API Express, Prisma et PostgreSQL',
    ],
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Zod'],
    // À préciser : les écrans / modules que tu as développés.
    role: 'Contribution en binôme : développement par interface sur des branches dédiées, intégration via Pull Requests GitHub.',
    team: true,
    image: '',
    colors: ['#be185d', '#2a0a1c'],
    demoUrl: '',
  },
  {
    id: 'assistant-ia',
    category: 'IA générative · RAG',
    illustration: 'retrieval', // couverture animée (src/covers.js), affichée sans vidéo
    accent: '#c084fc',
    title: 'Assistant IA du portfolio',
    subtitle: 'Chatbot RAG qui répond aux recruteurs et analyse leurs offres d’emploi',
    description:
      "Pour qu'un recruteur trouve vite les informations utiles, Emmanuel a intégré à son portfolio un assistant IA basé sur Gemini. Il répond uniquement à partir du CV et des projets grâce à une recherche par embeddings (RAG), et peut comparer une offre d'emploi au profil avec un score de correspondance. Les réponses s'affichent en streaming, avec des garde-fous contre les abus et l'injection de prompt.",
    features: [
      'RAG sans base de données : profil découpé en morceaux, embeddings Gemini, recherche par similarité cosinus',
      'Réponses en streaming (Server-Sent Events) depuis une fonction serverless Vercel',
      'Mode « Analyser une offre » : score de correspondance, points forts et points à développer',
      'Garde-fous : validation zod, limites anti-abus (Upstash Redis), protection contre l’injection de prompt',
    ],
    stack: ['Gemini API', 'RAG', 'Embeddings', 'Node.js', 'Vercel Functions', 'Upstash Redis', 'Zod', 'JavaScript'],
    role: "Conception et développement : prompt système et garde-fous, pipeline d'embeddings, API en streaming et interface du chat.",
    team: false,
    image: '',
    colors: ['#9333ea', '#1e0b36'],
    demoUrl: '',
  },
];
