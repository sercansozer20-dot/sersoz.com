/* sersoz.com — ana sayfadaki canlı 3D tarama.
 * Bir kaynak gövdesi parçası lazer profil sensörüyle taranıyormuş gibi nokta nokta belirir,
 * yüksekliğe göre renklenir, yavaşça döner. Sürükleyerek çevrilebilir.
 * Kullanım: <canvas data-tarama></canvas>. prefers-reduced-motion'da tek kare çizer. */
(function () {
  'use strict';
  var tuval = document.querySelector('canvas[data-tarama]');
  if (!tuval) return;
  var ctx = tuval.getContext('2d');
  var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* parça yüzeyi: kaynak ağzı kanalı, iki delik, pah kırılmış kenarlar */
  var DELIK = [[-0.52, -0.30], [-0.52, 0.30], [0.66, -0.36], [0.66, 0.36]];
  function yukseklik(u, v) {
    if (Math.abs(u) >= 0.9 || Math.abs(v) >= 0.62) return 0;
    var y = 0.10, kenar = Math.min(0.9 - Math.abs(u), 0.62 - Math.abs(v));
    if (kenar < 0.05) y -= (0.05 - kenar) * 1.2;
    if (u > -0.28 && u < 0.52 && Math.abs(v) < 0.34) {
      y = 0.32 - 0.21 * Math.exp(-Math.pow((u - 0.12) / 0.05, 2));
      if (Math.abs(v) > 0.32) y -= (Math.abs(v) - 0.32) * 6;
    }
    y += 0.006 * Math.sin(u * 9) * Math.cos(v * 8);
    for (var i = 0; i < DELIK.length; i++) {
      var r = Math.hypot(u - DELIK[i][0], v - DELIK[i][1]);
      if (r < 0.07) return -1;
    }
    return y;
  }

  /* noktalar bir kez üretilir */
  var ADIM = innerWidth < 700 ? 0.016 : 0.0105, N = [];
  for (var u = -1.05; u <= 1.05; u += ADIM) {
    for (var v = -0.8; v <= 0.8; v += ADIM) {
      var y = yukseklik(u, v);
      if (y < 0) continue;
      N.push(u, y, v);
    }
  }
  var adet = N.length / 3;

  /* yükseklik → renk (koyu maviden turkuaza, sarıya) */
  function renk(y) {
    var t = Math.max(0, Math.min(1, y / 0.34));
    var duraklar = [[38, 70, 140], [22, 160, 180], [70, 220, 150], [240, 220, 90]];
    var k = t * (duraklar.length - 1), i = Math.min(duraklar.length - 2, Math.floor(k)), f = k - i;
    var a = duraklar[i], b = duraklar[i + 1];
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
  }
  var RENKLER = [], KOVA = 24;
  for (var c = 0; c < KOVA; c++) RENKLER.push(renk(c / (KOVA - 1) * 0.34));
  var kova = new Uint8Array(adet);
  for (var j = 0; j < adet; j++) kova[j] = Math.max(0, Math.min(KOVA - 1, Math.round(N[j * 3 + 1] / 0.34 * (KOVA - 1))));
  /* renge göre sıralı dizin: her renk için fillStyle bir kez ayarlanır */
  var sira = Array.from({ length: adet }, function (_, i) { return i; }).sort(function (a, b) { return kova[a] - kova[b]; });

  var W = 0, H = 0, oran = 1;
  function boyut() {
    oran = Math.min(2, devicePixelRatio || 1);
    W = tuval.clientWidth; H = tuval.clientHeight;
    tuval.width = W * oran; tuval.height = H * oran;
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
  }
  var gozlem = new ResizeObserver(function () { boyut(); if (azHareket) ciz(0.6, 1.2); });
  gozlem.observe(tuval);

  var aci = 0.6, egim = 0.95, surukle = null, tarama = 0.25, bekle = 0;
  function ciz(a, sx) {
    ctx.clearRect(0, 0, W, H);
    var olcek = Math.min(W, H * 1.5) * (W < 700 ? 0.42 : 0.33), cx = W * (W < 700 ? 0.5 : 0.58), cy = H * 0.56;
    var ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(egim), se = Math.sin(egim);
    var boy = Math.max(1.2, olcek / 260);
    var son = -1, i0, n;
    /* henüz taranmamış bölge: soluk gri iz */
    ctx.fillStyle = 'rgba(255,255,255,.09)';
    for (n = 0; n < adet; n += 2) {
      i0 = n * 3;
      if (N[i0] <= sx) continue;
      var U = N[i0], Yh = N[i0 + 1] * 1.6, V = N[i0 + 2];
      var xa = U * ca - V * sa, za = U * sa + V * ca, yb = Yh * ce - za * se, zb = Yh * se + za * ce, pb = 3 / (3 + zb);
      ctx.fillRect(cx + xa * olcek * pb, cy - yb * olcek * pb, boy, boy);
    }
    for (n = 0; n < adet; n++) {
      var i = sira[n];
      if (kova[i] !== son) { son = kova[i]; ctx.fillStyle = RENKLER[son]; }
      {
        var u = N[i * 3], y = N[i * 3 + 1] * 1.6, v = N[i * 3 + 2];
        if (u > sx) continue;
        var x1 = u * ca - v * sa, z1 = u * sa + v * ca;
        var y2 = y * ce - z1 * se, z2 = y * se + z1 * ce;
        var p = 3 / (3 + z2);
        ctx.fillRect(cx + x1 * olcek * p, cy - y2 * olcek * p, boy, boy);
      }
    }
    /* lazer çizgisi */
    if (sx < 1.05) {
      ctx.strokeStyle = 'rgba(255,80,60,.95)'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(255,60,40,.9)'; ctx.shadowBlur = 12;
      ctx.beginPath();
      for (var vv = -0.8; vv <= 0.8; vv += 0.02) {
        var yy = Math.max(0, yukseklik(sx, vv)) * 1.6;
        var X1 = sx * ca - vv * sa, Z1 = sx * sa + vv * ca, Y2 = yy * ce - Z1 * se, Z2 = yy * se + Z1 * ce, P = 3 / (3 + Z2);
        var X = cx + X1 * olcek * P, Y = cy - Y2 * olcek * P;
        if (vv === -0.8) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    }
  }

  tuval.addEventListener('pointerdown', function (e) { surukle = { x: e.clientX, a: aci }; tuval.setPointerCapture(e.pointerId); });
  tuval.addEventListener('pointermove', function (e) { if (surukle) { aci = surukle.a + (e.clientX - surukle.x) * 0.008; if (azHareket) ciz(aci, 1.2); } });
  tuval.addEventListener('pointerup', function () { surukle = null; });

  boyut();
  if (azHareket) { ciz(aci, 1.2); return; }
  var onceki = performance.now(), gorunur = true;
  new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting; }).observe(tuval);
  (function kare(t) {
    var dt = Math.min(0.05, (t - onceki) / 1000); onceki = t;
    if (gorunur && !document.hidden) {
      if (!surukle) aci += dt * 0.12;
      if (tarama < 1.1) tarama += dt * 0.55; else if ((bekle += dt) > 6) { tarama = -1.1; bekle = 0; }
      ciz(aci, tarama);
    }
    requestAnimationFrame(kare);
  })(onceki);
})();
