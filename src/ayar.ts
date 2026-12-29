/** Kişiye ait tek ayar dosyası. Şehir değişince yalnızca burası değişir. */
export const kisi = {
  ad: 'Arda Çankaya',
  digerAd: 'Arda Cankaya',
  sehir: 'İzmir',
  eposta: 'ardacankayamail@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ardacankayamis',
  github: 'https://github.com/ardacankyaa',
  ozgecmis: { tr: '/ozgecmis/Arda-Cankaya-CV-web-TR.pdf', en: '/ozgecmis/Arda-Cankaya-CV-web-EN.pdf' },
};

/** Kayadan en çok bu kadar iş çıkar. Fazlası olunca ana sayfaya kısa bir liste, /projeler adresine tam dizin eklenir. */
export const SECILI_SINIRI = 3;

export type Dil = 'tr' | 'en';
