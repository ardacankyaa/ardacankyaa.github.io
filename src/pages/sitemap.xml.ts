import type { APIRoute } from 'astro';
import { projeleriAl } from '../veri';

export const GET: APIRoute = async ({ site }) => {
  const { hepsi: p, tam: dizin } = await projeleriAl();
  const ciftler = [['/', '/en/'], ...p.map((e) => [`/projeler/${e.id}/`, `/en/projects/${e.id}/`])];
  if (dizin) ciftler.push(['/projeler/', '/en/projects/']);
  ciftler.push(['/gizlilik/', '/en/privacy/']);
  const tam = (y: string) => new URL(y, site).href;
  const url = ciftler.flatMap(([tr, en]) =>
    [tr, en].map((y) => `<url><loc>${tam(y)}</loc><xhtml:link rel="alternate" hreflang="tr" href="${tam(tr)}"/><xhtml:link rel="alternate" hreflang="en" href="${tam(en)}"/></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
