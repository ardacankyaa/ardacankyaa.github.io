// Kaydırınca gelenler. Yalnızca ekranın altında bekleyen öğeler gizlenir; görünen hiçbir şey sonradan kaybolmaz.
// Türler: baslik (satır satır maskeden), yazi (kayarak belirir), perde (görsel açılır), yukari (yükselir), sira (çocuklar sırayla),
// soldan / sagdan (iki yan ortada buluşur), cizgi (uzar). Görünüşleri stil/gecis.css içindedir.
import { hareketli } from './hareket';

const ogeler = [...document.querySelectorAll<HTMLElement>('[data-gel]')];

/** Başlığı sözcüklere ayırır; aynı satırdakiler birlikte çıkar. Gelince metin eski hâline döner. */
function satirla(o: HTMLElement) {
  if (o.children.length) return;
  const yazi = o.textContent!;
  o.dataset.yazi = yazi;
  o.innerHTML = '';
  yazi.split(' ').forEach((s, i) => {
    if (i) o.append(' ');
    const dis = document.createElement('span'), ic = document.createElement('span');
    dis.className = 'maske'; ic.textContent = s; dis.append(ic); o.append(dis);
  });
}
function satirNo(o: HTMLElement) {
  let ust = -1, n = -1;
  o.querySelectorAll<HTMLElement>('.maske').forEach((s) => { if (s.offsetTop > ust + 4) { ust = s.offsetTop; n++; } s.style.setProperty('--i', String(n)); });
  setTimeout(() => { if (o.dataset.yazi) { o.textContent = o.dataset.yazi; delete o.dataset.yazi; } }, 900 + n * 90 + 200);
}

const goz = new IntersectionObserver((g) => g.forEach((e) => {
  if (!e.isIntersecting) return;
  const o = e.target as HTMLElement;
  goz.unobserve(o);
  if (o.dataset.yazi) satirNo(o);
  requestAnimationFrame(() => o.classList.remove('bekle'));
}), { rootMargin: '0px 0px -12% 0px' });
// İmza, altındaki son satır görününce başlar: imzanın tamamı ve ad o anda ekrandadır, bitince yeniden kaydırmak gerekmez
const dipGozu = new IntersectionObserver((g) => g.forEach((e) => {
  if (!e.isIntersecting) return;
  dipGozu.disconnect();
  requestAnimationFrame(() => e.target.previousElementSibling!.classList.remove('bekle'));
}));

// Önce hepsi ölçülür, sonra değiştirilir: sırayla yapılırsa sayfa her öğede yeniden yerleşir
const bekleyen = ogeler.filter((o) => { const k = o.getBoundingClientRect(); return k.top >= innerHeight * 0.92 || k.bottom <= 0; });
for (const o of bekleyen) {
  if (o.dataset.gel === 'baslik' && hareketli()) satirla(o);
  if (o.dataset.gel === 'sira') [...o.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
  o.classList.add('bekle');
  if (o.dataset.gel === 'imza') dipGozu.observe(o.nextElementSibling!); else goz.observe(o);
}
// Yazdırırken ya da sayfa içinde aranırken bekleyen kalmasın
addEventListener('beforeprint', () => ogeler.forEach((o) => o.classList.remove('bekle')));

/* Pencere boyu değişip düzen başka bir düzene geçince öğeler zıplamaz, yeni yerlerine kayar. */
const sorgular = ['(max-width:680px)', '(max-width:1000px)', '(orientation:portrait)'].map((s) => matchMedia(s));
const duzen = () => sorgular.map((s) => +s.matches).join('');
const tasinan = [...document.querySelectorAll<HTMLElement>('.tanit,.isl,.kaya,.yigin,.menu,.giris,.garson,.kasa,.kanit,.not,.yazi,.gorsel,.sol,.sag,.bilgiler>div,.anlat,.sahne,.urun,.hesap>div')];
let onceki = duzen(), yerler: DOMRect[] = [];
const kaydet = () => { yerler = tasinan.map((o) => o.getBoundingClientRect()); };
addEventListener('resize', () => {
  const simdi = duzen();
  if (simdi !== onceki && yerler.length && hareketli()) tasinan.forEach((o, i) => {
    const a = yerler[i], b = o.getBoundingClientRect(), dy = a.top - b.top;
    // Pencere daralınca öğe eski yerinden değil sağ kenardan yola çıkar; yoksa sayfa bir an yana taşar
    const dx = Math.min(a.left - b.left, Math.max(0, document.documentElement.clientWidth - Math.max(b.right, o.lastElementChild?.getBoundingClientRect().right ?? 0)));
    if (b.bottom < 0 || b.top > innerHeight || Math.hypot(dx, dy) < 12) return;
    o.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 560, easing: 'cubic-bezier(.23,1,.32,1)' });
  });
  onceki = simdi;
  kaydet();
}, { passive: true });
setTimeout(kaydet, 2500);
addEventListener('scroll', () => { yerler = []; clearTimeout(bekle); bekle = window.setTimeout(kaydet, 150); }, { passive: true });
let bekle = 0;

/* Ortak öğe: projeye hangi satırdan ya da görselden gidildiyse proje sayfasının adına ve kapağına o dönüşür, geri gelince yerine döner.
   Adlar yalnızca tıklanan öğeye verilir. Menüyle gidilen sayfada ortak öğe yoktur, sayfa yumuşakça değişir. */
const adlar = [...document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]')].map((o) => [o, o.style.viewTransitionName] as const);
const kimlik = (yol: string) => yol.match(/\/(?:projeler|projects)\/([^/]+)\//)?.[1];
type Kaynak = (HTMLElement | null)[];
let kaynak: Kaynak | null = null, odunc: Kaynak = [];
const kaynakOl = (o: Element, k: () => Kaynak) => o.addEventListener('click', () => { kaynak = k(); });
const tum = (s: string, k: ParentNode = document) => [...k.querySelectorAll<HTMLElement>(s)];
tum('.is-paneli').forEach((p) => kaynakOl(p.querySelector('a')!, () => [p.querySelector('h2'), p.querySelector('.ort'), p.querySelector('.uc-birim')]));
tum('.pliste').forEach((k) => tum('li', k).forEach((s, i) => kaynakOl(s, () => {
  const kucuk = s.querySelector<HTMLElement>('.kucuk')!;
  return [s.querySelector('b'), kucuk.offsetWidth ? kucuk : tum('.onizleme img', k)[i]];
})));
// İlk ekran: taş ayrılmışsa projenin taşı da kapağa dönüşür
const dilimler = tum('.dilim'), satirlar = tum('.isl li');
const ilkten = (i: number): Kaynak => [satirlar[i]?.querySelector('b') ?? null, Number(dilimler[i]?.style.opacity) > 0.5 ? dilimler[i] : null];
satirlar.forEach((s, i) => kaynakOl(s, () => ilkten(i)));
dilimler.forEach((d, i) => kaynakOl(d, () => ilkten(i)));
addEventListener('pageswap', (e) => {
  const g = (e as PageSwapEvent).activation, hedef = kimlik(g?.entry?.url ?? '');
  const id = hedef ?? (g?.navigationType === 'traverse' ? kimlik(location.pathname) : undefined);
  odunc.forEach((o) => { if (o) o.style.viewTransitionName = 'none'; });
  adlar.forEach(([o, ad]) => { o.style.viewTransitionName = id && !kaynak && (ad.startsWith('on-') || ad.slice(3) === id) ? ad : 'none'; });
  odunc = hedef && kaynak ? kaynak : [];
  odunc.forEach((o, i) => { if (o) o.style.viewTransitionName = i === 2 ? 'on-ev' : `${i ? 'is' : 'ad'}-${id}`; });
  kaynak = null;
});
