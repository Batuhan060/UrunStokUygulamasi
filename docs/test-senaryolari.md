# Test Senaryoları

Bu doküman, Stok Takip ve Yönetim Sistemi'nin işlevsel gereksinimlerini doğrulayan temel test senaryolarını içerir. Testler elle, uygulama arayüzü (`dosya.html`) ve Swagger (`https://localhost:7231/swagger`) üzerinden yapılır.

## Test ortamı

| Bileşen | Sürüm / Ayar |
|---|---|
| İşletim sistemi | Windows |
| .NET SDK | 10 |
| Veritabanı | MySQL 9.7 LTS |
| API adresi | `https://localhost:7231` |
| Arayüz | VS Code Live Preview (`http://127.0.0.1:3000/dosya.html`) |

## Ön koşullar

1. MySQL çalışıyor ve `dotnet ef database update` ile tablolar oluşturulmuş.
2. API, `StokTakip.Api` klasöründe `dotnet run --launch-profile https` ile başlatılmış.
3. En az bir kategori (örneğin **Genel**) mevcut.

## Sonuç açıklamaları

| Sonuç | Anlamı |
|---|---|
| ✅ Geçti | Elle veya API üzerinden denendi, beklenen sonuç alındı |
| 🔍 Kodla doğrulandı | Kaynak kod incelenerek doğrulandı (arayüz o sırada açık değildi) |

---

## 1. Ürün yönetimi

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-01 | FR-001, FR-015, FR-019 | Geçerli ürün ekleme | Formu doldur (kod `URN-003`, ad `Çay`, kategori `Genel`, stok `20`, fiyat `45.90`, kritik seviye `5`) → **Ürün ekle** | Ürün tabloya eklenir, form temizlenir, fiyat `₺45,90` görünür | ✅ Geçti |
| TS-02 | FR-013 | Aynı kodla ürün ekleme | Var olan bir ürün koduyla yeni ürün ekle | "Bu ürün kodu zaten kayıtlı." uyarısı, ürün eklenmez (API `409`) | ✅ Geçti |
| TS-03 | FR-015 | Negatif fiyat | Birim fiyata `-5` yazıp ekle | Ürün eklenmez, uyarı gösterilir | ✅ Geçti |
| TS-04 | FR-016 | Ürün düzenleme | **Düzenle** → adı ve fiyatı değiştir → **Güncelle** | Tablo yeni bilgilerle yenilenir, form "Ürün ekle" moduna döner | ✅ Geçti |
| TS-05 | FR-016 | Düzenlemeyi iptal | **Düzenle** → **İptal** | Form boşalır, ürün değişmez | ✅ Geçti |
| TS-06 | FR-013, FR-016 | Düzenlemede kod çakışması | Bir ürünün kodunu başka bir ürünün koduyla değiştir | "Bu ürün kodu başka bir üründe kullanılıyor." uyarısı | ✅ Geçti |
| TS-07 | FR-016 | Düzenleme stoku değiştirmez | **Düzenle** → stok kutusunun kilitli olduğunu gör → fiyatı değiştirip kaydet. API ile: `PUT /api/products/{id}` gövdesinde `quantity: 999` gönder | Stok miktarı aynı kalır (API testinde stok 10 olarak kaldı) | ✅ Geçti |
| TS-08 | FR-029 | Ürün silme (pasife alma) | **Sil** | Ürün listeden kalkar; Workbench'te `IsActive = 0` olarak durur | ✅ Geçti |
| TS-09 | FR-026 | Kalıcılık | Bir değişiklik yap → sayfayı `F5` ile yenile | Değişiklik kaybolmaz (veri MySQL'de) | ✅ Geçti |

## 2. Kategoriler, arama ve filtreleme

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-10 | FR-014 | Kategori ekleme | Kategori alanına `İçecek` yaz → **Kategori ekle** | Kategori iki listeye de eklenir, ürün formunda seçili gelir | ✅ Geçti |
| TS-11 | FR-014 | Aynı adla kategori | Aynı kategori adını tekrar ekle | "Bu kategori zaten kayıtlı." uyarısı | ✅ Geçti |
| TS-12 | FR-017 | Ada göre arama | Arama kutusuna `kah` yaz | Yalnızca adında "kah" geçen ürünler listelenir | ✅ Geçti |
| TS-13 | FR-017 | Koda göre arama | Arama kutusuna bir ürün kodu yaz | Yalnızca o ürün listelenir | ✅ Geçti |
| TS-14 | FR-017 | Sonuçsuz arama | Arama kutusuna `xyz` yaz | "Aramaya uygun ürün bulunamadı." mesajı | ✅ Geçti |
| TS-15 | FR-018 | Kategori filtresi | Filtreden bir kategori seç | Yalnızca o kategorinin ürünleri listelenir; **Tüm kategoriler** seçilince hepsi görünür | ✅ Geçti |
| TS-16 | FR-017, FR-018 | Arama ve filtre birlikte | Kategori seçiliyken başka kategoriye ait bir ürün adını ara | Sonuç çıkmaz | ✅ Geçti |

## 3. Stok hareketleri

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-17 | FR-021 | Stok artırma | Bir ürünün **+** düğmesine bas | Stok 1 artar, geçmişe 1 adet **Giriş** eklenir | ✅ Geçti |
| TS-18 | FR-021 | Stok azaltma | **−** düğmesine bas | Stok 1 azalır, geçmişe 1 adet **Çıkış** eklenir | ✅ Geçti |
| TS-19 | FR-023 | Stok 0 iken azaltma | Stoku 0 olan ürüne bak | **−** düğmesi pasiftir | ✅ Geçti |
| TS-20 | FR-021 | Toplu giriş ve not | **Geçmiş** → tür **Giriş**, miktar `10`, not yaz → **Kaydet** | Stok 10 artar, geçmişte yeşil `+10` ve not görünür | ✅ Geçti |
| TS-21 | FR-023 | Stoktan fazla çıkış | **Geçmiş** → tür **Çıkış**, miktar stoktan büyük → **Kaydet** | "Yetersiz stok. Mevcut stok: N." uyarısı; stok ve geçmiş değişmez | ✅ Geçti |
| TS-22 | FR-021, FR-023 | Geçerli çıkış | **Geçmiş** → **Çıkış**, miktar stoktan küçük → **Kaydet** | Stok azalır, geçmişte kırmızı `−N` görünür | ✅ Geçti |
| TS-23 | FR-021 | Açılış stoku kaydı | Stoku 10 olan yeni ürün ekle → **Geçmiş** | "Açılış stoku" notlu `+10` giriş görünür | ✅ Geçti |
| TS-24 | FR-021 | Geçersiz hareket türü (API) | Swagger: `POST /api/products/1/movements` gövde `{ "type": "Abc", "quantity": 1 }` | `400` doğrulama hatası | ✅ Geçti |
| TS-25 | FR-021 | Sıfır miktar (API) | Swagger: `{ "type": "Inbound", "quantity": 0 }` | `400` doğrulama hatası | ✅ Geçti |
| TS-26 | FR-028 | Transaction tutarlılığı | Stoku 10 olan üründen 1000 adet çıkış dene, ardından hareket listesine ve ürün stokuna bak | Çıkış `400` ile reddedilir; reddedilen çıkış için hareket kaydı yoktur, stok 10 olarak kalır | ✅ Geçti |

## 4. Hareket geçmişi

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-27 | FR-022 | Geçmişi görüntüleme | Bir ürünün **Geçmiş** düğmesine bas | Hareketler en yeni üstte, Türkiye saatiyle listelenir | ✅ Geçti |
| TS-28 | FR-022 | Canlı güncelleme | Geçmiş açıkken aynı ürüne **+** bas | Yeni hareket tabloda hemen görünür | ✅ Geçti |
| TS-29 | FR-029 | Pasif ürünün geçmişi | Hareketi olan bir ürünü sil → Swagger'da `GET /api/products/{id}/movements` | Ürün `GET /api/products/{id}` ile `404` döner (pasif), hareketleri hâlâ `200` ile döner | ✅ Geçti |

## 5. Kritik stok ve özet

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-30 | FR-020 | Kritik stok uyarısı | Bir ürünün kritik seviyesini stokuna eşit veya büyük yap | Satır kırmızılaşır, **Kritik** etiketi çıkar | ✅ Geçti |
| TS-31 | FR-020 | Uyarının kalkması | **+** ile stoku kritik seviyenin üstüne çıkar | Kırmızı vurgu ve etiket kalkar | ✅ Geçti |
| TS-32 | FR-024 | Özet kartları | Sayfayı aç | Ürün çeşidi, toplam adet, kritik ürün sayısı kartları dolu; kritik ürün varsa kart kırmızı çerçeveli | ✅ Geçti |
| TS-33 | FR-025 | Toplam stok değeri | Her ürün için stok × fiyatı topla, kartla karşılaştır | Değerler eşit | ✅ Geçti |
| TS-34 | FR-024 | Özetin güncellenmesi | Ürün ekle, stok değiştir veya ürün sil | Kartlar otomatik güncellenir | ✅ Geçti |

## 6. Mimari

| No | Gereksinim | Senaryo | Adımlar | Beklenen sonuç | Sonuç |
|---|---|---|---|---|---|
| TS-35 | FR-027 | Arayüz yalnızca API'yi kullanır | `uygulama.js` içindeki tüm ağ isteklerini incele; API kapalıyken sayfayı aç | Tek ağ çağrısı `fetch(API_ADRESI + ...)`; veritabanı bağlantısı yok. API kapalıyken "API'ye ulaşılamadı" uyarısı çıkar | 🔍 Kodla doğrulandı |
| TS-36 | FR-011 (kaldırıldı) | LocalStorage kullanılmıyor | Tarayıcıda `F12` → Application → Local Storage | `uygulama.js` içinde `localStorage` / `sessionStorage` kullanımı yoktur; uygulama tarayıcıya veri yazmaz | 🔍 Kodla doğrulandı |

---

## Özet

| Toplam | ✅ Geçti | 🔍 Kodla doğrulandı |
|---|---|---|
| 36 | 34 | 2 |

API testleri 7 Aralık 2026'da `TEST-` kodlu ayrı bir deneme ürünüyle yapıldı; ürün test sonunda pasife alındı. TS-35 ve TS-36 istenirse arayüz açıkken elle de denenebilir.
