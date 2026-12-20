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

  var ust = document.getElementById('ust');
  if (ust) {
    ust.className = 'ust';
    ust.innerHTML = '<div class="kap">' +
      '<a class="logo" href="index.html" aria-label="SERSOZ ana sayfa">' + WM + '</a>' +
      '<button type="button" class="menu-ac" aria-expanded="false" aria-controls="anaMenu">Menü</button>' +
      '<nav class="menu" id="anaMenu" aria-label="Ana menü">' +
        l('hizmetler.html', 'Hizmetler') + l('index.html#projeler', 'Projeler') + l('hakkimda.html', 'Hakkımda') + l('bilgi.html', 'Bilgi Bankası') +
        '<a class="dug dug-kucuk" href="index.html#iletisim">İletişim</a>' +
      '</nav></div>';
    var dug = ust.querySelector('.menu-ac'), menu = ust.querySelector('.menu');
    dug.addEventListener('click', function () {
      var acik = menu.classList.toggle('acik');
      dug.setAttribute('aria-expanded', String(acik));
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.classList.remove('acik'); });
  }

  var alt = document.getElementById('alt');
  if (alt) {
    alt.className = 'alt';
    alt.innerHTML = '<div class="kap"><div class="alt-izgara">' +
      '<div><a class="logo" href="index.html" aria-label="SERSOZ ana sayfa">' + WM + '</a>' +
        '<p>Otomasyon, robotik ve makine görüşü mühendisliği. İzmir merkezli, sahada her yerde.</p></div>' +
      '<div><h3>Site</h3><ul>' +
        '<li><a href="hizmetler.html">Hizmetler</a></li><li><a href="bilgi.html">Bilgi Bankası</a></li>' +
        '<li><a href="hakkimda.html">Hakkımda</a></li><li><a href="magaza.html">Mağaza</a></li></ul></div>' +
      '<div><h3>Uygulamalar</h3><ul>' +
        '<li><a href="visioncap.html">VisionCap</a></li><li><a href="electrolib/">ElectroLib</a></li>' +
        '<li><a href="mecalib/">MecaLib</a></li><li><a href="elif.html">Elif\'in Dolabı</a></li>' +
        '<li><a href="toefl/">TOEFL Kart</a></li><li><a href="trifed/">TriFed</a></li></ul></div>' +
      '<div><h3>İletişim</h3><ul>' +
        '<li><a href="mailto:' + SITE.eposta + '">' + SITE.eposta + '</a></li>' +
        '<li>İzmir, Türkiye</li></ul></div>' +
      '</div><div class="alt-alt"><span>© ' + new Date().getFullYear() + ' SERSOZ · ' + SITE.ad + '</span><span>Mekatronik mühendisliği · İzmir</span></div></div>';
  }

  document.querySelectorAll('[data-eposta]').forEach(function (a) {
    a.href = 'mailto:' + SITE.eposta + (a.dataset.eposta ? '?subject=' + encodeURIComponent(a.dataset.eposta) : '');
  });
})();
