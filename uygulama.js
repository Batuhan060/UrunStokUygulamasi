const API_ADRESI = "https://localhost:7231/api";

const form = document.getElementById("urun-formu");
const urunKoduKutusu = document.getElementById("urun-kodu");
const urunAdiKutusu = document.getElementById("urun-adi");
const kategoriKutusu = document.getElementById("kategori");
const stokKutusu = document.getElementById("stok");
const birimFiyatKutusu = document.getElementById("birim-fiyat");
const kritikSeviyeKutusu = document.getElementById("kritik-seviye");
const urunListesi = document.getElementById("urun-listesi");
const bosMesaj = document.getElementById("bos-mesaj");

const paraBicimi = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });

let urunler = [];

const kaydetDugmesi = document.getElementById("kaydet-dugmesi");
const iptalDugmesi = document.getElementById("iptal-dugmesi");
iptalDugmesi.style.display = "none";

let duzenlenenUrun = null;

// 7-8. gün: kategori ekleme, arama ve filtre alanları
const kategoriFormu = document.getElementById("kategori-formu");
const yeniKategoriKutusu = document.getElementById("yeni-kategori");
const aramaKutusu = document.getElementById("arama");
const kategoriFiltresi = document.getElementById("kategori-filtresi");

let aramaZamanlayicisi = null;

// 9-10. gün: özet kartları
const ozetUrun = document.getElementById("ozet-urun");
const ozetAdet = document.getElementById("ozet-adet");
const ozetKritik = document.getElementById("ozet-kritik");
const ozetKritikKarti = document.getElementById("ozet-kritik-karti");
const ozetDeger = document.getElementById("ozet-deger");

// 9-10. gün: hareket geçmişi bölümü
const gecmisBolumu = document.getElementById("gecmis-bolumu");
const gecmisBasligi = document.getElementById("gecmis-basligi");
const gecmisListesi = document.getElementById("gecmis-listesi");
const gecmisBosMesaj = document.getElementById("gecmis-bos-mesaj");
const gecmisKapatDugmesi = document.getElementById("gecmis-kapat");
const hareketFormu = document.getElementById("hareket-formu");
const hareketTuruKutusu = document.getElementById("hareket-turu");
const hareketMiktariKutusu = document.getElementById("hareket-miktari");
const hareketNotuKutusu = document.getElementById("hareket-notu");

const tarihBicimi = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Istanbul"
});

// Geçmişi açık olan ürün; null ise bölüm kapalıdır
let gecmisUrun = null;

async function istekGonder(yol, ayarlar) {
  const yanit = await fetch(API_ADRESI + yol, ayarlar);

  if (!yanit.ok) {
    let mesaj = "İşlem başarısız oldu (kod " + yanit.status + ").";
    try {
      const hata = await yanit.json();
      if (hata.message) {
        mesaj = hata.message;
      } else if (hata.errors) {
        mesaj = Object.values(hata.errors).flat().join("\n");
      }
    } catch (e) {
    
    }
    throw new Error(mesaj);
  }

  if (yanit.status === 204) {
    return null;
  }
  return yanit.json();
}


function jsonIstegi(yontem, veri) {
  return {
    method: yontem,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(veri)
  };
}


// Kategorileri hem ürün formundaki listeye hem de filtre listesine doldurur.
// Seçili değerler korunur, böylece yeniden yüklemede seçim kaybolmaz.
async function kategorileriYukle() {
  const kategoriler = await istekGonder("/categories");
  const formSecimi = kategoriKutusu.value;
  const filtreSecimi = kategoriFiltresi.value;

  kategoriKutusu.innerHTML = "";
  kategoriFiltresi.innerHTML = "";

  const tumSecenek = document.createElement("option");
  tumSecenek.value = "";
  tumSecenek.textContent = "Tüm kategoriler";
  kategoriFiltresi.appendChild(tumSecenek);

  kategoriler.forEach(function (kategori) {
    const secenek = document.createElement("option");
    secenek.value = kategori.id;
    secenek.textContent = kategori.name;
    kategoriKutusu.appendChild(secenek);
    kategoriFiltresi.appendChild(secenek.cloneNode(true));
  });

  if (formSecimi) kategoriKutusu.value = formSecimi;
  kategoriFiltresi.value = filtreSecimi;
}


// Arama ve filtre değerlerini adrese ekleyerek ürünleri API'den ister.
// Örnek: /products?search=kahve&categoryId=1
async function urunleriYukle() {
  const parametreler = new URLSearchParams();
  const aranan = aramaKutusu.value.trim();

  if (aranan !== "") {
    parametreler.set("search", aranan);
  }
  if (kategoriFiltresi.value !== "") {
    parametreler.set("categoryId", kategoriFiltresi.value);
  }

  const sorgu = parametreler.toString();
  urunler = await istekGonder("/products" + (sorgu ? "?" + sorgu : ""));
  listeyiGoster();
  // Ürünlerde her değişiklikten sonra özet de güncellenir
  await ozetiYukle();
}


// FR-024 ve FR-025: Özet kartlarını API'den doldurur
async function ozetiYukle() {
  const ozet = await istekGonder("/dashboard/summary");

  ozetUrun.textContent = ozet.productCount;
  ozetAdet.textContent = ozet.totalQuantity;
  ozetKritik.textContent = ozet.criticalProductCount;
  ozetDeger.textContent = paraBicimi.format(ozet.totalStockValue);

  // Kritik ürün varsa kart kırmızı çerçeveyle vurgulanır
  ozetKritikKarti.classList.toggle("uyari", ozet.criticalProductCount > 0);
}


// FR-020: Stok, kritik seviyeye eşit veya altındaysa ürün kritiktir
function kritikMi(urun) {
  return urun.quantity <= urun.criticalStockLevel;
}


function filtreVarMi() {
  return aramaKutusu.value.trim() !== "" || kategoriFiltresi.value !== "";
}


function listeyiGoster() {
  urunListesi.innerHTML = "";
  bosMesaj.hidden = urunler.length > 0;
  bosMesaj.textContent = filtreVarMi()
    ? "Aramaya uygun ürün bulunamadı."
    : "Henüz ürün eklenmedi.";

  urunler.forEach(function (urun) {
    const satir = document.createElement("tr");
    const kodHucre = document.createElement("td");
    const adHucre = document.createElement("td");
    const kategoriHucre = document.createElement("td");
    const stokHucre = document.createElement("td");
    const fiyatHucre = document.createElement("td");
    const islemHucre = document.createElement("td");

    kodHucre.textContent = urun.productCode;
    adHucre.textContent = urun.name;
    kategoriHucre.textContent = urun.categoryName;
    stokHucre.textContent = urun.quantity;

    // FR-020: Kritik stok uyarısı (satır vurgusu ve "Kritik" etiketi)
    if (kritikMi(urun)) {
      satir.classList.add("kritik");
      const rozet = document.createElement("span");
      rozet.className = "kritik-rozet";
      rozet.textContent = "Kritik";
      rozet.title = "Kritik seviye: " + urun.criticalStockLevel;
      stokHucre.appendChild(rozet);
    }
    fiyatHucre.textContent = paraBicimi.format(urun.unitPrice);

    const artirDugmesi = document.createElement("button");
    artirDugmesi.textContent = "+";
    artirDugmesi.className = "islem-dugmesi";
    artirDugmesi.onclick = function () { stokDegistir(urun, 1); };

    const azaltDugmesi = document.createElement("button");
    azaltDugmesi.textContent = "−";
    azaltDugmesi.className = "islem-dugmesi";
    azaltDugmesi.disabled = urun.quantity === 0;
    azaltDugmesi.onclick = function () { stokDegistir(urun, -1); };

    const duzenleDugmesi = document.createElement("button");
    duzenleDugmesi.textContent = "Düzenle";
    duzenleDugmesi.className = "islem-dugmesi";
    duzenleDugmesi.onclick = function () { duzenlemeyiBaslat(urun); };

    const gecmisDugmesi = document.createElement("button");
    gecmisDugmesi.textContent = "Geçmiş";
    gecmisDugmesi.className = "islem-dugmesi";
    gecmisDugmesi.onclick = function () { gecmisiAc(urun); };

    const silDugmesi = document.createElement("button");
    silDugmesi.textContent = "Sil";
    silDugmesi.className = "islem-dugmesi sil-dugmesi";
    silDugmesi.onclick = function () { urunSil(urun); };

    islemHucre.append(artirDugmesi, azaltDugmesi, duzenleDugmesi, gecmisDugmesi, silDugmesi);
    satir.append(kodHucre, adHucre, kategoriHucre, stokHucre, fiyatHucre, islemHucre);
    urunListesi.appendChild(satir);
  });
}

function duzenlemeyiBaslat(urun) {
  duzenlenenUrun = urun;

  urunKoduKutusu.value = urun.productCode;
  urunAdiKutusu.value = urun.name;
  kategoriKutusu.value = urun.categoryId;
  stokKutusu.value = urun.quantity;
  stokKutusu.disabled = true;
  birimFiyatKutusu.value = urun.unitPrice;
  kritikSeviyeKutusu.value = urun.criticalStockLevel;

  kaydetDugmesi.textContent = "Güncelle";
  iptalDugmesi.style.display = "";
  form.scrollIntoView({ behavior: "smooth" });
  urunAdiKutusu.focus();
}


function duzenlemeyiBitir() {
  duzenlenenUrun = null;
  form.reset();
  stokKutusu.disabled = false;
  kaydetDugmesi.textContent = "Ürün ekle";
  iptalDugmesi.style.display = "none";
}


iptalDugmesi.addEventListener("click", duzenlemeyiBitir);

form.addEventListener("submit", async function (olay) {
  olay.preventDefault();

  const kod = urunKoduKutusu.value.trim();
  const adi = urunAdiKutusu.value.trim();
  const kategoriId = Number(kategoriKutusu.value);
  const stok = Number(stokKutusu.value);
  const birimFiyat = Number(birimFiyatKutusu.value);
  const kritikSeviye = Number(kritikSeviyeKutusu.value);

  if (kod === "") {
    alert("Lütfen ürün kodu yazın.");
    return;
  }
  if (adi === "") {
    alert("Lütfen ürün adı yazın.");
    return;
  }
  if (!kategoriId) {
    alert("Lütfen bir kategori seçin.");
    return;
  }
  if (!Number.isSafeInteger(stok) || stok < 0) {
    alert("Stok sıfır veya daha büyük bir tam sayı olmalı.");
    return;
  }
  if (!Number.isFinite(birimFiyat) || birimFiyat < 0) {
    alert("Birim fiyat sıfır veya daha büyük olmalı.");
    return;
  }
  if (!Number.isSafeInteger(kritikSeviye) || kritikSeviye < 0) {
    alert("Kritik stok seviyesi sıfır veya daha büyük bir tam sayı olmalı.");
    return;
  }

   const veri = {
    productCode: kod,
    name: adi,
    categoryId: kategoriId,
    quantity: stok,
    unitPrice: birimFiyat,
    criticalStockLevel: kritikSeviye
  };

  try {
    if (duzenlenenUrun) {
      // Stok formdan değişmez; listedeki güncel miktar gönderilir
      const guncelUrun = urunler.find(function (u) { return u.id === duzenlenenUrun.id; });
      veri.quantity = guncelUrun ? guncelUrun.quantity : duzenlenenUrun.quantity;

      await istekGonder("/products/" + duzenlenenUrun.id, jsonIstegi("PUT", veri));
      duzenlemeyiBitir();
    } else {
      await istekGonder("/products", jsonIstegi("POST", veri));
      form.reset();
    }
    await urunleriYukle();
  } catch (hata) {
    alert(hata.message);
  }
});



async function stokDegistir(urun, miktar) {
  try {
    await istekGonder("/products/" + urun.id + "/movements", jsonIstegi("POST", {
      type: miktar > 0 ? "Inbound" : "Outbound",
      quantity: Math.abs(miktar)
    }));
    await urunleriYukle();
    // Bu ürünün geçmişi açıksa yeni hareket hemen görünsün
    if (gecmisUrun && gecmisUrun.id === urun.id) {
      await gecmisiYukle();
    }
  } catch (hata) {
    alert(hata.message);
  }
}
  




async function urunSil(urun) {
  try {
    await istekGonder("/products/" + urun.id, { method: "DELETE" });
    if (duzenlenenUrun && duzenlenenUrun.id === urun.id) {
      duzenlemeyiBitir();
    }
    if (gecmisUrun && gecmisUrun.id === urun.id) {
      gecmisiKapat();
    }
    await urunleriYukle();
  } catch (hata) {
    alert(hata.message);
  }
}


// FR-014: Yeni kategori ekleme
kategoriFormu.addEventListener("submit", async function (olay) {
  olay.preventDefault();

  const ad = yeniKategoriKutusu.value.trim();
  if (ad === "") {
    alert("Lütfen kategori adı yazın.");
    return;
  }

  try {
    const yeniKategori = await istekGonder("/categories", jsonIstegi("POST", { name: ad }));
    kategoriFormu.reset();
    await kategorileriYukle();
    // Yeni kategori ürün formunda hazır seçili gelir
    kategoriKutusu.value = yeniKategori.id;
  } catch (hata) {
    alert(hata.message);
  }
});


// FR-017: Yazarken arama. Her harfte değil, yazmayı bıraktıktan
// 300 ms sonra tek istek gönderilir.
aramaKutusu.addEventListener("input", function () {
  clearTimeout(aramaZamanlayicisi);
  aramaZamanlayicisi = setTimeout(function () {
    urunleriYukle().catch(function (hata) { alert(hata.message); });
  }, 300);
});


// FR-018: Kategori seçilince liste hemen yenilenir
kategoriFiltresi.addEventListener("change", function () {
  urunleriYukle().catch(function (hata) { alert(hata.message); });
});


// FR-022: Seçilen ürünün hareket geçmişini açar
async function gecmisiAc(urun) {
  gecmisUrun = urun;
  gecmisBasligi.textContent = "Stok hareketleri: " + urun.name + " (" + urun.productCode + ")";
  hareketFormu.reset();
  gecmisBolumu.hidden = false;

  try {
    await gecmisiYukle();
    gecmisBolumu.scrollIntoView({ behavior: "smooth" });
  } catch (hata) {
    alert(hata.message);
  }
}


function gecmisiKapat() {
  gecmisUrun = null;
  gecmisBolumu.hidden = true;
  gecmisListesi.innerHTML = "";
}


// API tarihleri UTC olarak saklıyor ama MySQL'den gelirken saat dilimi
// bilgisi düşüyor ("2026-12-06T07:15:00"). Sonuna "Z" eklenmezse tarayıcı
// bunu yerel saat sanar ve 3 saat yanlış gösterir.
function utcTarihiOku(metin) {
  const saatDilimiVar = /(Z|[+-]\d{2}:\d{2})$/.test(metin);
  return new Date(saatDilimiVar ? metin : metin + "Z");
}


async function gecmisiYukle() {
  const hareketler = await istekGonder("/products/" + gecmisUrun.id + "/movements");

  gecmisListesi.innerHTML = "";
  gecmisBosMesaj.hidden = hareketler.length > 0;

  hareketler.forEach(function (hareket) {
    const satir = document.createElement("tr");
    const tarihHucre = document.createElement("td");
    const turHucre = document.createElement("td");
    const miktarHucre = document.createElement("td");
    const notHucre = document.createElement("td");

    const giris = hareket.type === "Inbound";

    tarihHucre.textContent = tarihBicimi.format(utcTarihiOku(hareket.movementDateUtc));
    turHucre.textContent = giris ? "Giriş" : "Çıkış";
    turHucre.className = giris ? "giris" : "cikis";
    miktarHucre.textContent = (giris ? "+" : "−") + hareket.quantity;
    miktarHucre.className = giris ? "giris" : "cikis";
    notHucre.textContent = hareket.note || "";

    satir.append(tarihHucre, turHucre, miktarHucre, notHucre);
    gecmisListesi.appendChild(satir);
  });
}


gecmisKapatDugmesi.addEventListener("click", gecmisiKapat);


// FR-021: Geçmiş bölümünden istenen miktarda giriş/çıkış ve not
hareketFormu.addEventListener("submit", async function (olay) {
  olay.preventDefault();
  if (!gecmisUrun) return;

  const miktar = Number(hareketMiktariKutusu.value);
  if (!Number.isSafeInteger(miktar) || miktar < 1) {
    alert("Miktar 1 veya daha büyük bir tam sayı olmalı.");
    return;
  }

  try {
    await istekGonder("/products/" + gecmisUrun.id + "/movements", jsonIstegi("POST", {
      type: hareketTuruKutusu.value,
      quantity: miktar,
      note: hareketNotuKutusu.value.trim()
    }));
    hareketFormu.reset();
    await urunleriYukle();
    await gecmisiYukle();
  } catch (hata) {
    alert(hata.message);
  }
});


async function baslat() {
  try {
    await kategorileriYukle();
    await urunleriYukle();
  } catch (hata) {
    alert("API'ye ulaşılamadı. API'nin çalıştığından emin olun.\n" + hata.message);
  }
}


baslat();