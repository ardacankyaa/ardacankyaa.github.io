import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) =>
  new Response(site?.hostname === 'localhost' ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`);
