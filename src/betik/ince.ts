// Küçük geçişler: düğme yazısı bulanıklaşarak değişir, tutarın yalnızca değişen haneleri döner.
import { hareketli } from './hareket';

export const TIK = '<svg class="tik" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4.5 12.8l5 5L19.5 6.8"/></svg>';

/** Yazıyı değiştirir. Yeni yazı hemen erişilebilir olur, eskisi üstünde bulanıklaşarak kaybolur. */
export function yaziDegis(kutu: HTMLElement, yazi: string, tik = false) {
  const eski = kutu.cloneNode(true) as HTMLElement, ic = eski.innerHTML;
  kutu.innerHTML = `<span class="yeni-yazi">${tik ? TIK : ''}<span></span></span>`;
  kutu.querySelector('.yeni-yazi')!.lastElementChild!.textContent = yazi;
  const golge = document.createElement('span');
  golge.className = 'eski-yazi'; golge.setAttribute('aria-hidden', 'true'); golge.innerHTML = ic;
  kutu.append(golge);
  const b = hareketli() ? 'blur(5px)' : 'none';
  golge.animate([{ opacity: 1, filter: 'none' }, { opacity: 0, filter: b }], { duration: 170, easing: 'ease', fill: 'forwards' }).onfinish = () => golge.remove();
  kutu.firstElementChild!.animate([{ opacity: 0, filter: b }, { opacity: 1, filter: 'none' }], { duration: 260, delay: 70, easing: 'ease', fill: 'backwards' });
}

/** Sayaç: her hane kendi maskesinde kayar, soldan sağa küçük gecikmeyle. Ekran okuyucu yalnızca sonucu duyar. */
export function sayac(kutu: HTMLElement, yeni: string) {
  const eski = kutu.dataset.deger ?? kutu.textContent!;
  kutu.dataset.deger = yeni;
  if (!hareketli() || eski.length !== yeni.length) { kutu.textContent = yeni; if (eski !== yeni) kutu.animate([{ opacity: 0 }, { opacity: 1 }], 300); return; }
  kutu.innerHTML = `<span class="gizli">${yeni}</span><span aria-hidden="true"></span>`;
  let sira = 0;
  kutu.lastElementChild!.append(...[...yeni].map((h, i) => {
    if (h === eski[i]) return h;
    const s = document.createElement('span');
    s.className = 'hane'; s.innerHTML = `<i>${eski[i]}</i><i>${h}</i>`;
    const ay = { duration: 620, delay: 90 * sira++, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' as const };
    s.children[0].animate([{ transform: 'none' }, { transform: 'translateY(-105%)' }], ay);
    s.children[1].animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], ay);
    return s;
  }));
}
