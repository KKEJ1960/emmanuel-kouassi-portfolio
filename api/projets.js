// GET /api/projets : projets publiés sur GitHub avec le topic « portfolio » (voir README, « Ajouter un projet »).
import { githubProjects } from './_lib/github.js';

export async function GET() {
  try {
    const projects = await githubProjects();
    return Response.json({ projects }, {
      // Gardé 1 h par Vercel, puis rafraîchi en arrière-plan : GitHub est très peu sollicité
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (err) {
    console.error('Projets GitHub indisponibles', err?.message || err);
    return Response.json({ projects: [] }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
