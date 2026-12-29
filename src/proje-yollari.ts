import { getCollection } from 'astro:content';

/** Her proje için bir sayfa; sonuncudan sonra başa döner. */
export async function projeYollari() {
  const p = (await getCollection('projeler')).sort((a, b) => a.data.sira - b.data.sira);
  return p.map((proje, i) => ({ params: { id: proje.id }, props: { proje, sonraki: p[(i + 1) % p.length] } }));
}
