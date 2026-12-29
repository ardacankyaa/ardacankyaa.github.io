import { defineConfig } from 'astro/config';

// Yayın adresi belli olunca buraya yaz ya da SITE_ADRESI ile ver: SITE_ADRESI=https://... npm run build
// Adres yerel kaldığı sürece sayfalar arama motorlarına kapalı derlenir.
export default defineConfig({
  // Biçem sayfayla birlikte gelir: yavaş bağlantıda ilk görüntü bir gidiş geliş erken çıkar
  build: { inlineStylesheets: 'always' },
  site: process.env.SITE_ADRESI || 'http://localhost:4321',
  trailingSlash: 'always',
  compressHTML: true,
  devToolbar: { enabled: false },
});
