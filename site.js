/* sersoz.com — kurumsal sayfaların ortak başlığı ve alt bilgisi.
 * Sayfa yalnız <header id="ust"></header> ve <footer id="alt"></footer> koyar.
 * İletişim adresi tek yerde: SITE.eposta. */
(function () {
  'use strict';
  var SITE = window.SITE = {
    eposta: 'sercansozer20@gmail.com',
    ad: 'Sercan Sözer'
  };
  var sayfa = location.pathname.split('/').pop() || 'index.html';
  var WM = '<span class="wm" aria-hidden="true">SERS<span class="mercek"></span>Z</span>';
  function l(href, ad) {
    var aktif = href === sayfa || (href === 'bilgi.html' && sayfa === 'yazi.html');
    return '<a href="' + href + '"' + (aktif ? ' aria-current="page"' : '') + '>' + ad + '</a>';
  }

  var COZUM = [
    ['plc', 'PLC ve makine otomasyonu', 'Yeni makine yazılımı, hat revizyonu'],
    ['scada', 'SCADA ve HMI', 'Tesis izleme, operatör ekranları'],
    ['robot', 'Robotlu hücreler', 'Paletleme, ayıklama, test hücreleri'],
    ['gorus', 'Makine görüşü ve 3D ölçüm', 'Lazer profil, kalite kontrol'],
    ['ot', 'OT ağı ve siber güvenlik', 'Segmentasyon, endüstriyel haberleşme'],
    ['veri', 'Üretim verisi ve izleme', 'OEE, Grafana panoları'],
    ['gomulu', 'Elektronik kart ve gömülü yazılım', 'Kart tasarımı, C/C++'],
  ];

  var ust = document.getElementById('ust');
  if (ust) {
    var bilgi = document.createElement('div');
    bilgi.className = 'ust-bilgi';
    bilgi.innerHTML = '<div class="kap"><div class="sol"><a href="mailto:' + SITE.eposta + '">' + SITE.eposta + '</a><span>İzmir, Türkiye</span></div>' +
      '<div class="sag"><a href="bilgi.html">Bilgi Bankası</a><a href="magaza.html">Mağaza</a><a href="iletisim.html">Teklif isteyin</a></div></div>';
    ust.parentNode.insertBefore(bilgi, ust);
    ust.className = 'ust';
    ust.innerHTML = '<div class="kap ana">' +
      '<a class="logo" href="index.html" aria-label="SERSOZ ana sayfa">' + WM + '<small>Otomasyon<br>Mühendislik</small></a>' +
      '<button type="button" class="menu-ac" aria-expanded="false" aria-controls="anaMenu">Menü</button>' +
      '<nav class="menu" id="anaMenu" aria-label="Ana menü">' +
        '<div class="acilir"><button type="button" aria-expanded="false">Çözümler</button><div class="mega">' +
          COZUM.map(function (c) { return '<a href="hizmetler.html#' + c[0] + '"><b>' + c[1] + '</b><span>' + c[2] + '</span></a>'; }).join('') +
        '</div></div>' +
        l('index.html#sektorler', 'Sektörler') + l('index.html#projeler', 'Projeler') + l('hakkimda.html', 'Kurumsal') + l('bilgi.html', 'Bilgi Bankası') +
        '<a class="dug dug-kucuk" href="iletisim.html">İletişim</a>' +
      '</nav></div>';
    var dug = ust.querySelector('.menu-ac'), menu = ust.querySelector('.menu');
    dug.addEventListener('click', function () {
      var acik = menu.classList.toggle('acik');
      dug.setAttribute('aria-expanded', String(acik));
    });
    ust.querySelectorAll('.acilir > button').forEach(function (b) {
      b.addEventListener('click', function () {
        var acik = b.parentNode.classList.toggle('acik');
        b.setAttribute('aria-expanded', String(acik));
      });
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.classList.remove('acik'); });
  }

  var alt = document.getElementById('alt');
  if (alt) {
    alt.className = 'alt';
    alt.innerHTML = '<div class="kap"><div class="alt-izgara">' +
      '<div><a class="logo" href="index.html" aria-label="SERSOZ ana sayfa">' + WM + '</a>' +
        '<p>Endüstriyel otomasyon, robotik ve makine görüşü mühendisliği. Projelendirme, yazılım, devreye alma ve servis.</p></div>' +
      '<div><h3>Çözümler</h3><ul>' + COZUM.slice(0, 5).map(function (c) { return '<li><a href="hizmetler.html#' + c[0] + '">' + c[1] + '</a></li>'; }).join('') + '</ul></div>' +
      '<div><h3>Kurumsal</h3><ul>' +
        '<li><a href="hakkimda.html">Hakkımızda</a></li><li><a href="index.html#projeler">Projeler</a></li>' +
        '<li><a href="bilgi.html">Bilgi Bankası</a></li><li><a href="magaza.html">Mağaza</a></li></ul></div>' +
      '<div><h3>Uygulamalar</h3><ul>' +
        '<li><a href="visioncap.html">VisionCap</a></li><li><a href="electrolib/">ElectroLib</a></li>' +
        '<li><a href="mecalib/">MecaLib</a></li><li><a href="elif.html">Elif\'in Dolabı</a></li>' +
        '<li><a href="toefl/">TOEFL Kart</a></li><li><a href="trifed/">TriFed</a></li></ul></div>' +
      '<div><h3>İletişim</h3><ul>' +
        '<li><a href="mailto:' + SITE.eposta + '">' + SITE.eposta + '</a></li>' +
        '<li>İzmir, Türkiye</li><li><a href="iletisim.html">Teklif formu</a></li></ul></div>' +
      '</div><div class="alt-alt"><span>© ' + new Date().getFullYear() + ' SERSOZ. Tüm hakları saklıdır.</span><span>İzmir, Türkiye</span></div></div>';
  }

  /* iletişim formu: sunucu yok; e-posta programında hazır bir ileti açar */
  var form = document.getElementById('teklifForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (ad) { return (form.elements[ad].value || '').trim(); };
      var govde = 'Ad Soyad: ' + v('ad') + '\nFirma: ' + v('firma') + '\nTelefon: ' + v('tel') + '\n\n' + v('mesaj');
      location.href = 'mailto:' + SITE.eposta + '?subject=' + encodeURIComponent(v('konu') + (v('firma') ? ' · ' + v('firma') : '')) + '&body=' + encodeURIComponent(govde);
    });
  }

  document.querySelectorAll('[data-eposta]').forEach(function (a) {
    a.href = 'mailto:' + SITE.eposta + (a.dataset.eposta ? '?subject=' + encodeURIComponent(a.dataset.eposta) : '');
  });
})();
