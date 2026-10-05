// Contenu du CV : page /cv ET PDF téléchargeable (les deux lisent cet objet).
// Tout se modifie ici, à la main. Un champ vide ('') ou une liste vide n'est pas affiché.
// Le contenu est automatiquement réduit si besoin pour tenir sur une seule page A4.

export const cv = {
  identity: {
    name: 'Emmanuel KOUASSI',
    fullName: 'Kouassi Kacou Emmanuel Jaïrus',
    title: 'Développeur IA, Web & Mobile',
    // À COMPLÉTER si c'est le cas, ex. : "Recherche d'alternance — rythme 3 semaines entreprise / 1 semaine école"
    search: '',
    // Photo carrée de préférence ; si le fichier n'existe pas, aucune image n'est affichée.
    photo: '/cv/photo.jpg',
  },

  contact: {
    city: 'Carrières-sous-Poissy (78)',
    phone: '+33 6 21 30 36 55',
    email: 'kouassikacouemmanuel58@gmail.com',
    linkedin: '', // À COMPLÉTER : URL LinkedIn
    github: 'https://github.com/KKEJ1960',
    portfolio: 'https://emmanuel-kouassi-portfolio.vercel.app',
  },

  profile:
    "Développeur IA, Web et Mobile, je conçois des applications sur mesure qui font gagner du temps aux entreprises : de l'interface au back-end, jusqu'à l'intégration de fonctionnalités d'intelligence artificielle. Autonome, organisé et orienté résultats, j'ai déjà livré des solutions utilisées en conditions réelles, comme une borne de satisfaction client déployée dans des hôtels en Côte d'Ivoire.",

  experience: [
    {
      dates: 'mai 2026 – août 2026',
      role: 'Stagiaire développeur',
      company: 'Hôtel Président',
      location: "Yamoussoukro (Côte d'Ivoire)",
      bullets: [
        "Conception et développement d'une borne de satisfaction client (PWA) pour deux hôtels, avec tableau de bord d'analyse des avis pour la direction",
        "Développement d'une API REST sécurisée (authentification JWT, limitation des requêtes) et d'exports CSV, Excel et PDF des résultats",
        'Mise en production (Vercel, Render) et rédaction de la documentation technique',
      ],
      tech: 'React, Vite, Node.js, Express, MySQL, Chart.js, JWT',
    },
    {
      dates: 'mai 2025 – août 2025',
      role: 'Stagiaire développeur',
      company: 'Aqualine (transport maritime)',
      location: "Abidjan (Côte d'Ivoire)",
      // ⚠ Missions génériques proposées : remplace-les par ce que tu as réellement fait.
      bullets: [
        'Recueil et analyse des besoins des équipes, rédaction de spécifications fonctionnelles',
        "Participation au développement et à la maintenance d'applications de gestion internes : évolutions, corrections et tests",
      ],
      tech: '',
    },
    {
      dates: 'mai 2024 – août 2024',
      role: 'Stagiaire développeur',
      company: 'HP Resort (hôtel 5 étoiles)',
      location: "Yamoussoukro (Côte d'Ivoire)",
      // ⚠ Missions génériques proposées : remplace-les par ce que tu as réellement fait.
      bullets: [
        "Analyse des processus de l'hôtel et identification des besoins de digitalisation",
        "Développement d'outils web internes et assistance technique aux utilisateurs",
      ],
      tech: '',
    },
  ],

  education: [
    {
      dates: "oct. 2026 – aujourd'hui",
      degree: 'Développeur en Intelligence Artificielle (DEVIA)',
      school: 'EPSI Paris',
      location: 'Courbevoie',
      bullets: [
        "Développement d'applications intégrant l'IA, méthodes agiles, sécurité des systèmes d'information, intégration et déploiement continus",
      ],
    },
    {
      dates: 'sept. 2023 – sept. 2026',
      degree: 'Licence 3 en Génie Logiciel',
      school: 'Université Internationale de Yamoussoukro',
      location: "Côte d'Ivoire",
      bullets: [
        "Analyse des besoins, conception et architecture logicielle, tests unitaires et d'intégration, gestion de projet agile",
      ],
    },
  ],

  // 3 projets les plus forts du portfolio (src/data/projects.js), en version courte.
  // `type` s'affiche dans la colonne des dates.
  projects: [
    {
      name: 'SONAPIE — Gestion des logements administratifs',
      type: 'Web full-stack',
      description:
        'Demandes de logement et de mutation validées par la direction, tickets de maintenance, messagerie temps réel et tableaux de bord par rôle.',
      tech: 'React, Tailwind CSS, Node.js, Express, PostgreSQL, Prisma, Socket.IO',
    },
    {
      name: 'SpaceFarm — Ferme hydroponique autonome',
      type: 'IoT · Python',
      description:
        "Ferme spatiale simulée (capteurs MQTT, ESP32) : fuite détectée en moins de 1,5 s et budget d'eau de crise respecté (16,1 L sur 24 L), validés par tests automatisés.",
      tech: 'Python, FastAPI, MQTT, Docker, React',
    },
    {
      name: 'Hôtel Président — Réservation en ligne',
      type: 'Web full-stack',
      description:
        'Site de réservation avec espace client et back-office par métier : réception, service média et administration.',
      tech: 'React, Tailwind CSS, Node.js, Express, MySQL, JWT',
    },
  ],

  // Uniquement des compétences démontrées par les projets du portfolio.
  // Retirées car aucun projet ne les montre encore (à remettre si tu peux les justifier) :
  // PHP, React Native, Pandas, Scikit-learn, API d'IA (LLM), Prompt engineering, CI/CD, Agile/Scrum, WinDev.
  skills: [
    {
      group: 'Web & Mobile',
      items: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'API REST', 'Tailwind CSS', 'PWA'],
    },
    {
      group: 'IA & Données',
      items: ['Python', 'FastAPI', "Intégration d'un module de vision", 'Analyse et visualisation de données (Chart.js, Recharts)'],
    },
    {
      group: 'Bases de données',
      items: ['MySQL', 'PostgreSQL', 'Prisma'],
    },
    {
      group: 'Outils & méthodes',
      items: ['Git/GitHub (Pull Requests)', 'Docker', 'Tests automatisés', 'Déploiement (Vercel, Render)'],
    },
  ],

  languages: [
    { name: 'Français', level: 'langue maternelle' },
    { name: 'Anglais', level: 'intermédiaire' },
  ],

  interests: ['Photographie', 'Jeux vidéo', 'Veille technologique et IA'],

  pdfFileName: 'CV-Emmanuel-KOUASSI.pdf',
};
