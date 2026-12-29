import { durumYaz } from './durum';
import { hareketli } from './hareket';
import { sayac, yaziDegis } from './ince';

// 0: hesap istendi · 1: garson ekledi, kasa eski tutarda · 2: eski tutar kaydedilmedi, hesap yenilendi · 3: doğru tutar kaydedildi · 4: değişmemiş hesap kaydedildi
const alan = document.getElementById('tepsy')!;
const metin = JSON.parse(alan.dataset.metin!) as { durum: string[][]; dugme: Record<'ekle' | 'eklendi' | 'eskiKaydet' | 'yeniKaydet' | 'kaydedildi' | 'bastan', string>; eski: string; yeni: string; etiket: string[] };
const bul = <T extends HTMLElement>(s: string) => alan.querySelector<T>(s)!;
const gorunen = bul('.gorunen'), guncel = bul('.guncel'), garson = bul('.garson'), kasa = bul('.kasa');
const tutar = bul('.tutar'), ekle = bul('.ekle'), kaydet = bul('.kaydet'), ucan = bul('.ucan'), kutu = bul('.iki-yan');
let ucus: Animation | undefined;

/** Dar ekranda garson üstte, kasa alttadır. */
const altAlta = () => garson.getBoundingClientRect().bottom <= kasa.getBoundingClientRect().top + 1;
/** Dar ekranda sıradaki iş ekrana gelir: garsonun kartı tek satıra iner, kasa düğmesiyle birlikte görünür. */
function kaydir(ust: number, hedef: number) {
  const fark = ust - kasa.getBoundingClientRect().top;
  if (hareketli()) for (const o of [bul('.ayrim'), kasa]) o.animate([{ translate: `0 ${fark}px` }, { translate: '0 0' }], { duration: 560, easing: 'cubic-bezier(.4,0,.1,1)' });
  scrollTo({ top: hedef, behavior: hareketli() ? 'smooth' : 'auto' });
}

/** Eklenen satır garsonun telefonundan kalkar, kasanın kenarında bekler, kayıt reddedilince hesaptaki yerine oturur. */
function uc(nereden: HTMLElement, nereye: 'kenar' | 'satir') {
  const k = kutu.getBoundingClientRect(), a = nereden.getBoundingClientRect(), u = ucan.getBoundingClientRect(), f = bul('.fis').getBoundingClientRect();
  const s = bul('.fis .yeni').getBoundingClientRect(), dar = altAlta();
  const yer = (x: number, y: number, o = 1, d = 0) => ({ transform: `translate(${x - k.left}px,${y - k.top}px) scale(${o}) rotate(${d}deg)` });
  const bas = nereye === 'kenar' ? yer(a.left, a.top) : { transform: getComputedStyle(ucan).transform };
  const son = nereye === 'satir' ? yer(s.left, s.top, 0.92, -9.7) : dar ? yer(k.left + k.width - u.width - 24, f.top - u.height * 0.7, 1, -4) : yer(f.left - u.width * 0.55, s.top - u.height * 0.4, 1, -5);
  ucus?.cancel();
  if (!hareketli()) { ucus = ucan.animate([{ ...son, opacity: nereye === 'kenar' ? 0 : 1 }, { ...son, opacity: nereye === 'kenar' ? 1 : 0 }], { duration: 300, fill: 'both' }); return; }
  ucus = nereye === 'kenar'
    ? ucan.animate([{ ...bas, opacity: 0 }, { opacity: 1, offset: 0.15 }, { ...son, opacity: 1 }], { duration: 720, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'both' })
    : ucan.animate([{ ...bas, opacity: 1 }, { opacity: 1, offset: 0.7 }, { ...son, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' });
}

const etiket = bul('.tutar-adi');
/** Reddedilen tutar doğru kayıt yapılana kadar üstü çizili durur, fark yanında görünür. */
function gec(d: number) {
  alan.dataset.d = String(d);
  const ad = metin.etiket[d > 2 ? 2 : d === 2 ? 1 : 0];
  if (etiket.textContent !== ad) { etiket.textContent = ad; etiket.animate([{ opacity: 0 }, { opacity: 1 }], 300); }
  durumYaz(alan, metin.durum[d]);
}
const son = () => Number(alan.dataset.d) > 2;

ekle.addEventListener('click', () => {
  if (alan.dataset.d !== '0') return;
  const dar = altAlta(), ust = kasa.getBoundingClientRect().top;
  gec(1);
  yaziDegis(ekle, metin.dugme.eklendi, true);
  ekle.setAttribute('aria-disabled', 'true');
  uc(bul(dar ? '.ozet' : '.cihaz .yeni'), 'kenar');
  sayac(guncel, metin.yeni);
  if (!dar) return;
  const alt = scrollY + kasa.getBoundingClientRect().bottom;
  kaydet.focus({ preventScroll: true });
  kaydir(ust, alt + 20 - innerHeight);
});

kaydet.addEventListener('click', () => {
  const d = Number(alan.dataset.d);
  if (son()) {
    const dar = altAlta(), ust = kasa.getBoundingClientRect().top;
    gec(0);
    ucus?.cancel();
    for (const t of [tutar, gorunen, guncel]) sayac(t, metin.eski);
    if (dar) kaydir(ust, scrollY + garson.getBoundingClientRect().top - 24);
    yaziDegis(kaydet, metin.dugme.eskiKaydet);
    yaziDegis(ekle, metin.dugme.ekle);
    ekle.removeAttribute('aria-disabled');
    kaydet.classList.remove('bos');
  } else if (d === 1) {
    gec(2);
    uc(ucan, 'satir');
    sayac(tutar, metin.yeni);
    yaziDegis(kaydet, metin.dugme.yeniKaydet);
    if (hareketli()) bul('.fis').animate([0, -1.1, 0.8, -0.5, 0.2, 0].map((x) => ({ translate: `${x}cqw 0` })), { duration: 380, easing: 'ease-out' });
    // Denemeyi yapana kapanışta kendi yaptığı söylenir. Bilgi bu sayfadan çıkmaz.
    document.querySelector<HTMLElement>('.gordu')!.hidden = false;
  } else {
    gec(d === 2 ? 3 : 4);
    if (d === 2) sayac(gorunen, metin.yeni);
    if (d === 0) ekle.setAttribute('aria-disabled', 'true');
    yaziDegis(kaydet, metin.dugme.kaydedildi, true);
    setTimeout(() => { if (son()) { yaziDegis(kaydet, metin.dugme.bastan); kaydet.classList.add('bos'); } }, 1900);
  }
});
