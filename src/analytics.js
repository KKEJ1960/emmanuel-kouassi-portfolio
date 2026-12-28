// Mesure d'audience anonyme et sans cookies (Vercel Web Analytics), chargée sur les trois pages.
// Uniquement en production : les visites en local ne sont pas comptées.
// Statistiques : tableau de bord Vercel > projet > Analytics (à activer une fois avec « Enable »).
import { inject } from '@vercel/analytics';

if (import.meta.env.PROD) inject({ mode: 'production' });
