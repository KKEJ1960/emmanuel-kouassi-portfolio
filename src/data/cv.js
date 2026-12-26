// Contenu du CV : page /cv ET PDF téléchargeable (les deux lisent cet objet).
// Tout se modifie ici, à la main. Un champ vide ('') ou une liste vide n'est pas affiché.
// Mise en page sur une seule colonne, sans icône ni tableau : lisible par les logiciels de tri des RH (ATS).
// Le contenu du PDF est automatiquement réduit si besoin pour tenir sur une seule page A4.

export const cv = {
  identity: {
    name: 'Emmanuel KOUASSI',
    fullName: 'Kouassi Kacou Emmanuel Jaïrus',
    title: 'Développeur web, mobile et intelligence artificielle',
    // À COMPLÉTER si c'est le cas, ex. : "Recherche d'alternance — rythme 3 semaines entreprise / 1 semaine école"
    search: '',
    // Photo carrée de préférence ; si le fichier n'existe pas, aucune image n'est affichée.
    photo: '/cv/photo.jpg',
  },

  contact: {
    city: 'Carrières-sous-Poissy (78)',
    phone: '06 21 30 36 55',
    email: 'kouassikacouemmanuel58@gmail.com',
    linkedin: '', // À COMPLÉTER : URL LinkedIn
    github: 'https://github.com/KKEJ1960',
    portfolio: 'https://emmanuel-kouassi-portfolio.vercel.app',
  },

  profile:
    "Étudiant en Bachelor 3 Développeur en intelligence artificielle à l'EPSI Paris, je recherche un stage ou une alternance en développement web ou IA, en Île-de-France ou à distance. Trois stages en entreprise et plusieurs applications livrées, dont une borne de satisfaction client déployée dans deux hôtels.",

  experience: [
    {
      dates: '05/2026 – 08/2026',
      role: 'Développeur web full-stack, stage',
      company: 'Hôtel Président',
      location: "Yamoussoukro, Côte d'Ivoire",
      bullets: [
        "Conception et développement d'une borne de satisfaction client (PWA) déployée dans 2 hôtels, avec tableau de bord d'analyse des avis pour la direction",
        "Développement d'une API REST sécurisée (JWT, limitation des requêtes) et d'exports CSV, Excel et PDF",
        'Développement d’un site de réservation avec espace client et back-office par métier',
      ],
      tech: 'React, Vite, Node.js, Express, MySQL, Chart.js',
    },
    {
      dates: '05/2025 – 08/2025',
      role: "Développeur d'applications, stage",
      company: 'Aqualine (transport maritime)',
      location: "Abidjan, Côte d'Ivoire",
      // ⚠ Missions génériques proposées : remplace-les par ce que tu as réellement fait.
      bullets: [
        'Recueil des besoins des équipes et rédaction de spécifications fonctionnelles',
        "Participation au développement et à la maintenance d'applications de gestion internes : évolutions, corrections et tests",
      ],
      tech: '',
    },
    {
      dates: '05/2024 – 08/2024',
      role: 'Développeur web, stage',
      company: 'HP Resort (hôtel 5 étoiles)',
      location: "Yamoussoukro, Côte d'Ivoire",
      // ⚠ Missions génériques proposées : remplace-les par ce que tu as réellement fait.
      bullets: [
        "Analyse des processus de l'hôtel, développement d'outils web internes et assistance aux utilisateurs",
      ],
      tech: '',
    },
  ],

  education: [
    {
      dates: "10/2026 – aujourd'hui",
      degree: 'Bachelor 3 Développeur en intelligence artificielle (DEVIA)',
      school: 'EPSI Paris',
      location: 'Courbevoie',
      bullets: [],
    },
    {
      dates: '09/2023 – 09/2026',
      degree: 'Licence 3 Génie logiciel',
      school: 'Université Internationale de Yamoussoukro',
      location: "Côte d'Ivoire",
      bullets: [],
    },
  ],

  certificates: [
    {
      name: 'Devenir développeur de bases de données',
      detail:
        'LinkedIn Learning, 12/2026 : cursus de 42 h, 13 cours (SQL, MySQL, PostgreSQL, SQL Server 2022, Oracle 19c, MongoDB, Redis, NoSQL, UML)',
    },
    { name: 'Introduction to Virtualization', detail: 'Udemy : cours suivi en anglais' },
  ],

  // Projets les plus forts du portfolio (src/data/projects.js), en version courte.
  projects: [
    {
      name: 'Findly',
      note: 'findly-sigma.vercel.app',
      description:
        'PWA pour retrouver un ami avec son accord et découvrir les sorties proches ; position en temps réel, guidage à pied et en transports.',
      tech: 'React, TypeScript, Supabase, PostgreSQL, API OpenAgenda',
    },
    {
      name: 'Kioku',
      description:
        "carnet d'animés vus et à voir ; objectif : proposer chaque jour des titres selon les goûts de l'utilisateur, avec un réseau de neurones.",
      tech: 'React, TypeScript, Python, FastAPI, Supabase',
    },
    {
      name: 'Assistant IA du portfolio',
      description: "chatbot RAG qui répond aux recruteurs et analyse leurs offres d'emploi.",
      tech: 'API Gemini, embeddings, Node.js',
    },
    {
      name: 'SONAPIE',
      description: 'plateforme de gestion de logements administratifs avec messagerie temps réel.',
      tech: 'React, Node.js, PostgreSQL, Prisma, Socket.IO',
    },
    {
      name: 'SpaceFarm',
      description: 'ferme hydroponique simulée, fuite détectée en moins de 1,5 s, validé par tests automatisés.',
      tech: 'Python, FastAPI, MQTT, Docker',
    },
  ],

  // Uniquement des compétences démontrées par les projets ou les formations suivies.
  // Les noms des groupes sont aussi utilisés par la section « Ce que je fais » (src/ui.js).
  skills: [
    {
      group: 'Web & Mobile',
      items: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'API REST', 'Tailwind CSS', 'PWA'],
    },
    {
      group: 'IA & Données',
      items: ['Python', 'FastAPI', 'Gemini API', 'RAG', 'Embeddings', 'TensorFlow/Keras (bases)'],
    },
    {
      group: 'Bases de données',
      items: ['SQL', 'MySQL', 'PostgreSQL', 'Supabase', 'Prisma', 'notions de SQL Server, Oracle, MongoDB et Redis'],
    },
    {
      group: 'Outils & méthodes',
      items: ['Git', 'GitHub', 'Vercel', 'Render', 'Tests unitaires', 'UML', 'Méthodes agiles', 'Docker (notions)'],
    },
  ],

  languages: [
    { name: 'Français', level: 'langue maternelle' },
    { name: 'Anglais', level: 'intermédiaire' },
  ],

  // Utilisés par l'assistant IA, pas affichés sur le CV
  interests: ['Photographie', 'Jeux vidéo', 'Veille technologique et IA'],

  pdfFileName: 'CV_Emmanuel_Kouassi.pdf',
};
