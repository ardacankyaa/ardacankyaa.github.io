// Her derlemeden sonra çalışır. Telefon numarası, yerel dosya yolu ya da siteye girmemesi gereken
// bir dosya bulursa derlemeyi durdurur.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Telefon içermediği elle doğrulanmış özgeçmişler. Dosya değişirse yeni hâli okunup özeti burada yenilenmeli.
const DOGRULANMIS_PDF = new Set(JSON.parse(fs.readFileSync(new URL('./dogrulanmis-pdf.json', import.meta.url), 'utf8')));

const KURALLAR = [
  ['telefon numarası', /(?<![\w.])(?:\+?90|0)[\s().-]*[2-5]\d{2}[\s().-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}(?!\d)/],
  ['telefon numarası', /(?<![\w.])5\d{2}[\s-]\d{3}[\s-]\d{2}[\s-]?\d{2}(?!\d)/],
  ['telefon numarası', /(?<![\w.])\+\d{1,3}(?:[\s().-]*\d){8,12}(?!\d)/],
  ['tel: bağlantısı', /\btel:/i],
  ['yerel dosya yolu', /[A-Z]:[\\/]+Users[\\/]|file:\/\/|\/(?:Users|home)\/[a-z]/],
];
/** Çizim koordinatları rakam dizisidir, telefon sayılmaz */
const temizle = (m) => m.replace(/\bd=(["'])[^"']*\1/g, '').replace(/\b(viewBox|points|transform)=(["'])[^"']*\2/g, '');
export const ara = (metin) => KURALLAR.filter(([, k]) => k.test(temizle(metin))).map(([ad]) => ad);

// Önce taramanın kendisi sınanır: sahte numaralar yakalanmalı, sıradan rakamlar geçmeli
const [bes, uc] = ['555', '123'];
for (const s of [`0${bes} ${uc} 45 67`, `+90 ${bes} ${uc} 4567`, `0(${bes})${uc}-45-67`, `${bes} ${uc} 45 67`, `90${bes}${uc}4567`, `<a href="te${'l:'}1">`, `+44 20 7946 0958`]) {
  if (!ara(s).length) throw new Error(`Gizlilik taraması çalışmıyor, yakalayamadı: ${s}`);
}
for (const s of ['2024–2029', '170,00 ₺', '235.00 ₺', '<path d="M555 123 45 67"/>', '118 BPM 124 BPM', '28 Aralık 2026']) {
  if (ara(s).length) throw new Error(`Gizlilik taraması yanlış alarm veriyor: ${s}`);
}

const kok = path.resolve(import.meta.dirname, '..'), sorun = [];
const METIN = /\.(html|js|mjs|css|xml|txt|json|svg|astro|ts|ya?ml|md|webmanifest)$/i;
let sayi = 0;
for (const bas of ['dist', 'public', 'src']) {
  for (const e of fs.readdirSync(path.join(kok, bas), { recursive: true, withFileTypes: true })) {
    const tam = path.join(e.parentPath, e.name), ad = path.relative(kok, tam);
    if (/(^|[\\/])Kaynak([\\/]|$)/i.test(ad) || /\.(docx?|env.*)$/i.test(ad)) sorun.push(`${ad}: siteye girmemesi gereken dosya`);
    if (!e.isFile()) continue;
    sayi++;
    const veri = fs.readFileSync(tam);
    if (/\.pdf$/i.test(ad) && !DOGRULANMIS_PDF.has(createHash('sha256').update(veri).digest('hex'))) sorun.push(`${ad}: telefon içermediği doğrulanmamış PDF`);
    if (/\.(jpe?g|webp|png)$/i.test(ad) && veri.includes('Exif\0\0')) sorun.push(`${ad}: çekim bilgisi (Exif) içeriyor`);
    if (METIN.test(ad)) for (const b of ara(veri.toString('utf8'))) sorun.push(`${ad}: ${b}`);
  }
}
if (sorun.length) {
  console.error('Gizlilik taraması derlemeyi durdurdu:\n' + sorun.map((s) => '  ' + s).join('\n'));
  process.exit(1);
}
console.log(`Gizlilik taraması temiz (${sayi} dosya).`);
