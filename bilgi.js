/* sersoz.com — Bilgi Bankası (yazılar)
 *
 * Firestore koleksiyonu `yazilar/{id}`:
 *   baslik (≤150) · ozet (≤300) · etiket (≤40) · icerik (Markdown, ≤100000)
 *   yayinda (bool) · olusturma (zaman) · guncel (sunucu zamanı)
 * Herkes yalnız yayinda == true olanları okur; yazma yalnız yönetici (firestore.rules → yonetici()).
 * Yazılar bilgi-yonet.html'den yazılır, kaydedilir ve yayınlanır.
 *
 * Bu dosya üç sayfada çalışır (script etiketine göre):
 *   data-son="3"  → #sonYazilar içine son N yazı (ana sayfa)
 *   bilgi.html    → #yaziListe, arama ve etiket süzgeci
 *   yazi.html?id= → #makale içine tek yazı
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const FIREBASE = {
  apiKey: "AIzaSyBKmrw-nVmuFM7V4HGG0wosdxsVWV1dJ48",
  authDomain: "sersoz-f93c3.firebaseapp.com",
  projectId: "sersoz-f93c3",
  storageBucket: "sersoz-f93c3.firebasestorage.app",
  messagingSenderId: "173131115543",
  appId: "1:173131115543:web:f0313dd00ac0f2d3f80052",
};

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function tarih(t) {
  const d = t?.toDate ? t.toDate() : (t instanceof Date ? t : null);
  return d ? d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "";
}

/* Güvenli, küçük Markdown: önce her şey kaçışlanır, sonra yalnız bilinen biçimler eklenir.
   Desteklenen: # başlık, **kalın**, *eğik*, `kod`, ``` kod bloğu, > alıntı, - / 1. liste,
   [metin](https://…), ![açıklama](https://…). Bağlantılar yalnız http(s). */
export function markdown(md) {
  const satir = String(md ?? "").replace(/\r\n?/g, "\n").split("\n");
  const url = (u) => /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : null;
  const ici = (s) => {
    s = esc(s);
    const kodlar = [];
    s = s.replace(/`([^`]+)`/g, (_, k) => { kodlar.push(k); return "\u0000" + (kodlar.length - 1) + "\u0000"; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => { const g = url(u.replace(/&amp;/g, "&")); return g ? `<img src="${esc(g)}" alt="${a}" loading="lazy">` : m; });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => { const g = url(u.replace(/&amp;/g, "&")); return g ? `<a href="${esc(g)}" rel="noopener" target="_blank">${t}</a>` : m; });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kodlar[i]}</code>`);
  };
  const out = [];
  let i = 0;
  while (i < satir.length) {
    const l = satir[i];
    if (/^```/.test(l)) {
      const b = []; i++;
      while (i < satir.length && !/^```/.test(satir[i])) b.push(satir[i++]);
      i++; out.push(`<pre><code>${esc(b.join("\n"))}</code></pre>`); continue;
    }
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { const n = Math.min(m[1].length + 1, 3); out.push(`<h${n}>${ici(m[2])}</h${n}>`); i++; continue; }
    if (/^>\s?/.test(l)) { const b = []; while (i < satir.length && /^>\s?/.test(satir[i])) b.push(satir[i++].replace(/^>\s?/, "")); out.push(`<blockquote>${ici(b.join(" "))}</blockquote>`); continue; }
    if (/^\s*[-*]\s+/.test(l)) { const b = []; while (i < satir.length && /^\s*[-*]\s+/.test(satir[i])) b.push(`<li>${ici(satir[i++].replace(/^\s*[-*]\s+/, ""))}</li>`); out.push(`<ul>${b.join("")}</ul>`); continue; }
    if (/^\s*\d+[.)]\s+/.test(l)) { const b = []; while (i < satir.length && /^\s*\d+[.)]\s+/.test(satir[i])) b.push(`<li>${ici(satir[i++].replace(/^\s*\d+[.)]\s+/, ""))}</li>`); out.push(`<ol>${b.join("")}</ol>`); continue; }
    if (!l.trim()) { i++; continue; }
    const b = [];
    while (i < satir.length && satir[i].trim() && !/^(#{1,3}\s|```|>|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(satir[i])) b.push(satir[i++]);
    out.push(`<p>${b.map(ici).join("<br>")}</p>`);
  }
  return out.join("\n");
}

export function kart(y, h = "h3") {
  return `<a class="yazi-kart" href="yazi.html?id=${encodeURIComponent(y.id)}">
    <div class="yazi-meta">${y.etiket ? `<span class="tag">${esc(y.etiket)}</span>` : ""}<span>${tarih(y.olusturma)}</span></div>
    <${h}>${esc(y.baslik)}</${h}>${y.ozet ? `<p>${esc(y.ozet)}</p>` : ""}</a>`;
}

const sirala = (a, b) => (b.olusturma?.toMillis?.() || 0) - (a.olusturma?.toMillis?.() || 0);

/* ------------------------------------------------------------ sayfalar */
const BEN = document.currentScript || document.querySelector('script[src*="bilgi.js"]');
const sonEl = document.getElementById("sonYazilar");
const listeEl = document.getElementById("yaziListe");
const makaleEl = document.getElementById("makale");

if (sonEl || listeEl || makaleEl) {
  const db = getFirestore(initializeApp(FIREBASE));

  async function yayindakiler() {
    const s = await getDocs(query(collection(db, "yazilar"), where("yayinda", "==", true)));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sirala);
  }
  const bos = (m) => `<div class="bos">${m}</div>`;

  if (sonEl) {
    const n = +(BEN?.dataset.son || 3);
    yayindakiler().then((l) => {
      sonEl.innerHTML = l.length ? l.slice(0, n).map((y) => kart(y)).join("") : bos("İlk yazılar yakında burada.");
    }).catch(() => { sonEl.innerHTML = bos("İlk yazılar yakında burada."); });
  }

  if (listeEl) {
    const ara = document.getElementById("ara"), etiketEl = document.getElementById("etiketler");
    let hepsi = [], secili = "";
    const ciz = () => {
      const q = (ara.value || "").toLocaleLowerCase("tr");
      const l = hepsi.filter((y) => (!secili || y.etiket === secili) &&
        (!q || (y.baslik + " " + (y.ozet || "") + " " + (y.icerik || "")).toLocaleLowerCase("tr").includes(q)));
      listeEl.innerHTML = l.length ? l.map((y) => kart(y, "h2")).join("") : bos(hepsi.length ? "Aramanıza uyan yazı yok." : "İlk yazılar yakında burada.");
    };
    yayindakiler().then((l) => {
      hepsi = l;
      const et = [...new Set(l.map((y) => y.etiket).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));
      etiketEl.innerHTML = et.length ? ['<button type="button" data-e="" aria-pressed="true">Tümü</button>']
        .concat(et.map((e) => `<button type="button" data-e="${esc(e)}" aria-pressed="false">${esc(e)}</button>`)).join("") : "";
      ciz();
    }).catch(() => { listeEl.innerHTML = bos("İlk yazılar yakında burada."); });
    ara.addEventListener("input", ciz);
    etiketEl.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-e]"); if (!b) return;
      secili = b.dataset.e;
      etiketEl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      ciz();
    });
  }

  if (makaleEl) {
    const id = new URLSearchParams(location.search).get("id");
    const yok = () => { makaleEl.innerHTML = '<h1>Yazı bulunamadı</h1><p class="ikinci" style="margin-top:12px">Yazı kaldırılmış ya da henüz yayınlanmamış olabilir. <a href="bilgi.html">Bilgi Bankası\'na dön</a></p>'; };
    if (!id) yok();
    else getDoc(doc(db, "yazilar", id)).then((d) => {
      if (!d.exists()) return yok();
      const y = d.data();
      document.title = y.baslik + " | SERSOZ Bilgi Bankası";
      const md = document.querySelector('meta[name="description"]'); if (md && y.ozet) md.content = y.ozet;
      makaleEl.innerHTML = `<a href="bilgi.html" class="ikinci" style="text-decoration:none">← Bilgi Bankası</a>
        <h1>${esc(y.baslik)}</h1>
        <div class="yazi-meta">${y.etiket ? `<span class="tag">${esc(y.etiket)}</span>` : ""}<span>${tarih(y.olusturma)}</span>${y.yayinda ? "" : '<span class="rozet taslak">Taslak (yalnız sen görüyorsun)</span>'}</div>
        <div class="icerik">${markdown(y.icerik)}</div>`;
    }).catch(yok);
  }
}
