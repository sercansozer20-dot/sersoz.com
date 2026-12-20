/* SERSOZ — kaydırmayla gezilen canlı 3D robot hücresi.
 * Kaynak: bu dosya; derlenmiş hali sersoz.com/hucre.js (esbuild ile tek dosya).
 * Sahne: konveyör, lazer tarama kapısı, robot kol (gerçek ters kinematik), palet, PLC panosu, SCADA ekranı.
 * Kaydırma: [data-durak] bölümleri kamera duraklarına eşlenir. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const tuval = document.getElementById('hucre');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobil = innerWidth < 760;

const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobil ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x06080b);
sahne.fog = new THREE.FogExp2(0x06080b, 0.045);
const pmrem = new THREE.PMREMGenerator(renderer);
sahne.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
sahne.environmentIntensity = 0.22;

const kamera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

/* ---------------------------------------------------------------- malzemeler */
const M = {
  boya: new THREE.MeshPhysicalMaterial({ color: 0xf26b1d, metalness: 0.25, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  koyuMetal: new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.8, roughness: 0.38 }),
  celik: new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.95, roughness: 0.22 }),
  sasi: new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.7, roughness: 0.45 }),
  bant: new THREE.MeshStandardMaterial({ color: 0x15181c, metalness: 0.1, roughness: 0.85 }),
  karton: new THREE.MeshStandardMaterial({ color: 0xb98b57, metalness: 0, roughness: 0.78 }),
  bantKoli: new THREE.MeshStandardMaterial({ color: 0xd9c7a3, metalness: 0, roughness: 0.5 }),
  ahsap: new THREE.MeshStandardMaterial({ color: 0x8a6a45, metalness: 0, roughness: 0.9 }),
  pano: new THREE.MeshStandardMaterial({ color: 0x8d9298, metalness: 0.5, roughness: 0.42 }),
  zemin: new THREE.MeshStandardMaterial({ color: 0x0d0f12, metalness: 0.55, roughness: 0.42 }),
  sari: new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.6 }),
  siyah: new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.6 }),
  lazer: new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  lazerCizgi: new THREE.MeshBasicMaterial({ color: 0xff3b24 }),
  camgri: new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, metalness: 0, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.08, depthWrite: false }),
};
function kutu(w, h, d, m, x = 0, y = 0, z = 0, ebeveyn = sahne) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; ebeveyn.add(o); return o;
}
function silindir(r, h, m, ebeveyn, seg = 40) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  o.castShadow = true; o.receiveShadow = true; ebeveyn.add(o); return o;
}

/* ---------------------------------------------------------------- zemin */
const zemin = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), M.zemin);
zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; sahne.add(zemin);
const izgara = new THREE.GridHelper(80, 80, 0x2a3038, 0x1b2026);
izgara.position.y = 0.002; izgara.material.transparent = true; izgara.material.opacity = 0.35; sahne.add(izgara);
/* sarı-siyah güvenlik şeridi (hücre çevresi) */
(function () {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#f5c400'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#111';
  for (let x = -32; x < 288; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  const cerit = (w, x, z, r) => {
    const tt = t.clone(); tt.repeat.set(w / 0.8, 1); tt.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.1), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.7 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = r; m.position.set(x, 0.004, z); m.receiveShadow = true; sahne.add(m);
  };
  cerit(9, 0.5, -3.2, 0); cerit(9, 0.5, 3.4, 0); cerit(6.6, -4, 0.1, Math.PI / 2); cerit(6.6, 5, 0.1, Math.PI / 2);
})();

/* ---------------------------------------------------------------- konveyör */
const KONV = { x0: -9, x1: 1.2, z: 0, y: 0.86, gen: 0.62 };
const konveyor = new THREE.Group(); sahne.add(konveyor);
const bantUzun = KONV.x1 - KONV.x0;
const bantDoku = (function () {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#16191d'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#20252b'; g.fillRect(0, 0, 6, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bantUzun * 4, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const bant = kutu(bantUzun, 0.04, KONV.gen, new THREE.MeshStandardMaterial({ map: bantDoku, roughness: 0.85 }), (KONV.x0 + KONV.x1) / 2, KONV.y, KONV.z, konveyor);
kutu(bantUzun, 0.12, 0.05, M.sasi, (KONV.x0 + KONV.x1) / 2, KONV.y - 0.02, KONV.z - KONV.gen / 2 - 0.03, konveyor);
kutu(bantUzun, 0.12, 0.05, M.sasi, (KONV.x0 + KONV.x1) / 2, KONV.y - 0.02, KONV.z + KONV.gen / 2 + 0.03, konveyor);
for (let x = KONV.x0 + 0.4; x < KONV.x1; x += 1.4) {
  kutu(0.06, KONV.y - 0.06, 0.06, M.sasi, x, (KONV.y - 0.06) / 2, KONV.z - KONV.gen / 2, konveyor);
  kutu(0.06, KONV.y - 0.06, 0.06, M.sasi, x, (KONV.y - 0.06) / 2, KONV.z + KONV.gen / 2, konveyor);
  kutu(0.05, 0.05, KONV.gen, M.sasi, x, 0.2, KONV.z, konveyor);
}
/* sona dayanak */
kutu(0.06, 0.18, KONV.gen + 0.1, M.sari, KONV.x1 + 0.03, KONV.y + 0.05, KONV.z, konveyor);

/* ---------------------------------------------------------------- koliler */
const KOLI = { w: 0.42, h: 0.3, d: 0.34 };
const koliGeo = new THREE.BoxGeometry(KOLI.w, KOLI.h, KOLI.d);
const bantGeo = new THREE.BoxGeometry(KOLI.w + 0.002, 0.003, 0.07);
function koliYap() {
  const g = new THREE.Group();
  const k = new THREE.Mesh(koliGeo, M.karton); k.castShadow = true; k.receiveShadow = true; g.add(k);
  const b = new THREE.Mesh(bantGeo, M.bantKoli); b.position.y = KOLI.h / 2; g.add(b);
  sahne.add(g); return g;
}
const HIZ = 0.55; // m/s
const ALIS_X = KONV.x1 - KOLI.w / 2 - 0.02;
const koliler = [];
for (let i = 0; i < 6; i++) { const k = koliYap(); k.position.set(KONV.x0 + 0.5 + i * 1.7, KONV.y + 0.02 + KOLI.h / 2, KONV.z); koliler.push({ o: k, durum: 'bant' }); }

/* ---------------------------------------------------------------- tarama kapısı */
const TARAMA_X = -3.4;
const kapi = new THREE.Group(); kapi.position.set(TARAMA_X, 0, KONV.z); sahne.add(kapi);
kutu(0.12, 2.0, 0.12, M.koyuMetal, 0, 1.0, -0.62, kapi);
kutu(0.12, 2.0, 0.12, M.koyuMetal, 0, 1.0, 0.62, kapi);
kutu(0.16, 0.16, 1.4, M.koyuMetal, 0, 2.02, 0, kapi);
const sensor = kutu(0.22, 0.16, 0.3, M.boya, 0, 1.86, 0, kapi);
kutu(0.12, 0.02, 0.12, new THREE.MeshBasicMaterial({ color: 0x220000 }), 0, 1.77, 0, kapi);
/* lazer yelpazesi */
const yelpaze = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.76, 0), new THREE.Vector3(0, KONV.y + 0.02, -0.34), new THREE.Vector3(0, KONV.y + 0.02, 0.34)]), M.lazer);
kapi.add(yelpaze);
const lazerCizgi = kutu(0.012, 0.006, 0.68, M.lazerCizgi, 0, KONV.y + 0.03, 0, kapi); lazerCizgi.castShadow = false;
const lazerIsik = new THREE.PointLight(0xff2a1a, 1.2, 2.2, 2); lazerIsik.position.set(0, KONV.y + 0.25, 0); kapi.add(lazerIsik);

/* nokta bulutu hologramı: kapının üstünde, taranan kolinin profili birikir */
const BULUT_N = 5200;
const bulutGeo = new THREE.BufferGeometry();
const bulutPos = new Float32Array(BULUT_N * 3), bulutRenk = new Float32Array(BULUT_N * 3);
bulutGeo.setAttribute('position', new THREE.BufferAttribute(bulutPos, 3));
bulutGeo.setAttribute('color', new THREE.BufferAttribute(bulutRenk, 3));
bulutGeo.setDrawRange(0, 0);
const bulut = new THREE.Points(bulutGeo, new THREE.PointsMaterial({ size: 0.022, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
bulut.position.set(TARAMA_X, 2.55, KONV.z); sahne.add(bulut);
const holoCerceve = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 0.5, 0.8)), new THREE.LineBasicMaterial({ color: 0x3ad1ff, transparent: true, opacity: 0.25 }));
holoCerceve.position.copy(bulut.position).add(new THREE.Vector3(0, 0.12, 0)); sahne.add(holoCerceve);
let bulutSay = 0;
const renk = new THREE.Color();
function bulutEkle(xRel) {
  /* xRel: kolinin tarama düzlemine göre konumu; üst yüzey + bant profili */
  for (let j = 0; j < 34 && bulutSay < BULUT_N; j++) {
    const z = -0.34 + (j / 33) * 0.68;
    const icinde = Math.abs(z) < KOLI.d / 2 && Math.abs(xRel) < KOLI.w / 2;
    let y = icinde ? KOLI.h : 0;
    if (icinde && Math.abs(z) < 0.035) y += 0.004; // bant
    y += (Math.random() - 0.5) * 0.004;
    const i = bulutSay++ * 3;
    bulutPos[i] = -xRel * 2.4; bulutPos[i + 1] = y * 1.2; bulutPos[i + 2] = z * 1.1;
    renk.setHSL(0.62 - (y / KOLI.h) * 0.5, 0.9, 0.55);
    bulutRenk[i] = renk.r; bulutRenk[i + 1] = renk.g; bulutRenk[i + 2] = renk.b;
  }
  bulutGeo.setDrawRange(0, bulutSay);
  bulutGeo.attributes.position.needsUpdate = true; bulutGeo.attributes.color.needsUpdate = true;
}

/* ---------------------------------------------------------------- robot */
const ROBOT = new THREE.Vector3(2.15, 0, -1.05);
const L1 = 1.05, L2 = 0.95, OMUZ_Y = 0.95, UC = 0.34; // uç: bilekten kavrama noktasına
const robot = new THREE.Group(); robot.position.copy(ROBOT); sahne.add(robot);
kutu(0.9, 0.08, 0.9, M.koyuMetal, 0, 0.04, 0, robot);
const govdeAlt = silindir(0.34, 0.3, M.koyuMetal, robot); govdeAlt.position.y = 0.23;
const taban = new THREE.Group(); taban.position.y = 0.38; robot.add(taban); // yaw
const tur = silindir(0.3, 0.26, M.boya, taban); tur.position.y = 0.13;
kutu(0.36, 0.5, 0.42, M.boya, 0.05, 0.45, 0, taban);
const omuz = new THREE.Group(); omuz.position.set(0.1, OMUZ_Y - 0.38, 0); taban.add(omuz);
const omuzMil = silindir(0.17, 0.5, M.koyuMetal, omuz); omuzMil.rotation.x = Math.PI / 2;
const kol1 = kutu(L1, 0.24, 0.26, M.boya, L1 / 2, 0, 0, omuz);
const motor1 = silindir(0.11, 0.22, M.koyuMetal, omuz); motor1.rotation.x = Math.PI / 2; motor1.position.set(0, 0, -0.32);
const dirsek = new THREE.Group(); dirsek.position.x = L1; omuz.add(dirsek);
const dirsekMil = silindir(0.14, 0.4, M.koyuMetal, dirsek); dirsekMil.rotation.x = Math.PI / 2;
kutu(L2, 0.17, 0.19, M.boya, L2 / 2, 0, 0, dirsek);
kutu(0.32, 0.22, 0.22, M.boya, -0.12, 0, 0, dirsek);
const bilek = new THREE.Group(); bilek.position.x = L2; dirsek.add(bilek);
const bilekMil = silindir(0.09, 0.26, M.koyuMetal, bilek); bilekMil.rotation.x = Math.PI / 2;
/* kavrayıcı: bileğin +x ekseni aşağı bakar */
const kav = new THREE.Group(); bilek.add(kav);
const flans = silindir(0.075, 0.08, M.celik, kav); flans.rotation.z = Math.PI / 2; flans.position.x = 0.1;
kutu(0.06, 0.12, 0.42, M.koyuMetal, 0.17, 0, 0, kav);
const parmak1 = kutu(0.18, 0.05, 0.03, M.celik, 0.27, 0, 0, kav);
const parmak2 = kutu(0.18, 0.05, 0.03, M.celik, 0.27, 0, 0, kav);
const durumLed = kutu(0.04, 0.04, 0.04, new THREE.MeshBasicMaterial({ color: 0x35ff7a }), 0.15, 0.08, 0, kav);
/* kablo kanalı (süs) */
const kablo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.1, 0.12, -0.16), new THREE.Vector3(0.45, 0.28, -0.18), new THREE.Vector3(0.95, 0.14, -0.16)]), 20, 0.025, 8), M.siyah);
omuz.add(kablo);

function ik(hedef, bilekAci = 0) {
  /* hedef: kavrama noktasının dünya konumu */
  const yerel = hedef.clone().sub(ROBOT);
  const yaw = Math.atan2(-yerel.z, yerel.x);
  taban.rotation.y = yaw;
  const r = Math.hypot(yerel.x, yerel.z) - 0.1;
  const dy = yerel.y + UC - OMUZ_Y; // bilek merkezi kavramanın UC kadar üstünde
  const d = Math.min(L1 + L2 - 1e-3, Math.hypot(r, dy));
  const a1 = Math.atan2(dy, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const a2 = -(Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
  omuz.rotation.z = a1; dirsek.rotation.z = a2; bilek.rotation.z = -Math.PI / 2 - a1 - a2;
  kav.rotation.x = bilekAci - yaw;
}
function kavrayici(acik) {
  const g = 0.06 + acik * 0.18;
  parmak1.position.z = -g; parmak2.position.z = g;
}

/* ---------------------------------------------------------------- palet */
const PALET = new THREE.Vector3(2.4, 0, 1.25);
const palet = new THREE.Group(); palet.position.copy(PALET); sahne.add(palet);
for (const z of [-0.5, 0, 0.5]) kutu(1.2, 0.1, 0.12, M.ahsap, 0, 0.05, z, palet);
for (const x of [-0.52, -0.26, 0, 0.26, 0.52]) kutu(0.14, 0.03, 1.15, M.ahsap, x, 0.115, 0, palet);
const DIZI = [];
for (let kat = 0; kat < 3; kat++) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++)
  DIZI.push(new THREE.Vector3(PALET.x - 0.23 + i * 0.46, 0.13 + KOLI.h * (kat + 1), PALET.z - 0.36 + j * 0.36));

/* ---------------------------------------------------------------- PLC panosu */
const PANO = new THREE.Vector3(-1.6, 0, -2.6);
const pano = new THREE.Group(); pano.position.copy(PANO); sahne.add(pano);
kutu(1.6, 2.0, 0.5, M.pano, 0, 1.1, 0, pano);
kutu(1.6, 0.1, 0.5, M.koyuMetal, 0, 0.05, 0, pano);
/* açık kapı içi: siyah arka plaka, DIN rayları, modüller */
const ic = kutu(1.42, 1.8, 0.02, new THREE.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.6 }), 0, 1.1, 0.26, pano);
const ledler = [];
const raySatir = [1.75, 1.35, 0.95];
raySatir.forEach((y, s) => {
  kutu(1.3, 0.035, 0.02, M.celik, 0, y, 0.28, pano);
  let x = -0.6;
  const genis = s === 0 ? [0.12, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.12, 0.12] : s === 1 ? [0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09] : [0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06];
  for (const w of genis) {
    if (x + w > 0.64) break;
    const renkMod = s === 0 && x < -0.5 ? 0x18a7a7 : s === 2 ? 0x8a8f96 : 0x2b2f35;
    kutu(w - 0.008, 0.28, 0.12, new THREE.MeshStandardMaterial({ color: renkMod, roughness: 0.5, metalness: 0.2 }), x + w / 2, y, 0.34, pano);
    if (s < 2) for (let k = 0; k < 3; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x113311 });
      const led = kutu(0.012, 0.012, 0.01, mat, x + w / 2, y + 0.07 - k * 0.035, 0.405, pano); led.castShadow = false;
      ledler.push({ mat, faz: Math.random() * 10, hiz: 0.5 + Math.random() * 3, renk: Math.random() < 0.8 ? 0x35ff7a : 0xffa21a });
    }
    x += w;
  }
});
/* kablo kanalları */
kutu(1.3, 0.08, 0.08, M.siyah, 0, 1.55, 0.32, pano); kutu(1.3, 0.08, 0.08, M.siyah, 0, 1.15, 0.32, pano); kutu(1.3, 0.08, 0.08, M.siyah, 0, 0.72, 0.32, pano);
/* açık kapı */
const kapak = new THREE.Group(); kapak.position.set(0.8, 0, 0.26); kapak.rotation.y = -1.9; pano.add(kapak);
kutu(1.6, 1.9, 0.04, M.pano, -0.8, 1.1, 0, kapak);
/* HMI kapağın dışında */
const hmiTuval = document.createElement('canvas'); hmiTuval.width = 320; hmiTuval.height = 200;
const hmiDoku = new THREE.CanvasTexture(hmiTuval); hmiDoku.colorSpace = THREE.SRGBColorSpace;
const hmi = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), new THREE.MeshBasicMaterial({ map: hmiDoku, toneMapped: false }));
hmi.position.set(-0.8, 1.35, -0.025); hmi.rotation.y = Math.PI; kapak.add(hmi);
kutu(0.54, 0.36, 0.02, M.siyah, -0.8, 1.35, -0.02, kapak);
/* sinyal kulesi */
const kule = new THREE.Group(); kule.position.set(0.6, 2.1, 0.1); pano.add(kule);
const kuleRenk = [0x35ff7a, 0xffa21a, 0xff3b30].map((c, i) => {
  const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25 });
  const o = silindir(0.045, 0.08, mat, kule, 16); o.position.y = 0.05 + i * 0.085; return mat;
});

/* ---------------------------------------------------------------- SCADA ekranı */
const scTuval = document.createElement('canvas'); scTuval.width = 1024; scTuval.height = 576;
const scDoku = new THREE.CanvasTexture(scTuval); scDoku.colorSpace = THREE.SRGBColorSpace; scDoku.anisotropy = 4;
const ekranGrup = new THREE.Group(); ekranGrup.position.set(-6.2, 0, -2.3); ekranGrup.rotation.y = 0.55; sahne.add(ekranGrup);
kutu(0.1, 1.6, 0.1, M.koyuMetal, 0, 0.8, -0.1, ekranGrup);
kutu(0.7, 0.05, 0.5, M.koyuMetal, 0, 0.025, -0.1, ekranGrup);
kutu(2.36, 1.38, 0.08, M.siyah, 0, 2.15, 0, ekranGrup);
const ekran = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 1.26), new THREE.MeshBasicMaterial({ map: scDoku, toneMapped: false }));
ekran.position.set(0, 2.15, 0.045); ekranGrup.add(ekran);

/* ---------------------------------------------------------------- ışıklar */
sahne.add(new THREE.HemisphereLight(0x8090a8, 0x050608, 0.18));
const ana = new THREE.SpotLight(0xfff1e0, 110, 30, 0.5, 0.75, 1.6);
ana.position.set(3, 9, 5); ana.target.position.set(0, 0.5, 0); ana.castShadow = true;
ana.shadow.mapSize.set(mobil ? 1024 : 2048, mobil ? 1024 : 2048); ana.shadow.bias = -0.0004; ana.shadow.normalBias = 0.02;
sahne.add(ana, ana.target);
const arka = new THREE.DirectionalLight(0x6f8fd8, 0.45); arka.position.set(-6, 5, -8); sahne.add(arka);
const turuncuIsik = new THREE.PointLight(0xff7a2a, 4, 9, 2); turuncuIsik.position.set(4.5, 2.2, 2.5); sahne.add(turuncuIsik);
const ekranYansima = new THREE.PointLight(0x3ad1ff, 3, 5, 2); ekranYansima.position.set(-5.6, 2.1, -1.4); sahne.add(ekranYansima);
/* tavan şerit lambaları */
for (let x = -8; x <= 6; x += 3.5) {
  const l = kutu(2.2, 0.04, 0.12, new THREE.MeshBasicMaterial({ color: 0xffffff }), x, 6.2, 0); l.castShadow = false;
}

/* ---------------------------------------------------------------- son işlem */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(sahne, kamera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------------------------------------------------------------- canlı tablolar */
const veri = { adet: 1284, oee: 87.4, cevrim: 6.2, iz: Array.from({ length: 90 }, (_, i) => 60 + 12 * Math.sin(i / 8) + Math.random() * 4), iz2: Array.from({ length: 90 }, (_, i) => 40 + 8 * Math.cos(i / 11) + Math.random() * 3) };
function scadaCiz(t) {
  const g = scTuval.getContext('2d'), W = 1024, H = 576;
  g.fillStyle = '#0a1220'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0f1b2e'; g.fillRect(0, 0, W, 52);
  g.fillStyle = '#e9f2ff'; g.font = '600 22px system-ui, sans-serif'; g.fillText('HAT 3 · PALETLEME HÜCRESİ', 24, 34);
  g.fillStyle = '#35ff7a'; g.beginPath(); g.arc(W - 150, 26, 7, 0, 7); g.fill();
  g.fillStyle = '#9fb3cc'; g.font = '500 18px system-ui'; g.fillText('OTOMATİK', W - 134, 33);
  const kart = (x, y, w, bas, deg, birim, renkK) => {
    g.fillStyle = '#101d31'; g.fillRect(x, y, w, 118);
    g.fillStyle = '#7f93ad'; g.font = '500 16px system-ui'; g.fillText(bas, x + 18, y + 32);
    g.fillStyle = renkK; g.font = '700 46px system-ui'; g.fillText(deg, x + 18, y + 88);
    g.fillStyle = '#7f93ad'; g.font = '500 18px system-ui'; g.fillText(birim, x + 22 + g.measureText(deg).width * 46 / 46, y + 88);
  };
  g.font = '700 46px system-ui';
  kart(24, 72, 310, 'ÜRETİM ADEDİ', String(veri.adet), '', '#ffffff');
  kart(356, 72, 310, 'OEE', veri.oee.toFixed(1), ' %', '#35ff7a');
  kart(688, 72, 312, 'ÇEVRİM SÜRESİ', veri.cevrim.toFixed(1), ' sn', '#ffb340');
  /* trend */
  const tx = 24, ty = 214, tw = 976, th = 330;
  g.fillStyle = '#0d1828'; g.fillRect(tx, ty, tw, th);
  g.strokeStyle = '#1b2a40'; g.lineWidth = 1;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(tx, ty + i * th / 6); g.lineTo(tx + tw, ty + i * th / 6); g.stroke(); }
  for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(tx + i * tw / 12, ty); g.lineTo(tx + i * tw / 12, ty + th); g.stroke(); }
  const cizgi = (dizi, renkC) => {
    g.strokeStyle = renkC; g.lineWidth = 3; g.beginPath();
    dizi.forEach((v, i) => { const x = tx + (i / (dizi.length - 1)) * tw, y = ty + th - (v / 100) * th; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
  };
  cizgi(veri.iz, '#3ad1ff'); cizgi(veri.iz2, '#f26b1d');
  g.fillStyle = '#7f93ad'; g.font = '500 15px system-ui'; g.fillText('Hat hızı (kutu/dk)', tx + 16, ty + 26);
  g.fillStyle = '#f26b1d'; g.fillText('Motor yükü (%)', tx + 180, ty + 26);
  scDoku.needsUpdate = true;
}
function hmiCiz(t) {
  const g = hmiTuval.getContext('2d');
  g.fillStyle = '#e8ecf1'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#0b2545'; g.fillRect(0, 0, 320, 34);
  g.fillStyle = '#fff'; g.font = '600 15px system-ui'; g.fillText('KONVEYÖR 1', 12, 23);
  g.fillStyle = '#1f2937'; g.font = '500 13px system-ui';
  g.fillText('Hız', 14, 62); g.fillText('Sayaç', 14, 92); g.fillText('Durum', 14, 122);
  g.font = '700 15px system-ui'; g.fillText(HIZ.toFixed(2) + ' m/s', 120, 62); g.fillText(String(veri.adet), 120, 92);
  g.fillStyle = '#16a34a'; g.fillText('ÇALIŞIYOR', 120, 122);
  g.fillStyle = '#0b2545'; g.fillRect(14, 148, 136, 38); g.fillStyle = '#f26b1d'; g.fillRect(170, 148, 136, 38);
  g.fillStyle = '#fff'; g.font = '600 13px system-ui'; g.fillText('START', 60, 172); g.fillText('RESET', 216, 172);
  hmiDoku.needsUpdate = true;
}

/* ---------------------------------------------------------------- robot döngüsü */
const EV = new THREE.Vector3(2.1, 2.0, 0.1);
let rob = { faz: 'bekle', t: 0, koli: null, hedef: 0, bas: EV.clone() };
const anlik = EV.clone();
const yumusak = (x) => x * x * (3 - 2 * x);
function yol(a, b, t, kavis = 0) {
  const p = a.clone().lerp(b, yumusak(t));
  p.y += Math.sin(Math.PI * t) * kavis; return p;
}
function robotAdim(dt) {
  rob.t += dt;
  const alis = new THREE.Vector3(ALIS_X, KONV.y + 0.02 + KOLI.h + 0.005, KONV.z);
  const ustAlis = alis.clone().add(new THREE.Vector3(0, 0.45, 0));
  const birak = DIZI[rob.hedef].clone().add(new THREE.Vector3(0, 0.005, 0));
  const ustBirak = birak.clone().add(new THREE.Vector3(0, 0.45, 0));
  const F = { git: 1.1, in: 0.55, tut: 0.25, cik: 0.5, tasi: 1.35, indir: 0.6, birak: 0.25, don: 0.6 };
  let p = anlik, acik = 1, bilekAci = 0;
  const bitti = (s) => rob.t >= s;
  switch (rob.faz) {
    case 'bekle': {
      p = EV; const hazir = koliler.find((k) => k.durum === 'bekliyor');
      if (hazir) { rob = { ...rob, faz: 'git', t: 0, koli: hazir, bas: anlik.clone() }; }
      break;
    }
    case 'git': p = yol(rob.bas, ustAlis, Math.min(1, rob.t / F.git)); if (bitti(F.git)) { rob.faz = 'in'; rob.t = 0; } break;
    case 'in': p = yol(ustAlis, alis, Math.min(1, rob.t / F.in)); if (bitti(F.in)) { rob.faz = 'tut'; rob.t = 0; } break;
    case 'tut': p = alis; acik = 1 - Math.min(1, rob.t / F.tut); if (bitti(F.tut)) { rob.faz = 'cik'; rob.t = 0; rob.koli.durum = 'robot'; } break;
    case 'cik': p = yol(alis, ustAlis, Math.min(1, rob.t / F.cik)); acik = 0; if (bitti(F.cik)) { rob.faz = 'tasi'; rob.t = 0; } break;
    case 'tasi': { const t = Math.min(1, rob.t / F.tasi); p = yol(ustAlis, ustBirak, t, 0.25); acik = 0; bilekAci = (rob.hedef % 3 === 1 ? 0 : 0) + t * 0; if (bitti(F.tasi)) { rob.faz = 'indir'; rob.t = 0; } break; }
    case 'indir': p = yol(ustBirak, birak, Math.min(1, rob.t / F.indir)); acik = 0; if (bitti(F.indir)) { rob.faz = 'birak'; rob.t = 0; } break;
    case 'birak': p = birak; acik = Math.min(1, rob.t / F.birak);
      if (rob.koli.durum === 'robot') { rob.koli.durum = 'palet'; rob.koli.o.position.copy(birak).add(new THREE.Vector3(0, -KOLI.h / 2, 0)); rob.koli.o.rotation.set(0, 0, 0); veri.adet++; }
      if (bitti(F.birak)) { rob.faz = 'don'; rob.t = 0; } break;
    case 'don': p = yol(birak, ustBirak, Math.min(1, rob.t / F.don)); if (bitti(F.don)) {
      rob.hedef++;
      if (rob.hedef >= DIZI.length) { rob.hedef = 0; for (const k of koliler) if (k.durum === 'palet') k.durum = 'geri'; }
      rob.faz = 'bekle'; rob.t = 0; rob.bas = anlik.clone();
    } break;
  }
  anlik.copy(p);
  ik(p, bilekAci);
  kavrayici(acik);
  if (rob.koli && rob.koli.durum === 'robot') {
    rob.koli.o.position.copy(p).add(new THREE.Vector3(0, -KOLI.h / 2, 0));
    rob.koli.o.rotation.y = 0;
  }
}

/* ---------------------------------------------------------------- koli akışı */
let enArka = () => Math.min(...koliler.filter((k) => k.durum === 'bant' || k.durum === 'bekliyor').map((k) => k.o.position.x), Infinity);
function koliAdim(dt) {
  const sirali = koliler.filter((k) => k.durum === 'bant' || k.durum === 'bekliyor').sort((a, b) => b.o.position.x - a.o.position.x);
  let onundeki = Infinity;
  for (const k of sirali) {
    const sinir = Math.min(ALIS_X, onundeki - KOLI.w - 0.12);
    const onceki = k.o.position.x;
    k.o.position.x = Math.min(sinir, k.o.position.x + HIZ * dt);
    k.durum = k.o.position.x >= ALIS_X - 1e-4 ? 'bekliyor' : 'bant';
    /* tarama */
    const xr = k.o.position.x - TARAMA_X;
    if (Math.abs(xr) < KOLI.w / 2 + 0.05 && k.o.position.x !== onceki) {
      if (k.taramaBasi === undefined || k.taramaBitti) { k.taramaBasi = true; k.taramaBitti = false; bulutSay = 0; }
      bulutEkle(xr);
    } else if (k.taramaBasi && xr > KOLI.w / 2 + 0.05) k.taramaBitti = true;
    onundeki = k.o.position.x;
  }
  for (const k of koliler) if (k.durum === 'geri') {
    k.durum = 'bant'; k.taramaBasi = undefined;
    k.o.position.set(Math.min(KONV.x0 + 0.3, enArka() - 1.7), KONV.y + 0.02 + KOLI.h / 2, KONV.z);
  }
  /* sonsuz akış için yeterli koli yoksa palete gitmemiş en eski koliyi kullanma; palet dolunca hepsi geri gelir */
  bantDoku.offset.x -= (HIZ * dt) * bantDoku.repeat.x / bantUzun;
}
/* başlangıçta paletin bir kısmı dolu görünsün */
(function () {
  for (let i = 0; i < 4; i++) {
    const k = koliYap(); k.position.copy(DIZI[i]).add(new THREE.Vector3(0, -KOLI.h / 2, 0));
    koliler.push({ o: k, durum: 'palet' });
  }
  rob.hedef = 4;
})();

/* ---------------------------------------------------------------- kamera durakları */
const KAYMA = mobil ? [0, 0, 0, 0, 0, 0] : [-0.12, 0.2, -0.2, 0.22, -0.2, 0.12]; // görüntüyü metnin karşı tarafına kaydır
const DURAK = [
  { p: [7.2, 4.4, 7.6], h: [-0.8, 0.7, -0.2] },   // genel
  { p: [5.4, 2.5, -3.4], h: [1.6, 1.0, 0.1] },   // robot
  { p: [-1.6, 2.6, 2.4], h: [-3.4, 1.5, 0] },   // görüş
  { p: [-0.2, 1.8, 0.4], h: [-1.6, 1.25, -2.6] },// PLC
  { p: [-3.4, 2.2, 0.6], h: [-6.2, 2.0, -2.3] }, // SCADA
  { p: [0.5, 13, 7.5], h: [-1.0, 0, 0] },       // üstten
];
if (mobil) { DURAK[0].p = [12, 8, 14]; DURAK[5].p = [0.5, 17, 9]; DURAK[1].p = [6.5, 2.8, 4.8]; DURAK[3].p = [-0.4, 1.8, 0.6]; DURAK[4].p = [-2.6, 2.4, 1.8]; DURAK[2].p = [-1, 3, 3.4]; }
const pEgri = new THREE.CatmullRomCurve3(DURAK.map((d) => new THREE.Vector3(...d.p)), false, 'centripetal');
const hEgri = new THREE.CatmullRomCurve3(DURAK.map((d) => new THREE.Vector3(...d.h)), false, 'centripetal');
const bolumler = [...document.querySelectorAll('[data-durak]')];
let ilerleme = 0, hedefIlerleme = 0;
function kaydirmaOku() {
  /* her bölümün ortası ekranın ortasına geldiğinde o durak */
  const orta = innerHeight / 2;
  let deger = 0;
  for (let i = 0; i < bolumler.length; i++) {
    const r = bolumler[i].getBoundingClientRect();
    const m = r.top + r.height / 2;
    if (m <= orta) deger = i;
    if (i < bolumler.length - 1) {
      const r2 = bolumler[i + 1].getBoundingClientRect(), m2 = r2.top + r2.height / 2;
      if (m <= orta && m2 > orta) deger = i + (orta - m) / (m2 - m);
    }
  }
  hedefIlerleme = Math.max(0, Math.min(DURAK.length - 1, deger));
}
addEventListener('scroll', kaydirmaOku, { passive: true });
const fare = new THREE.Vector2();
addEventListener('pointermove', (e) => { fare.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); });

const gosterge = [...document.querySelectorAll('.duraklar li')];
let sonAktif = -1;
function kameraAyarla(il) {
  const u = il / (DURAK.length - 1);
  kamera.position.copy(pEgri.getPoint(u));
  const h = hEgri.getPoint(u);
  kamera.position.x += fare.x * 0.35; kamera.position.y -= fare.y * 0.2;
  kamera.lookAt(h);
  const i0 = Math.min(KAYMA.length - 2, Math.floor(il)), f = yumusak(il - i0);
  const k = KAYMA[i0] + (KAYMA[i0 + 1] - KAYMA[i0]) * f;
  kamera.setViewOffset(innerWidth, innerHeight, k * innerWidth, 0, innerWidth, innerHeight);
  const aktif = Math.round(il);
  if (aktif !== sonAktif) { sonAktif = aktif; gosterge.forEach((li, i) => li.classList.toggle('aktif', i === aktif)); }
}

/* ---------------------------------------------------------------- boyut + döngü */
function boyut() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  kamera.aspect = w / h; kamera.fov = w < h ? 52 : 38; kamera.updateProjectionMatrix();
}
addEventListener('resize', boyut); boyut();

let saat = 0, sonScada = -1, sonHud = -1;
const hud = document.getElementById('hud');
const FAZ = { bekle: 'BEKLE', git: 'YAKLAŞ', in: 'İNİŞ', tut: 'KAVRA', cik: 'KALKIŞ', tasi: 'TAŞI', indir: 'İNİŞ', birak: 'BIRAK', don: 'DÖNÜŞ' };
function kare(dt) {
  saat += dt;
  koliAdim(dt);
  robotAdim(dt);
  /* panodaki ledler */
  for (const l of ledler) l.mat.color.setHex(Math.sin(saat * l.hiz + l.faz) > 0.2 ? l.renk : 0x0f1a0f);
  kuleRenk[0].opacity = 0.95; kuleRenk[1].opacity = Math.sin(saat * 3) > 0.6 ? 0.9 : 0.15; kuleRenk[2].opacity = 0.12;
  /* lazer titreşimi */
  M.lazer.opacity = 0.16 + Math.random() * 0.05;
  bulut.rotation.y = Math.sin(saat * 0.4) * 0.25;
  holoCerceve.rotation.y = bulut.rotation.y;
  if (saat - sonScada > 0.25) {
    sonScada = saat;
    veri.iz.push(Math.max(10, Math.min(95, veri.iz[veri.iz.length - 1] + (Math.random() - 0.5) * 6 + (64 - veri.iz[veri.iz.length - 1]) * 0.05))); veri.iz.shift();
    veri.iz2.push(Math.max(10, Math.min(95, veri.iz2[veri.iz2.length - 1] + (Math.random() - 0.5) * 5 + (42 - veri.iz2[veri.iz2.length - 1]) * 0.06))); veri.iz2.shift();
    veri.oee = Math.max(80, Math.min(93, veri.oee + (Math.random() - 0.5) * 0.3));
    veri.cevrim = 5.9 + Math.random() * 0.6;
    scadaCiz(saat); hmiCiz(saat);
  }
  if (hud && saat - sonHud > 0.1) {
    sonHud = saat;
    const d = (r) => (r * 180 / Math.PI).toFixed(1).padStart(6, ' ');
    hud.textContent = `J1 ${d(taban.rotation.y)}°  J2 ${d(omuz.rotation.z)}°  J3 ${d(dirsek.rotation.z)}°  J5 ${d(bilek.rotation.z)}°  ·  ${FAZ[rob.faz]}  ·  ADET ${veri.adet}`;
  }
  ilerleme += (hedefIlerleme - ilerleme) * Math.min(1, dt * 4);
  kameraAyarla(ilerleme);
  composer.render(dt);
}

kaydirmaOku(); ilerleme = hedefIlerleme;
scadaCiz(0); hmiCiz(0);
/* ekran görüntüsü/video için dışarıdan sürülebilir */
window.__hucre = {
  ilerle(sn, adim = 1 / 30) { for (let t = 0; t < sn; t += adim) { koliAdim(adim); robotAdim(adim); saat += adim; } },
  kare(il, dt = 1 / 30) { hedefIlerleme = ilerleme = il; kare(dt); },
  dur: false,
};
let onceki = performance.now(), gorunur = true;
document.addEventListener('visibilitychange', () => { gorunur = !document.hidden; onceki = performance.now(); });
document.documentElement.classList.add('hucre-hazir');
if (azHareket) { window.__hucre.ilerle(3); kare(0); addEventListener('scroll', () => { kaydirmaOku(); ilerleme = hedefIlerleme; kare(0); }, { passive: true }); }
else renderer.setAnimationLoop((t) => {
  if (window.__hucre.dur) return;
  const dt = Math.min(0.05, (t - onceki) / 1000); onceki = t;
  if (gorunur) kare(dt);
});
