const API_ADRESI = "https://localhost:7231/api";

const aramaFormu = document.getElementById("arama-formu");
const aramaKutusu = document.getElementById("arama-kutusu");
const kategoriFiltresi = document.getElementById("kategori-filtresi");
const temizleDugmesi = document.getElementById("temizle-dugmesi");
const kategoriFormu = document.getElementById("kategori-formu");
const kategoriAdiKutusu = document.getElementById("kategori-adi");
const form = document.getElementById("urun-formu");
const urunKoduKutusu = document.getElementById("urun-kodu");
const urunAdiKutusu = document.getElementById("urun-adi");
const kategoriKutusu = document.getElementById("kategori");
const stokKutusu = document.getElementById("stok");
const birimFiyatKutusu = document.getElementById("birim-fiyat");
const kritikSeviyeKutusu = document.getElementById("kritik-seviye");
const urunListesi = document.getElementById("urun-listesi");
const bosMesaj = document.getElementById("bos-mesaj");
const ozetUrunSayisi = document.getElementById("ozet-urun-sayisi");
const ozetToplamStok = document.getElementById("ozet-toplam-stok");
const ozetKritikSayisi = document.getElementById("ozet-kritik-sayisi");
const ozetToplamDeger = document.getElementById("ozet-toplam-deger");
const gecmisBolumu = document.getElementById("gecmis-bolumu");
const gecmisBasligi = document.getElementById("gecmis-basligi");
const gecmisListesi = document.getElementById("gecmis-listesi");
const gecmisBosMesaj = document.getElementById("gecmis-bos-mesaj");
const gecmisKapatDugmesi = document.getElementById("gecmis-kapat");

let gecmisUrunu = null;

const paraBicimi = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });

let urunler = [];

const kaydetDugmesi = document.getElementById("kaydet-dugmesi");
const iptalDugmesi = document.getElementById("iptal-dugmesi");
iptalDugmesi.style.display = "none";

let duzenlenenUrun = null;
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


async function kategorileriYukle() {
  const kategoriler = await istekGonder("/categories");
  const seciliKategori = kategoriKutusu.value;
  const seciliFiltre = kategoriFiltresi.value;
  kategoriKutusu.innerHTML = "";
  kategoriFiltresi.innerHTML = '<option value="">Tüm kategoriler</option>';

  kategoriler.forEach(function (kategori) {
    const secenek = document.createElement("option");
    secenek.value = kategori.id;
    secenek.textContent = kategori.name;
    kategoriKutusu.appendChild(secenek);

    const filtreSecenegi = document.createElement("option");
    filtreSecenegi.value = kategori.id;
    filtreSecenegi.textContent = kategori.name;
    kategoriFiltresi.appendChild(filtreSecenegi);
  });

  kategoriFiltresi.value = seciliFiltre;
  if (seciliKategori !== "") {
    kategoriKutusu.value = seciliKategori;
  }
}
function tarihiGoster(tarihMetni) {
  if (!tarihMetni.endsWith("Z")) {
    tarihMetni = tarihMetni + "Z";
  }
  return new Date(tarihMetni).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
}


async function gecmisiGoster(urun) {
  const hareketler = await istekGonder("/products/" + urun.id + "/movements");

  gecmisUrunu = urun;
  gecmisBasligi.textContent = "Stok hareketleri: " + urun.name;
  gecmisListesi.innerHTML = "";
  gecmisBosMesaj.hidden = hareketler.length > 0;

  hareketler.forEach(function (hareket) {
    const satir = document.createElement("tr");
    const tarihHucre = document.createElement("td");
    const turHucre = document.createElement("td");
    const miktarHucre = document.createElement("td");
    const notHucre = document.createElement("td");

    tarihHucre.textContent = tarihiGoster(hareket.movementDateUtc);

    if (hareket.type === "Inbound") {
      turHucre.textContent = "Giriş";
      miktarHucre.textContent = "+" + hareket.quantity;
      miktarHucre.className = "giris";
    } else {
      turHucre.textContent = "Çıkış";
      miktarHucre.textContent = "-" + hareket.quantity;
      miktarHucre.className = "cikis";
    }

    notHucre.textContent = hareket.note || "";

    satir.append(tarihHucre, turHucre, miktarHucre, notHucre);
    gecmisListesi.appendChild(satir);
  });

  gecmisBolumu.hidden = false;
  gecmisBolumu.scrollIntoView({ behavior: "smooth" });
}


function gecmisiKapat() {
  gecmisUrunu = null;
  gecmisBolumu.hidden = true;
}
async function ozetiYukle() {
  const ozet = await istekGonder("/dashboard/summary");

  ozetUrunSayisi.textContent = ozet.productCount;
  ozetToplamStok.textContent = ozet.totalQuantity;
  ozetKritikSayisi.textContent = ozet.criticalProductCount;
  ozetToplamDeger.textContent = paraBicimi.format(ozet.totalStockValue);
}
async function urunleriYukle() {
  const parametreler = new URLSearchParams();
  const aranan = aramaKutusu.value.trim();

  if (aranan !== "") {parametreler.append("search", aranan);}
  if (kategoriFiltresi.value !== "") {parametreler.append("categoryId", kategoriFiltresi.value);}

  let adres = "/products";
  if (parametreler.toString() !== "") {adres = adres + "?" + parametreler.toString();}

  urunler = await istekGonder(adres);
  listeyiGoster();
  await ozetiYukle();
}


function listeyiGoster() {
  urunListesi.innerHTML = "";
  bosMesaj.hidden = urunler.length > 0;
  if (aramaKutusu.value.trim() !== "" || kategoriFiltresi.value !== "") 
    {bosMesaj.textContent = "Aramaya uygun ürün bulunamadı.";} 
  else {bosMesaj.textContent = "Henüz ürün eklenmedi.";}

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
    if (urun.quantity <= urun.criticalStockLevel) {
      satir.classList.add("kritik");

      const kritikEtiketi = document.createElement("span");
      kritikEtiketi.className = "kritik-etiket";
      kritikEtiketi.textContent = "Kritik";
      stokHucre.appendChild(kritikEtiketi);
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
    gecmisDugmesi.onclick = async function () {
      try {
        await gecmisiGoster(urun);
      } catch (hata) {
        alert(hata.message);
      }
    };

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
      if (gecmisUrunu && gecmisUrunu.id === urun.id) {
      await gecmisiGoster(urun);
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
    if (gecmisUrunu && gecmisUrunu.id === urun.id) {
      gecmisiKapat();
    }
    await urunleriYukle();
  } catch (hata) {
    alert(hata.message);
  }
}
gecmisKapatDugmesi.addEventListener("click", gecmisiKapat);
kategoriFormu.addEventListener("submit", async function (olay) {
  olay.preventDefault();

  const kategoriAdi = kategoriAdiKutusu.value.trim();
  if (kategoriAdi === "") {
    alert("Lütfen kategori adı yazın.");
    return;
  }

  try {
    const yeniKategori = await istekGonder("/categories", jsonIstegi("POST", { name: kategoriAdi }));
    kategoriFormu.reset();
    await kategorileriYukle();
    kategoriKutusu.value = yeniKategori.id;
  } catch (hata) {
    alert(hata.message);
  }
});

aramaFormu.addEventListener("submit", async function (olay) {
  olay.preventDefault();
  try {
    await urunleriYukle();
  } catch (hata) {
    alert(hata.message);
  }
});


temizleDugmesi.addEventListener("click", async function () 
{aramaFormu.reset();
  try {await urunleriYukle();} catch (hata) 
  {alert(hata.message);}
});
async function baslat() 
{
  try {await kategorileriYukle();await urunleriYukle();} 
  catch (hata) {alert("API'ye ulaşılamadı. API'nin çalıştığından emin olun.\n" + hata.message);}
}


baslat();