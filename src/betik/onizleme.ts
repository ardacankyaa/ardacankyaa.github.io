// Proje listesinin yanındaki pencere: görseller tek şerittir, seçilen satırın görseli gelene kadar şerit kayar.
document.querySelectorAll<HTMLElement>('.pliste').forEach((k) => {
  const satirlar = [...k.querySelectorAll<HTMLElement>('li')], serit = k.querySelector<HTMLElement>('.onizleme>div')!;
  let secili = -1;
  const goster = (n: number) => {
    if (n === secili) return;
    satirlar[secili]?.classList.remove('secili');
    satirlar[n].classList.add('secili');
    serit.style.transform = `translateY(${-100 * n}%)`;
    secili = n;
  };
  satirlar.forEach((s, i) => {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') goster(i); });
    s.addEventListener('focusin', () => goster(i));
  });
  goster(0);
  // Liste yaklaşınca bütün görseller iner, hızlı geçişte boş kare görünmez
  new IntersectionObserver((g, o) => {
    if (!g[0].isIntersecting) return;
    o.disconnect();
    if (serit.offsetWidth) serit.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
  }, { rootMargin: '600px 0px' }).observe(k);
});
