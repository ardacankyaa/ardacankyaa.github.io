import { durumYaz } from './durum';
import { hareketli } from './hareket';
import { yaziDegis } from './ince';

const alan = document.getElementById('chalko')!;
const metin = JSON.parse(alan.dataset.metin!) as { durum: string[][]; dugme: string[] };
const dugme = alan.querySelector<HTMLElement>('.dugme')!;

dugme.addEventListener('click', () => {
  const d = (Number(alan.dataset.d) + 1) % 3;
  alan.dataset.d = String(d);
  durumYaz(alan, metin.durum[d]);
  yaziDegis(dugme, metin.dugme[d]);
  dugme.classList.toggle('bos', d === 2);
  alan.querySelectorAll<HTMLElement>('[data-asama]').forEach((o) => {
    o.hidden = o.dataset.asama !== String(d);
    // Yeni satırlar komut satırında olduğu gibi sırayla düşer
    if (!o.hidden) [...o.querySelectorAll('span')].forEach((s, i) => s.animate([{ opacity: 0, transform: hareketli() ? 'translateY(6px)' : 'none' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 120 + i * 55, easing: 'ease-out', fill: 'backwards' }));
  });
});
// Turuncu tuşa basmak da aynı işi görür
alan.querySelector('.isaretli')!.addEventListener('click', () => dugme.click());
