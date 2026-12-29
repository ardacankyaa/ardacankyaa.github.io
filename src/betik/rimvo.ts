import zarflar from './zarflar.json';
import { durumYaz } from './durum';
import { hareketli } from './hareket';
import { yaziDegis } from './ince';

/** İki plak, iki dalga, bir çizgi. Tek saat: ses açıksa ses saati, değilse sayfa saati. */
const VURUS = 16, DILIM = 16, KAYMA = 0.37;
const alan = document.getElementById('rimvo')!;
const metin = JSON.parse(alan.dataset.metin!) as { durum: Record<'bos' | 'kaymis' | 'esit' | 'bitti', string[]>; esle: string; cozul: string; sesHatasi: string };
const bul = <T extends HTMLElement>(s: string) => alan.querySelector<T>(s)!;
const dugme = { sesli: bul('.sesli'), sessiz: bul('.sessiz'), esle: bul('.esle'), durdur: bul('.durdur') };
const surgu = bul<HTMLInputElement>('input[type=range]'), tuval = bul<HTMLCanvasElement>('canvas');
const plaklar = [...alan.querySelectorAll<SVGPathElement>('.sahne .iz')], bpmler = [...alan.querySelectorAll<HTMLElement>('.bpm b')];
const x = tuval.getContext('2d')!;

const kanallar = [
  { zarf: zarflar['after-hours'], bpm: 118, asil: 118, bas: 0, renk: '#C9B590' },
  { zarf: zarflar['open-circuit'], bpm: 124, asil: 124, bas: KAYMA, renk: '#AAB7C7' },
];
let calan = false, esit = false, bitti = false, basla = 0, kay = 0, kayAn = -9, kare = 0;
let ctx: AudioContext | undefined, kazanc: GainNode[] = [], kaynak: (AudioBufferSourceNode | undefined)[] = [], tampon: AudioBuffer[] = [];
let sesli = false;

const an = () => (sesli && ctx ? ctx.currentTime : performance.now() / 1000);
const vurus = (k: number, t = an()) => kanallar[k].bas + ((t - basla) * kanallar[k].bpm) / 60;

/** Parça adlarının yeri: dalga üstlerinden geçmez */
let pay = 0;
function boyut() {
  const r = tuval.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  tuval.width = Math.round(r.width * d);
  tuval.height = Math.round(r.height * d);
  x.setTransform(d, 0, 0, d, 0, 0);
  const ad = tuval.parentElement!.querySelector<HTMLElement>('.kanal-A')!;
  pay = ad.offsetTop + ad.offsetHeight + 2;
  ciz();
}

function ciz() {
  const W = tuval.clientWidth, H = tuval.clientHeight, ek = W * (matchMedia('(max-width:680px)').matches ? 0.5 : 0.45);
  const genis = Math.max(64, W / 13), t = an(), yari = H / 2 - pay, a = Number(surgu.value) / 100;
  x.clearRect(0, 0, W, H);
  kanallar.forEach((k, i) => {
    let b = calan ? vurus(i, t) : k.bas + 2;
    if (i === 1) b -= kay * (1 - Math.min(1, Math.max(0, (t - kayAn) / 0.5))) ** 3;
    const orta = i ? H - pay - yari / 2 : pay + yari / 2, bas = Math.floor((b - ek / genis) * DILIM), son = Math.ceil((b + (W - ek) / genis) * DILIM);
    x.globalAlpha = 0.35 + 0.65 * Math.min(1, 2 * (i ? a : 1 - a));
    x.fillStyle = k.renk;
    for (let q = bas; q <= son; q++) {
      const n = VURUS * DILIM, g = k.zarf[((q % n) + n) % n] / 99, px = ek + (q / DILIM - b) * genis, h = Math.max(2, g * (yari - 10));
      x.fillRect(px, orta - h / 2, Math.max(1.5, genis / DILIM - 1.5), h);
    }
    if (calan) plaklar[i]?.setAttribute('transform', `rotate(${((b * 60) / k.asil) * 200 % 360})`);
  });
  x.globalAlpha = 1;
}

function dongu() {
  ciz();
  if (calan) kare = requestAnimationFrame(dongu);
}

function sesBaslat(k: number) {
  if (!ctx || !tampon[k]) return;
  kaynak[k]?.stop();
  const s = ctx.createBufferSource(), v = 60 / kanallar[k].asil, b = ((vurus(k) % VURUS) + VURUS) % VURUS;
  s.buffer = tampon[k];
  s.loop = true;
  s.loopStart = v; // dosyanın iki yanında birer vuruş pay var
  s.loopEnd = v * (VURUS + 1);
  s.playbackRate.value = kanallar[k].bpm / kanallar[k].asil;
  s.connect(kazanc[k]);
  s.start(0, v + b * v);
  kaynak[k] = s;
}

function gecis() {
  const a = Number(surgu.value) / 100;
  kazanc.forEach((g, i) => g.gain.setTargetAtTime(Math.cos(((i ? 1 - a : a) * Math.PI) / 2), ctx!.currentTime, 0.02));
  surgu.setAttribute('aria-valuetext', `A %${100 - Number(surgu.value)}, B %${surgu.value}`);
  yerlestir();
  if (!calan) { ciz(); return; }
  // "Tek başına çalıyor" yazısı yalnızca A'nın sesi gerçekten sıfırken, sürgü uçtayken durur
  if (esit && bitti !== ucta()) { bitti = !bitti; durumYaz(alan, metin.durum[bitti ? 'bitti' : 'esit']); }
}

const ucta = () => surgu.value === surgu.max;

/** Taştaki topuz, sayfadaki sürgüyle birlikte kayar */
function yerlestir() { alan.style.setProperty('--s', String(Number(surgu.value) / 50 - 1)); }

function esle(ac: boolean) {
  const t = an(), once = vurus(1, t);
  esit = ac;
  const b = kanallar[1];
  b.bpm = ac ? 118 : 124;
  const hedef = ac ? Math.round(once - vurus(0, t)) + vurus(0, t) : once;
  b.bas = hedef - ((t - basla) * b.bpm) / 60;
  kay = hedef - once;
  kayAn = t;
  if (sesli) sesBaslat(1);
  yaz();
}

function yaz() {
  dugme.sesli.hidden = dugme.sessiz.hidden = calan;
  dugme.esle.hidden = dugme.durdur.hidden = !calan;
  yaziDegis(dugme.esle, esit ? metin.cozul : metin.esle);
  dugme.esle.classList.toggle('bos', esit);
  alan.toggleAttribute('data-esit', esit);
  bpmler[1].textContent = String(kanallar[1].bpm);
  bitti = calan && esit && ucta();
  durumYaz(alan, metin.durum[!calan ? 'bos' : bitti ? 'bitti' : esit ? 'esit' : 'kaymis']);
}

async function cal(istek: boolean) {
  sesli = false;
  if (istek) {
    try {
      ctx ??= new AudioContext();
      const hazir = ctx.resume();
      if (!tampon.length) {
        tampon = await Promise.all(alan.dataset.ses!.split(',').map(async (u) => ctx!.decodeAudioData(await (await fetch(u)).arrayBuffer())));
        kazanc = tampon.map(() => { const g = ctx!.createGain(); g.connect(ctx!.destination); return g; });
      }
      await hazir;
      sesli = true;
    } catch {
      sesli = false;
    }
  }
  kanallar[0].bas = 0;
  Object.assign(kanallar[1], { bas: KAYMA, bpm: 124 });
  esit = false;
  kay = 0;
  basla = an();
  calan = true;
  if (sesli) { gecis(); sesBaslat(0); sesBaslat(1); }
  yaz();
  if (istek && !sesli) durumYaz(alan, [metin.durum.kaymis[0], metin.sesHatasi]);
  dugme.esle.focus({ preventScroll: true });
  cancelAnimationFrame(kare);
  dongu();
}

function durdur() {
  calan = false;
  kaynak.forEach((s) => s?.stop());
  kaynak = [];
  ctx?.suspend();
  esit = false;
  Object.assign(kanallar[1], { bas: KAYMA, bpm: 124 });
  cancelAnimationFrame(kare);
  yaz();
  sesli = false;
  ciz();
}

dugme.sesli.addEventListener('click', () => cal(true));
dugme.sessiz.addEventListener('click', () => cal(false));
dugme.esle.addEventListener('click', () => esle(!esit));
dugme.durdur.addEventListener('click', () => { durdur(); dugme.sesli.focus({ preventScroll: true }); });
surgu.addEventListener('input', gecis);

// Uçta direnç: sürgü sonuna gelince çekmeye devam eden parmağa azalarak uyar, bırakınca yerine döner
let tasma = 0;
const esnet = (px: number) => {
  tasma = px;
  surgu.style.transition = px ? 'none' : 'translate .4s cubic-bezier(.23,1,.32,1)';
  surgu.style.translate = px ? `${px}px 0` : '0 0';
  alan.style.setProperty('--s', String(Number(surgu.value) / 50 - 1 + px / 90));
};
surgu.addEventListener('pointerdown', (e) => surgu.setPointerCapture(e.pointerId));
surgu.addEventListener('pointermove', (e) => {
  if (!surgu.hasPointerCapture(e.pointerId) || !hareketli()) return;
  const r = surgu.getBoundingClientRect(), sol = r.left - tasma, sag = r.right - tasma, d = e.clientX < sol ? e.clientX - sol : e.clientX > sag ? e.clientX - sag : 0;
  if (d || tasma) esnet(16 * Math.tanh(d / 90));
});
for (const o of ['pointerup', 'pointercancel']) surgu.addEventListener(o, () => { if (tasma) esnet(0); });
document.addEventListener('visibilitychange', () => { if (document.hidden && calan) durdur(); });
new ResizeObserver(boyut).observe(tuval);
yerlestir();
yaz();
