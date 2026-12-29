import { hareketli } from './hareket';

/** Sonuç yazısı hemen değişir (ekran okuyucu beklemez), göze bulanıktan nete gelir. */
export function durumYaz(alan: HTMLElement, [kisa, uzun]: string[]) {
  const p = alan.querySelector<HTMLElement>('.durum')!;
  if (p.querySelector('b')!.textContent === kisa) return;
  p.querySelector('b')!.textContent = kisa;
  p.querySelector('span')!.textContent = uzun;
  [...p.children].forEach((c, i) => c.animate([{ opacity: 0, filter: hareketli() ? 'blur(5px)' : 'none' }, { opacity: 1, filter: 'none' }], { duration: 320, delay: i * 90, easing: 'ease', fill: 'backwards' }));
}
