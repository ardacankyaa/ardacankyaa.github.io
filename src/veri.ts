import { getCollection } from 'astro:content';
import { SECILI_SINIRI } from './ayar';

/** Projeler sırayla. Seçililer kayadan çıkan işlerdir (dilim görseli olanlar), kalanı ana sayfada kısa listede ve /projeler dizinindedir. */
export async function projeleriAl() {
  const hepsi = (await getCollection('projeler')).sort((a, b) => a.data.sira - b.data.sira);
  const secili = hepsi.filter((p) => p.data.dilim).slice(0, SECILI_SINIRI);
  const diger = hepsi.filter((p) => !secili.includes(p));
  return { hepsi, secili, diger, tam: diger.length > 0 };
}
