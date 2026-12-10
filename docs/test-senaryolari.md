# Test Senaryoları

Uygulamanın gereksinimleri karşılayıp karşılamadığını kontrol etmek için yaptığım testler aşağıda.

Testler 11 Aralık 2026'da yapıldı.

## Test ortamı

- Windows, .NET 10, MySQL 9.7
- API: `https://localhost:7231` (`dotnet run --launch-profile https`)
- Arayüz: VS Code Live Preview, `http://127.0.0.1:3000/dosya.html`

Veri ekleyen ya da silen testlerde gerçek ürünleri bozmamak için `TEST-` kodlu deneme ürünleri kullandım ve test bitince sildim.

## Ürün işlemleri

| No | Gereksinim | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-01 | FR-001, FR-015, FR-019 | Kod, ad, kategori, stok, fiyat ve kritik seviye girip ürün ekledim | Ürün eklenir (`201`) | ✅ |
| T-02 | FR-013 | Aynı kodla ikinci bir ürün ekledim | "Bu ürün kodu zaten kayıtlı." (`409`) | ✅ |
| T-03 | FR-016 | Ürünün adını ve fiyatını değiştirdim | Yeni bilgiler kaydedilir | ✅ |
| T-04 | FR-016 | Güncellemede stok olarak 999 gönderdim | Stok değişmez, 10 kalır | ✅ |
| T-05 | FR-029 | Ürünü sildim | Ürün listeden kalkar, `GET /api/products/{id}` → `404` | ✅ |
| T-06 | FR-026 | Değişikliklerden sonra listeyi yeniden istedim | Değişiklikler kaybolmaz | ✅ |

## Kategoriler, arama ve filtre

| No | Gereksinim | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-07 | FR-014 | Formdan yeni kategori ekledim | Kategori listelere eklenir ve ürün formunda seçili gelir | ✅ |
| T-08 | FR-014 | "Genel" kategorisini tekrar eklemeye çalıştım | "Bu kategori zaten kayıtlı." | ✅ |
| T-09 | FR-014 | Kategori adına sadece boşluk yazdım | "Lütfen kategori adı yazın.", API de `400` döner | ✅ |
| T-10 | FR-017 | Ürün adının bir kısmıyla aradım | Sadece eşleşen ürünler gelir | ✅ |
| T-11 | FR-017 | Ürün koduyla aradım | Sadece o ürün gelir | ✅ |
| T-12 | FR-018 | İçecek kategorisini filtreledim | Sadece içecekler gelir | ✅ |
| T-13 | FR-017 | `xyz` aradım | "Aramaya uygun ürün bulunamadı." | ✅ |
| T-14 | FR-017 | Temizle'ye bastım | Form boşalır, tüm ürünler geri gelir | ✅ |
| T-15 | FR-017 | 101 karakterlik bir metinle aradım | "Arama metni en fazla 100 karakter olabilir." (`400`) | ✅ |

## Stok hareketleri

| No | Gereksinim | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-16 | FR-021 | 1 adet giriş yaptım | Stok 10'dan 11'e çıkar | ✅ |
| T-17 | FR-021 | 1 adet çıkış yaptım | Stok 11'den 10'a iner | ✅ |
| T-18 | FR-023 | Stoku 0 olan ürüne baktım | − düğmesine basılamaz | ✅ |
| T-19 | FR-023 | Stok 10 iken 1000 adet çıkış istedim | "Yetersiz stok. Mevcut stok: 10.", stok değişmez | ✅ |
| T-20 | FR-021 | Hareket türü olarak "Abc" gönderdim | `400` | ✅ |
| T-21 | FR-021 | Stoku 10 olan yeni ürünün geçmişine baktım | "Açılış stoku" notlu +10 giriş var | ✅ |
| T-22 | FR-028 | T-19'dan önce ve sonra hareket sayısına baktım | Sayı değişmez (3 → 3), reddedilen işlem kaydedilmez | ✅ |

## Hareket geçmişi

| No | Gereksinim | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-23 | FR-022 | Bir ürünün Geçmiş düğmesine bastım | Hareketler en yeni üstte listelenir | ✅ |
| T-24 | FR-022 | Veritabanında 22:25 (UTC) olan hareketin saatine baktım | Ekranda 01:25 (Türkiye saati) görünür | ✅ |
| T-25 | FR-022 | Geçmiş açıkken aynı ürüne + bastım | Geçmişe yeni +1 satırı eklenir | ✅ |
| T-26 | FR-029 | Silinen ürünün hareketlerini istedim | Hareketler hâlâ gelir (`200`) | ✅ |

## Kritik stok ve özet

| No | Gereksinim | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-27 | FR-020 | Kritik seviyeyi stokla aynı yaptım (10/10) | Satır kırmızı, "Kritik" etiketi var, kritik ürün sayısı 1 | ✅ |
| T-28 | FR-020 | Stoku 11'e çıkardım | Uyarı kalkar, kritik ürün sayısı 0 | ✅ |
| T-29 | FR-024 | Sayfayı açtım | 4 özet kartı dolu | ✅ |
| T-30 | FR-025 | Stok × fiyat toplamını elle hesapladım | Kartla aynı (101 adet, 6780 ₺) | ✅ |
| T-31 | FR-024 | Kategori filtresi uyguladım | Tablo değişir, kartlar değişmez | ✅ |

## Güvenlik

| No | Konu | Ne yaptım | Ne olmalı | Sonuç |
|---|---|---|---|---|
| T-32 | XSS | Adı `<b>Deneme</b>` olan ürün ekledim | Ad kalın görünmez, düz yazı olarak çıkar | ✅ |
| T-33 | Özel karakter | `çay & şeker` diye arama yaptım | Hata olmaz | ✅ |
| T-34 | CORS | `appsettings.json` içinde izinli adresi 9999 portuna değiştirip API'yi yeniden başlattım, sayfayı yeniledim (sonra ayarı geri aldım) | "API'ye ulaşılamadı" uyarısı çıkar | ✅ |

## Özet

34 testin hepsi geçti.