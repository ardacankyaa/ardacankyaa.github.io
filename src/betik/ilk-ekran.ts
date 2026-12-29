// İlk ekran: kaya uzaktan üç parça hâlinde gelip birleşir. Sayfa kayınca aynı yerlerinden ayrılır,
// her parça bir projenin nesnesini gösterir. Listeden bir proje seçmek de kayayı açar.
// Kaya, görselin derinlik haritasına giydirilmiş hâlidir (WebGL). WebGL yoksa sabit görsel aynı geçişi yapar.
import { hareketli } from './hareket';

const bul = <T extends Element>(s: string, k: ParentNode = document) => k.querySelector<T>(s)!;
const ilk = document.getElementById('ilk')!, tablo = bul<HTMLElement>('.tablo', ilk), kutu = document.getElementById('kaya')!;
const img = bul('img', kutu) as HTMLImageElement, yigin = bul<HTMLElement>('.yigin>div', ilk), liste = bul<HTMLElement>('.isl ul', ilk);
const ad = bul<SVGElement>('h1>svg', ilk), secili = bul<HTMLElement>('.secili-is>span', ilk);
const golgesi = bul<HTMLElement>('.golge', ilk), altYazi = [...ilk.querySelectorAll<HTMLElement>('.is,.soz,.kim')];
const satirlar = [...liste.children] as HTMLElement[], dilimler = [...yigin.children] as HTMLElement[];
const dilimNo = dilimler.map((d) => Number(d.dataset.no));

const PAY = 0.1, GX = 200, GY = 160, UZAK = 1100;
const arasi = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const yumusak = (t: number) => t * t * (3 - 2 * t), cikis = (t: number) => 1 - (1 - t) ** 4;
const kar = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- Sahnenin durumu ---------- */
/** Kaydırma yolunun taşın ayrılmasına ayrılan bölümü; kalanı projeleri tek tek öne getirir */
const BOL = 0.4;
/** Kaya parçalarının 17° dönmüş hâldeki eni, boyu ve ortası (tuval birimi: en 400, boy 320) */
const PARCALAR = [{ en: 404, boy: 125, x: 17, y: 63 }, { en: 412, boy: 83, x: -3, y: -16 }, { en: 359, boy: 67, x: -18, y: -78 }], DONUS = -0.3;
/** Üst parça önce kalkar, alt ve orta parça ardından gelir */
const SIRA = [0, 0.1, 0.05], SUREN = 0.9;
/** Her parçanın gideceği yer: projesinin taşının durduğu yer ve büyüklük */
let hedefler: { x: number; y: number; z: number; r: number }[] = [], en = 0, golge = 0;
const e3 = [0, 0, 0];
let kalir = false, yol = 0, fazla = 0, dy = 0, boyH = 0, va = 0, vb = 0;
let a = 0, b = 0, odak = -1, fareSecim = -1, tusSecim = -1, kare = 0, once = 0, acilis = -1, sonKayma = -1e9;
const g = dilimler.map(() => 0), fare = { x: 0, y: 0 }, bakis = { x: 0, y: 0 };
const aci = { x: 0, y: 0 }, tut = { x: 0, y: 0 };
let tutuyor = false, kalkis = 0, basla = true;
let cizKaya: (() => void) | undefined, boyutla: ((o: number) => void) | undefined;
// Cihaz yetişemezse kayanın çözünürlüğü düşer: altı kare üst üste ağır gelirse bir kademe iner.
// Kaya durunca son kare yeniden tam çözünürlükte çizilir.
const TAM = Math.min(devicePixelRatio, 2);
// Dokunmatik ekranda taş büyüktür: hareket ederken 1,5 katla çizilir, durunca netleşir.
let agir = 16, oran = matchMedia('(pointer:coarse)').matches ? Math.min(TAM, 1.5) : TAM;

/** Sahnenin üstüne uzaklık. Yerleşimden okunur: pencere büyürken öğeler yeni yerlerine kayıyor olsa da doğru kalır. */
const ustu = (o: HTMLElement) => { let y = 0; for (let e: HTMLElement | null = o; e && e !== tablo; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; return y; };
/** Öğenin ortası, sahneye göre. Pencere büyürken süren kayma hareketini katmaz. */
const orta = (o: HTMLElement) => {
  let x = o.offsetWidth / 2, y = o.offsetHeight / 2;
  for (let e: HTMLElement | null = o; e && e !== tablo; e = e.offsetParent as HTMLElement | null) {
    const t = e.classList.contains('dilim') ? null : new DOMMatrix(getComputedStyle(e).transform);
    x += e.offsetLeft + (t?.e ?? 0); y += e.offsetTop + (t?.f ?? 0);
  }
  return { x, y };
};
const olc = () => {
  yol = Math.max(0, ilk.offsetHeight - tablo.offsetHeight);
  // Kısa telefonda sahne ekrandan uzundur: önce o kadar kayar, sonra durur ve taş ayrılır
  ilk.style.setProperty('--tablo', `${tablo.offsetHeight}px`);
  fazla = Math.max(0, -parseFloat(getComputedStyle(tablo).top) || 0);
  const bas = secili.parentElement!;
  // Dar ekranda liste yerinde kalır, geniş ekranda başlığın altına çıkar
  kalir = getComputedStyle(ilk).getPropertyValue('--liste').trim() === 'kalir';
  dy = kalir || !yol ? 0 : ustu(bas) + bas.offsetHeight + Math.max(18, innerHeight * 0.035) - ustu(liste);
  boyH = yigin.offsetHeight;
  en = kutu.offsetWidth;
  const k = orta(kutu);
  hedefler = PARCALAR.map((p, i) => {
    const d = dilimler[i];
    if (!d) return { x: 0, y: (1 - i) * 0.34, z: 0.84, r: 1 };
    const m = orta(d), z = (d.offsetWidth * 0.96) / ((p.en * en) / 400);
    const [ust, alt] = d.dataset.tas!.split(',').map(Number);
    // r: taş, kaya parçasından ne kadar yüksek. Dönüşürken fark ikisine bölüşülür, biri uzar öbürü basık başlar.
    const r = Math.sqrt(Math.min(1.5, Math.max(1, ((alt - ust) * d.offsetHeight) / ((p.boy * z * en) / 400))));
    return { x: (m.x - k.x) / (en / 2) - (z * p.x) / 200, y: (k.y - m.y - d.offsetHeight * ((ust + alt) / 2 - 0.5)) / (en * 0.4) - (z * p.y) / 160, z, r };
  });
};
/** Parçanın ortası, bütün hâldeki yerine göre (piksel): kaya da üstünde beliren taş da bu yolu izler */
const yolda = (i: number, e: number) => {
  const p = PARCALAR[i], h = hedefler[i], q = DONUS * (e - 1), c = Math.cos(q), s = Math.sin(q), z = kar(1, h.z, e), b = en / 400;
  return { x: ((p.x * c - p.y * s) * z + h.x * e * 200) * b, y: ((p.x * s + p.y * c) * z + h.y * e * 160) * b, z };
};
/** Sönümlü yay: hızı da taşır, tekerleğin adımları harekete basamak olarak yansımaz */
const yay = (v: number, hiz: number, hedef: number, sure: number, dt: number): [number, number] => {
  const w = 2 / sure, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3), f = v - hedef, t = (hiz + w * f) * dt;
  const y = hedef + (f + t) * k, h = (hiz - w * t) * k;
  return Math.abs(y - hedef) < 0.0006 && Math.abs(h) < 0.004 ? [hedef, 0] : [y, h];
};
const sec = (n: number) => {
  if (n === odak) return;
  satirlar[odak]?.classList.remove('secili'); satirlar[n]?.classList.add('secili');
  ilk.classList.toggle('secim', n >= 0);
  odak = n;
};

const yerlestir = () => {
  const h = hareketli(), tek = odak >= 0 ? 1 : 0;
  e3.forEach((_, i) => { e3[i] = yumusak(arasi(a, SIRA[i], SIRA[i] + SUREN)); });
  ad.style.transform = h && b ? `translateY(${-arasi(b, 0, 0.62) * 103}%)` : '';
  secili.style.transform = h ? `translateY(${(1 - arasi(b, 0.4, 1)) * 135}%)` : 'none';
  if (!h) { ad.style.opacity = String(1 - b); secili.style.opacity = String(b); } else ad.style.opacity = secili.style.opacity = '';
  altYazi.forEach((e) => { e.style.opacity = b ? String(1 - arasi(b, 0, 0.24)) : ''; e.style.pointerEvents = b > 0.2 ? 'none' : ''; });
  // Silinen satırlar taşların önünde durur; dokunuşu onlara bırakır
  altYazi[0].parentElement!.style.pointerEvents = b > 0.2 ? 'none' : '';
  liste.parentElement!.style.transform = dy && b && h ? `translateY(${dy * b}px)` : '';
  // Kaya, parçaların her biri yerine varıp projesinin taşına dönüşünce çekilir. WebGL yoksa sabit görsel yavaşça solar.
  const bitti = dilimler.length > 2 && e3.every((e) => e > 0.97), sol = h && cizKaya ? +bitti : arasi(a, 0.25, 0.6);
  kutu.style.opacity = sol ? String(1 - sol) : '';
  golge = h ? yumusak(arasi(a, 0.02, 0.5)) : 0;
  golgesi.style.opacity = golge ? String(1 - golge) : '';
  kutu.style.pointerEvents = a > 0.3 ? 'none' : '';
  yigin.style.visibility = a > 0.02 ? 'visible' : '';
  dilimler.forEach((d, i) => {
    const yon = i - (dilimler.length - 1) / 2, one = g[i], geri = tek * (1 - one);
    const e = e3[i] ?? a;
    d.style.opacity = String((h ? yumusak(arasi(e, 0.4, 0.78)) : a) * (1 - 0.62 * geri * arasi(a, 0.6, 1)));
    if (!h) { d.style.transform = ''; return; }
    const su = yolda(i, e), son = yolda(i, 1);
    const x = su.x - son.x + bakis.x * (10 + 7 * i) * e, y = son.y - su.y + (yon * boyH * 0.012 + bakis.y * (6 + 5 * i) - one * boyH * 0.008) * e;
    d.style.transform = `translate3d(${x}px,${y}px,0) rotate(${(e - 1) * 17.2}deg) scale(${(su.z / son.z) * (1 + (0.075 * one - 0.03 * geri) * e)}) scaleY(${kar(1 / hedefler[i].r, 1, yumusak(arasi(e, 0.55, 1)))})`;
  });
};

const adim = (t: number) => {
  const dt = once ? Math.min(48, t - once) : 16; once = t;
  const h = hareketli(), p = yol ? arasi(scrollY, fazla, fazla + yol) : 0, secim = tusSecim >= 0 ? tusSecim : fareSecim;
  const ka = arasi(p, 0, BOL), n = satirlar.length;
  // Kaya kaydırmayı izler. Başlık ve liste ise eşik geçilince kendi hızında değişir, yarım harfle durmaz.
  let ha = Math.max(ka, secim >= 0 ? 1 : 0);
  // Dar ekranda seçilen projenin cümlesi tanıtımın yerine gelir, ikisi birlikte durmaz
  const hb = ka > (b > 0.5 ? 0.36 : 0.44) || (kalir && secim >= 0) ? 1 : 0;
  if (!h) ha = secim >= 0 ? 1 : hb;
  sec(secim >= 0 ? secim : p > BOL ? Math.min(n - 1, Math.floor(arasi(p, BOL, 1) * n)) : -1);

  // Sayfanın ortasına gelinmişse (menü, geri tuşu) sahne o hâliyle başlar, baştan oynamaz
  if (basla) { basla = false; if (scrollY > 60) { a = ha; b = hb; dilimNo.forEach((no, i) => { g[i] = no === odak ? 1 : 0; }); } }
  const yakin = (v: number, hedef: number, sure: number) => (Math.abs(hedef - v) < 0.0008 ? hedef : v + (hedef - v) * (1 - Math.exp(-dt / sure)));
  if (h) {
    [a, va] = yay(a, va, ha, secim >= 0 || Math.abs(ka - a) > 0.4 ? 0.34 : 0.17, dt / 1000);
    [b, vb] = yay(b, vb, hb, 0.26, dt / 1000);
  } else { a = yakin(a, ha, 150); b = yakin(b, hb, 150); va = vb = 0; }
  let sur = a !== ha || b !== hb;
  dilimNo.forEach((no, i) => { const w = no === odak ? 1 : 0; g[i] = yakin(g[i], w, 130); if (g[i] !== w) sur = true; });
  const bx = h ? fare.x : 0, by = h ? fare.y : 0;
  bakis.x = yakin(bakis.x, bx, 170); bakis.y = yakin(bakis.y, by, 170);
  const ax = tutuyor ? tut.x : bx * 0.14, ay = tutuyor ? tut.y : by * 0.08, sure = tutuyor ? 45 : 200;
  aci.x = yakin(aci.x, ax, sure); aci.y = yakin(aci.y, ay, sure); kalkis = yakin(kalkis, tutuyor ? 1 : 0, 110);
  if (bakis.x !== bx || bakis.y !== by || aci.x !== ax || aci.y !== ay || kalkis !== (tutuyor ? 1 : 0) || tutuyor) sur = true;
  if (acilis >= 0) { acilis += dt; if (acilis > 2300) acilis = -1; sur = true; }

  yerlestir();
  if (cizKaya && kutu.style.opacity !== '0') {
    agir = kar(agir, dt, 0.06);
    if (agir > 26 && oran > 0.75) { oran *= 0.7; agir = 16; }
    boyutla?.(sur ? oran : TAM);
    cizKaya();
  }
  kare = sur ? requestAnimationFrame(adim) : 0;
};
const uyan = () => { if (!kare) { once = 0; kare = requestAnimationFrame(adim); } };

/* ---------- Kaya (WebGL) ---------- */
const TEPE = `attribute vec3 k;attribute vec3 n;uniform vec4 a;uniform vec4 d;uniform vec2 h;uniform float s;varying vec2 u;varying vec3 v;varying vec3 w;
void main(){u=vec2(k.x/400.+.5,.5-k.y/320.);
float cy=cos(a.x+d.w),sy=sin(a.x+d.w),cx=cos(a.y),sx=sin(a.y),cz=cos(a.z),sz=sin(a.z);
mat3 r=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy);mat3 q=mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);
vec3 p=q*(r*(k-vec3(0.,0.,38.)))+vec3(0.,0.,38.);v=q*(r*n);w=n;p.xy=mat2(cz,sz,-sz,cz)*p.xy;p.y=(p.y-h.y)*h.x+h.y;
float e=(${UZAK}.-p.z)/${UZAK}.;gl_Position=vec4((p.x/200.*d.z+d.x*e)*s,(p.y/160.*d.z+d.y*e)*s,-p.z/400.*e,e);}`;
// o: parça (-1 bütün), aralık, sis, çizginin ne kadarı çekildi
const PARCA = `precision mediump float;uniform sampler2D t;uniform vec4 o;varying vec2 u;varying vec3 v;varying vec3 w;
void main(){vec4 c=texture2D(t,u);if(c.a<.02)discard;
if(o.x>-.5){float z=.014*sin(u.x*17.+1.1)+.008*abs(fract(u.x*7.3)-.5)+.009*abs(fract(u.x*19.7+.3)-.5)+.005*abs(fract(u.x*53.1)-.5)+.02*(c.g-.2)-.44*(u.x-.5);
float m=u.y-.45-z,l=u.y-.66-z*.9;
float k=o.x<.5?-m:o.x<1.5?min(m,-l):l;if(k<0.)discard;
c.rgb*=mix(1.,.3+.7*smoothstep(.0,.022,k),o.y);}
float g=smoothstep(.22,.42,c.b-c.r)*smoothstep(o.w-.03,o.w+.03,1.12-u.y*1.12);
c.rgb=mix(c.rgb,vec3(.025,.055,.1),g);
vec3 l=normalize(vec3(-.62,.62,.48));
float f=max(dot(normalize(v),l),-.15)-max(dot(normalize(w),l),-.15);
c.rgb*=clamp(1.+f*1.35,.35,1.9);
gl_FragColor=mix(vec4(c.rgb,c.a),vec4(.027,.071,.122,1.)*c.a,o.z)*smoothstep(1.,.8,o.z);}`;
// Parçaların geldiği yer: x, y (tuvalin yarısı 1), bakış açısı
const UZAKTAN = [[-0.42, 0.42, -0.9], [0.5, 0.06, 0.8], [-0.16, -0.5, -0.7]];

// Kurulum tek seferde yapılırsa açılıştaki yazılar donar. İş, karelerin arasına birkaç milisaniyelik parçalarla dağılır.
const kareArasi = () => new Promise<void>((r) => { requestAnimationFrame(() => { setTimeout(r); }); });
/** Görseli sayfayı bekletmeden çözer. Tarayıcı yapamazsa görselin kendisi kullanılır. */
const coz = async () => {
  try {
    return await createImageBitmap(await (await fetch(img.currentSrc)).blob(), { premultiplyAlpha: 'premultiply' });
  } catch { return img; }
};

async function kur() {
  // Başka sayfadan gelinirken geçiş bitene kadar sabit görsel durur; kaya kurulumu geçişi takmasın
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await (window as unknown as { gecis?: Promise<void> }).gecis?.catch(() => {});
  const harita = new Image(); harita.src = kutu.dataset.derinlik!;
  await Promise.all([img.decode(), harita.decode()]);
  const resim = await coz();
  await kareArasi();
  const tuval = document.createElement('canvas');
  const gl = tuval.getContext('webgl', { antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;
  // Derleme arka planda sürer; sonucu yalnızca bitince sorulur, erken sormak sayfayı bekletir
  const kosut = gl.getExtension('KHR_parallel_shader_compile');
  const prog = gl.createProgram()!;
  for (const [tur, kod] of [[gl.VERTEX_SHADER, TEPE], [gl.FRAGMENT_SHADER, PARCA]] as const) {
    const o = gl.createShader(tur)!;
    gl.shaderSource(o, kod); gl.compileShader(o); gl.attachShader(prog, o);
  }
  gl.bindAttribLocation(prog, 0, 'k'); gl.bindAttribLocation(prog, 1, 'n');
  gl.linkProgram(prog);
  await kareArasi();

  const ara = document.createElement('canvas');
  ara.width = GX; ara.height = GY;
  const ac = ara.getContext('2d', { willReadFrequently: true })!;
  ac.drawImage(harita, 0, 0, GX, GY);
  const ham = ac.getImageData(0, 0, GX, GY).data;
  const z = new Float32Array(GX * GY);
  for (let y = 0; y < GY; y++) { if (y % 20 === 19) await kareArasi(); for (let x = 0; x < GX; x++) {
    let t = 0, m = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const X = Math.min(GX - 1, Math.max(0, x + i)), Y = Math.min(GY - 1, Math.max(0, y + j)), k = i || j ? 1 : 2;
      t += ham[(Y * GX + X) * 4] * k; m += k;
    }
    z[y * GX + x] = t / m / 2.2 - 16;
  } }
  const kose = new Float32Array(GX * GY * 6), al = (x: number, y: number) => z[Math.min(GY - 1, Math.max(0, y)) * GX + Math.min(GX - 1, Math.max(0, x))];
  for (let y = 0; y < GY; y++) { if (y % 40 === 0) await kareArasi(); for (let x = 0; x < GX; x++) {
    const p = (y * GX + x) * 6, Z = al(x, y), d = (UZAK - Z) / UZAK; // durağan hâlde kamera görselin aynısını görür
    kose[p] = ((x + 0.5) * 2 - 200) * d; kose[p + 1] = (160 - (y + 0.5) * 2) * d; kose[p + 2] = Z;
    const nx = (al(x - 1, y) - al(x + 1, y)) / 4, ny = (al(x, y + 1) - al(x, y - 1)) / 4, u = Math.hypot(nx, ny, 1);
    kose[p + 3] = nx / u; kose[p + 4] = ny / u; kose[p + 5] = 1 / u;
  } }
  await kareArasi();
  const sira = new Uint16Array((GX - 1) * (GY - 1) * 6);
  for (let y = 0, s = 0; y < GY - 1; y++) for (let x = 0; x < GX - 1; x++) {
    const i = y * GX + x;
    sira[s++] = i; sira[s++] = i + GX; sira[s++] = i + 1; sira[s++] = i + 1; sira[s++] = i + GX; sira[s++] = i + GX + 1;
  }

  do await kareArasi(); while (kosut && !gl.isContextLost() && !gl.getProgramParameter(prog, kosut.COMPLETION_STATUS_KHR));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, kose, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sira, gl.STATIC_DRAW);
  for (const y of [0, 1]) { gl.enableVertexAttribArray(y); gl.vertexAttribPointer(y, 3, gl.FLOAT, false, 24, y * 12); }
  const yer = (i: string) => gl.getUniformLocation(prog, i), uA = yer('a'), uD = yer('d'), uO = yer('o'), uH = yer('h');
  gl.uniform1f(yer('s'), 1 / (1 + 2 * PAY));
  await kareArasi();
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, resim);
  if (resim !== img) (resim as ImageBitmap).close();
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let en = 0, son = 0;
  boyutla = (o) => {
    const w = img.clientWidth * (1 + 2 * PAY), h = img.clientHeight * (1 + 2 * PAY);
    if (en === w && son === o) return;
    en = w; son = o;
    tuval.width = Math.round(w * o); tuval.height = Math.round(h * o);
    gl.viewport(0, 0, tuval.width, tuval.height);
  };
  cizKaya = () => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const h = hareketli(), ayri = h ? a : 0, cizgi = acilis < 0 ? 1.3 : yumusak(arasi(acilis, 1250, 2050)) * 1.3;
    gl.uniform4f(uA, aci.x, aci.y, 0, 0); gl.uniform2f(uH, 1, 0);
    const bas = acilis >= 0 && acilis < 1750;
    if (!bas && !ayri) {
      gl.uniform4f(uD, 0, 0, 1 + kalkis * 0.025, 0); gl.uniform4f(uO, -1, 0, 0, cizgi);
      gl.drawElements(gl.TRIANGLES, sira.length, gl.UNSIGNED_SHORT, 0);
      return;
    }
    for (let i = 0; i < 3; i++) {
      const gel = bas ? cikis(arasi(acilis, i * 130, 1350 + i * 130)) : 1, git = 1 - gel;
      const e = ayri ? e3[i] : 0, k = hedefler[i], sis = dilimler[i] ? yumusak(arasi(e, 0.6, 0.96)) : 0;
      gl.uniform4f(uA, aci.x * (1 - e), aci.y * (1 - e), e * DONUS, 0);
      const q = DONUS * (e - 1), pr = PARCALAR[i];
      gl.uniform2f(uH, kar(1, k.r, yumusak(arasi(e, 0, 0.6))), pr.x * Math.sin(q) + pr.y * Math.cos(q));
      gl.uniform4f(uD, UZAKTAN[i][0] * git + k.x * e, UZAKTAN[i][1] * git + k.y * e, kar(0.3, 1, gel) * kar(1, k.z, e), UZAKTAN[i][2] * git);
      gl.uniform4f(uO, i, Math.min(1, git * 5 + e * 8), Math.max(git, sis), cizgi);
      gl.drawElements(gl.TRIANGLES, sira.length, gl.UNSIGNED_SHORT, 0);
    }
  };

  // İlk çizim ekrana konmadan yapılır: ekran kartının hazırlığı biter, taş sonra girer
  boyutla(oran);
  tuval.className = 'kaya-tuval';
  cizKaya(); gl.flush();
  await kareArasi(); await kareArasi();
  if ('acilis' in document.documentElement.dataset && hareketli() && scrollY < 60) acilis = 0;
  cizKaya();
  img.closest('picture')!.after(tuval);
  kutu.classList.add('canli');
  new ResizeObserver(() => { boyutla?.(TAM); cizKaya?.(); }).observe(img);
  tuval.addEventListener('webglcontextlost', () => { cizKaya = undefined; kutu.classList.remove('canli'); tuval.remove(); });
  uyan();

  // Kaya çekilince döner, sınıra yaklaştıkça direnir, bırakılınca yerine döner. Dokunmak projeleri açar.
  const diren = (v: number, s: number) => s * Math.tanh(v / s);
  let bx = 0, by = 0, ax = 0, ay = 0, oynadi = false;
  tuval.addEventListener('pointerdown', (e) => {
    tutuyor = true; oynadi = false; bx = e.clientX; by = e.clientY; ax = tut.x = aci.x; ay = tut.y = aci.y;
    tuval.setPointerCapture(e.pointerId); uyan();
  });
  tuval.addEventListener('pointermove', (e) => {
    if (!tutuyor) return;
    if (Math.hypot(e.clientX - bx, e.clientY - by) > 6) oynadi = true;
    tut.x = diren(ax + ((e.clientX - bx) / img.clientWidth) * 1.5, 0.56);
    tut.y = diren(ay + ((e.clientY - by) / img.clientWidth) * 0.6, 0.16);
  });
  tuval.addEventListener('pointerup', () => { tutuyor = false; uyan(); if (!oynadi && yol) scrollTo({ top: fazla + yol * (BOL + 0.06), behavior: hareketli() ? 'smooth' : 'auto' }); });
  tuval.addEventListener('pointercancel', () => { tutuyor = false; uyan(); });
}

/* ---------- Olaylar ---------- */
olc(); yerlestir();
addEventListener('scroll', () => { sonKayma = performance.now(); fareSecim = -1; uyan(); }, { passive: true });
new ResizeObserver(() => { olc(); uyan(); }).observe(tablo);
document.fonts?.ready.then(() => { olc(); uyan(); });
addEventListener('hareket', () => { olc(); if (hareketli() && scrollY < 60 && cizKaya) acilis = 0; uyan(); });
satirlar.forEach((s, i) => {
  // Yalnızca fare gerçekten kıpırdarsa seçer: sayfa kayarken satırın imlecin altına gelmesi seçim değildir
  s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && performance.now() - sonKayma > 180 && fareSecim !== i) { fareSecim = i; uyan(); } });
  s.addEventListener('focusin', () => { if (s.querySelector(':focus-visible')) { tusSecim = i; uyan(); } });
  s.addEventListener('focusout', () => { tusSecim = -1; uyan(); });
});
liste.addEventListener('pointerleave', () => { fareSecim = -1; uyan(); });
altYazi.at(-1)!.addEventListener('focusin', () => { if (b > 0.4) scrollTo({ top: 0 }); });
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  tablo.addEventListener('pointermove', (e) => { fare.x = e.clientX / innerWidth - 0.5; fare.y = e.clientY / innerHeight - 0.5; if (hareketli()) uyan(); });
  tablo.addEventListener('pointerleave', () => { fare.x = fare.y = 0; uyan(); });
}
uyan();
kur().catch(() => { /* sabit görsel yerinde kalır */ });
