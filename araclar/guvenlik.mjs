// Derlemeden sonra çalışır, içerik güvenlik kuralını (CSP) çıktıya göre kurar.
// Kural her sayfanın içine yazılır: hangi yayın yeri seçilirse seçilsin geçerlidir, özgeçmiş PDF'lerine karışmaz.
// GitHub Pages özel başlık veremez. Site taşınırsa nosniff, Permissions-Policy ve frame-ancestors orada başlık olarak eklenmeli.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const dist = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '..', 'dist'));
/** Search Console doğrulama dosyası sayfa değildir, tek satırı değişirse Google onu tanımaz. İçeriği tam beklenen satır değilse sayfa sayılır. */
const dogrulama = (f) => /^google[0-9a-f]+\.html$/.test(f) && fs.readFileSync(path.join(dist, f), 'utf8').trim() === `google-site-verification: ${f}`;
const sayfalar = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html') && !dogrulama(f)).map((f) => path.join(dist, f));
let yerel = false;
for (const f of sayfalar) {
  const html = fs.readFileSync(f, 'utf8').replace(/<meta http-equiv="content-security-policy"[^>]*>/i, '');
  const ozetler = new Set();
  for (const [, nitelik, govde] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(nitelik) || /application\/ld\+json/.test(nitelik)) continue;
    ozetler.add(`'sha256-${createHash('sha256').update(govde).digest('base64')}'`);
  }
  const kural = [
    "default-src 'none'",
    `script-src 'self' ${[...ozetler].join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'", // biçem sayfanın içinde gelir, betikler öğelere konum yazar
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'", // RIMVO'nun ses dosyaları
    "media-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  const yeni = html.replace(/<meta charset="utf-8">/i, (m) => `${m}<meta http-equiv="content-security-policy" content="${kural}">`);
  if (yeni === html) throw new Error(`${f}: karakter kümesi etiketi bulunamadı, güvenlik kuralı yazılamadı`);
  fs.writeFileSync(f, yeni);
  yerel ||= /<link rel="canonical" href="http:\/\/localhost/.test(html);
}
console.log(`Güvenlik kuralı ${sayfalar.length} sayfaya yazıldı.`);
if (yerel) console.log('Adres yerel: bu çıktı arama motorlarına kapalı, yayına yüklenmez. Yayın için SITE_ADRESI ile derle.');
