// Hareket tercihi. Açılış değeri Sayfa.astro'nun başındaki kısa betikte konur: ziyaretçinin seçimi, yoksa sistem ayarı.
// "az" hareketsiz demek değildir: yer değiştirme durur, yumuşak belirmeler kalır.
const kok = document.documentElement;
export const hareketli = () => kok.dataset.hareket === 'acik';

const dugmeler = document.querySelectorAll<HTMLButtonElement>('.hareket');
const yaz = () => dugmeler.forEach((d) => { d.lastChild!.textContent = hareketli() ? d.dataset.azalt! : d.dataset.ac!; });
yaz();
dugmeler.forEach((d) => d.addEventListener('click', () => {
  kok.dataset.hareket = hareketli() ? 'az' : 'acik';
  try { localStorage.setItem('hareket', kok.dataset.hareket); } catch { /* saklanamazsa bu sayfada geçerli kalır */ }
  yaz();
  dispatchEvent(new Event('hareket'));
}));
