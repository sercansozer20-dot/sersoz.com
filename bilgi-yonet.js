/* sersoz.com — Bilgi Bankası yönetimi (bilgi-yonet.html)
 * Yönetici Google ile girer; yazı yazar, taslak kaydeder, yayınlar, yayından kaldırır, siler.
 * Yetki sunucuda: firestore.rules → match /yazilar (yalnız yonetici()). Buradaki e-posta denetimi
 * yalnız ekranı göstermek içindir. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE, esc, tarih, markdown } from "./bilgi.js?v=20261220e";

const YONETICI = "sercansozer20@gmail.com";
const app = initializeApp(FIREBASE);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);

let yazilar = [], secili = null;   // secili: düzenlenen yazının id'si, yeni yazıda null

function durum(m, hata) { const d = $("durum"); d.textContent = m; d.classList.toggle("hata", !!hata); }

function kimlikUret(baslik) {
  const tr = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const k = baslik.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => tr[c])
    .normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "yazi";
  return k + "-" + Math.random().toString(36).slice(2, 6);
}

function listeCiz() {
  $("yonetListe").innerHTML = yazilar.length ? yazilar.map((y) =>
    `<button type="button" data-id="${esc(y.id)}" aria-current="${y.id === secili}">
      <span class="rozet ${y.yayinda ? "yayinda" : "taslak"}">${y.yayinda ? "Yayında" : "Taslak"}</span>
      <b style="display:block;margin-top:4px">${esc(y.baslik)}</b><small>${esc(y.etiket || "")} ${tarih(y.olusturma)}</small></button>`).join("")
    : '<p class="ikinci" style="font-size:14px">Henüz yazı yok.</p>';
  $("etiketOneri").innerHTML = [...new Set(yazilar.map((y) => y.etiket).filter(Boolean))].map((e) => `<option value="${esc(e)}">`).join("");
}

function formDoldur(y) {
  secili = y ? y.id : null;
  $("fBaslik").value = y?.baslik || ""; $("fOzet").value = y?.ozet || "";
  $("fEtiket").value = y?.etiket || ""; $("fIcerik").value = y?.icerik || "";
  $("silDug").hidden = !y;
  $("yayinDug").textContent = y?.yayinda ? "Yayından kaldır" : "Kaydet ve yayınla";
  $("kaydetDug").textContent = y?.yayinda ? "Kaydet (yayında kalır)" : "Kaydet (taslak)";
  $("oniz").hidden = true;
  durum(y ? (y.yayinda ? "Bu yazı yayında: sersoz.com/yazi.html?id=" + y.id : "Taslak: yalnız sen görüyorsun.") : "Yeni yazı.");
  listeCiz();
}

async function yukle() {
  const s = await getDocs(collection(db, "yazilar"));
  yazilar = s.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.olusturma?.toMillis?.() || 0) - (a.olusturma?.toMillis?.() || 0));
  listeCiz();
}

async function kaydet(yayinda) {
  const baslik = $("fBaslik").value.trim();
  if (!baslik) { durum("Başlık gerekli.", true); $("fBaslik").focus(); return; }
  const eski = yazilar.find((y) => y.id === secili);
  const id = secili || kimlikUret(baslik);
  const veri = {
    baslik, ozet: $("fOzet").value.trim(), etiket: $("fEtiket").value.trim(),
    icerik: $("fIcerik").value, yayinda,
    olusturma: eski ? eski.olusturma : serverTimestamp(), guncel: serverTimestamp(),
  };
  durum("Kaydediliyor…");
  document.querySelectorAll("#form button").forEach((b) => (b.disabled = true));
  try {
    await setDoc(doc(db, "yazilar", id), veri);
    secili = id;
    await yukle();
    formDoldur(yazilar.find((y) => y.id === id));
    durum(yayinda ? "Yayınlandı: sersoz.com/yazi.html?id=" + id : "Taslak kaydedildi.");
  } catch (e) {
    durum("Kaydedilemedi: " + (e.code === "permission-denied" ? "yetki yok (veritabanı kuralları yüklenmemiş olabilir)" : e.message), true);
  } finally {
    document.querySelectorAll("#form button").forEach((b) => (b.disabled = false));
  }
}

$("form").addEventListener("submit", (e) => { e.preventDefault(); kaydet(yazilar.find((y) => y.id === secili)?.yayinda || false); });
$("yayinDug").addEventListener("click", () => kaydet(!yazilar.find((y) => y.id === secili)?.yayinda));
$("onizDug").addEventListener("click", () => {
  const o = $("oniz");
  o.innerHTML = `<h1>${esc($("fBaslik").value)}</h1>` + markdown($("fIcerik").value);
  o.hidden = !o.hidden;
});
$("silDug").addEventListener("click", async () => {
  if (!secili) return;
  const b = $("silDug");
  if (b.dataset.onay !== "1") { b.dataset.onay = "1"; b.textContent = "Silmek için tekrar bas"; setTimeout(() => { b.dataset.onay = ""; b.textContent = "Sil"; }, 4000); return; }
  try { await deleteDoc(doc(db, "yazilar", secili)); await yukle(); formDoldur(null); durum("Yazı silindi."); }
  catch (e) { durum("Silinemedi: " + e.message, true); }
});
$("yeniDug").addEventListener("click", () => formDoldur(null));
$("yonetListe").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-id]"); if (!b) return;
  formDoldur(yazilar.find((y) => y.id === b.dataset.id));
});

$("girisDug").addEventListener("click", () => signInWithPopup(auth, new GoogleAuthProvider())
  .catch((e) => { $("girisDurum").textContent = "Giriş yapılamadı: " + e.message; }));
$("cikisDug").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (u) => {
  const yetkili = !!u && u.emailVerified && u.email === YONETICI;
  $("girisDug").hidden = !!u; $("cikisDug").hidden = !u; $("yonet").hidden = !yetkili;
  $("girisDurum").textContent = !u ? "Yazı eklemek için yönetici hesabıyla giriş yap."
    : yetkili ? "Giriş: " + u.email : u.email + " bu sayfa için yetkili değil.";
  if (yetkili) {
    try { await yukle(); formDoldur(null); }
    catch (e) { formDoldur(null); durum("Yazılar okunamadı: " + (e.code === "permission-denied" ? "veritabanı kuralları henüz yüklenmemiş." : e.message), true); }
  }
});
