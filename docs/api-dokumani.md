# API Dokümanı

Backend, ASP.NET Core Web API ile yazıldı. Arayüz (`dosya.html`) veritabanına doğrudan bağlanmaz, bütün işlemleri bu API üzerinden yapar (FR-027).

- Adres (geliştirme ortamı): `https://localhost:7231/api`
- Veri biçimi: JSON
- Swagger: API çalışırken `https://localhost:7231/swagger` adresinden bütün uç noktalar denenebilir.

## Uç noktalar

| Yöntem | Adres | Ne yapar? |
|---|---|---|
| GET | `/api/categories` | Aktif kategorileri listeler |
| GET | `/api/categories/{id}` | Tek bir kategori getirir |
| POST | `/api/categories` | Yeni kategori ekler |
| GET | `/api/products` | Aktif ürünleri listeler (arama ve filtre destekler) |
| GET | `/api/products/{id}` | Tek bir ürün getirir |
| POST | `/api/products` | Yeni ürün ekler |
| PUT | `/api/products/{id}` | Ürünü günceller (stok hariç) |
| DELETE | `/api/products/{id}` | Ürünü pasife alır |
| GET | `/api/products/{productId}/movements` | Ürünün stok hareketlerini listeler |
| POST | `/api/products/{productId}/movements` | Stok girişi veya çıkışı yapar |
| GET | `/api/dashboard/summary` | Özet bilgileri döndürür |

## Yanıt kodları

| Kod | Anlamı |
|---|---|
| 200 OK | Başarılı, yanıtta veri var |
| 201 Created | Yeni kayıt oluşturuldu |
| 204 No Content | Başarılı, yanıt gövdesi boş |
| 400 Bad Request | Gönderilen veri hatalı veya kurala aykırı |
| 404 Not Found | Kayıt bulunamadı ya da pasif |
| 409 Conflict | Benzersiz olması gereken değer zaten var |

Hata mesajları `{ "message": "..." }` biçiminde döner. Arayüz bu mesajı kullanıcıya gösterir.

---

## Kategoriler

### GET /api/categories

```json
[
  { "id": 1, "name": "Genel" },
  { "id": 2, "name": "İçecek" }
]
```

### POST /api/categories

İstek:

```json
{ "name": "Atıştırmalık" }
```

- `name` zorunlu, en fazla 100 karakter.
- Başarılı olursa `201` ve yeni kategori döner.
- Aynı ad varsa `409`: `"Bu kategori zaten kayıtlı."`

---

## Ürünler

### GET /api/products

İsteğe bağlı iki parametre alır:

| Parametre | Açıklama |
|---|---|
| `search` | Ürün adında veya kodunda geçen metin (en fazla 100 karakter, fazlası `400`) |
| `categoryId` | Sadece bu kategorideki ürünler |

Örnek: `GET /api/products?search=kahve&categoryId=1`

```json
[
  {
    "id": 1,
    "productCode": "URN-001",
    "name": "Türk Kahvesi",
    "categoryId": 1,
    "categoryName": "Genel",
    "quantity": 10,
    "unitPrice": 150.00,
    "criticalStockLevel": 3,
    "isActive": true
  }
]
```

### POST /api/products

İstek:

```json
{
  "productCode": "URN-006",
  "name": "Cips",
  "categoryId": 3,
  "quantity": 20,
  "unitPrice": 25.50,
  "criticalStockLevel": 5
}
```

| Alan | Kural |
|---|---|
| productCode | Zorunlu, en fazla 50 karakter, benzersiz |
| name | Zorunlu, en fazla 150 karakter |
| categoryId | Var olan aktif bir kategori olmalı |
| quantity | 0 veya daha büyük (başlangıç stoku) |
| unitPrice | 0 veya daha büyük |
| criticalStockLevel | 0 veya daha büyük |

- Başarılı olursa `201`. Başlangıç stoku 0'dan büyükse "Açılış stoku" notlu bir giriş hareketi de otomatik kaydedilir.
- Aynı kod varsa `409`: `"Bu ürün kodu zaten kayıtlı."`
- Kategori geçersizse `400`: `"Geçerli bir kategori seçmelisin."`

### PUT /api/products/{id}

Gövde `POST` ile aynıdır. Kod, ad, kategori, fiyat ve kritik seviye güncellenir. **`quantity` gönderilir ama dikkate alınmaz.** Stok sadece hareketlerle değişir, böylece her değişiklik kayıt altına alınır.

- Başarılı olursa `204`.
- Kod başka üründe varsa `409`: `"Bu ürün kodu başka bir üründe kullanılıyor."`

### DELETE /api/products/{id}

Ürünü veritabanından silmez, `isActive = false` yapar (FR-029). Başarılı olursa `204`.

---

## Stok hareketleri

### GET /api/products/{productId}/movements

Hareketleri en yeniden en eskiye döndürür. Pasif ürünler için de çalışır, böylece silinen bir ürünün geçmişi kaybolmaz.

```json
[
  {
    "id": 2,
    "productId": 1,
    "type": "Outbound",
    "quantity": 1,
    "movementDateUtc": "2026-12-10T18:15:00",
    "note": null
  }
]
```

`movementDateUtc` UTC saatidir. Sonunda `Z` olmayabilir, istemci bunu UTC olarak yorumlamalıdır.

### POST /api/products/{productId}/movements

İstek:

```json
{ "type": "Inbound", "quantity": 5, "note": "Tedarikçi teslimatı" }
```

| Alan | Kural |
|---|---|
| type | `Inbound` (giriş) veya `Outbound` (çıkış) |
| quantity | 1 veya daha büyük |
| note | İsteğe bağlı, en fazla 500 karakter |

Stok güncellemesi ve hareket kaydı **aynı transaction** içinde yapılır (FR-028). Biri başarısız olursa ikisi de geri alınır.

- Başarılı olursa `201` ve `{ "movement": {...}, "newQuantity": 15 }` döner.
- Stoktan fazla çıkış yapılırsa `400`: `"Yetersiz stok. Mevcut stok: 10."` (FR-023)

---

## Özet

### GET /api/dashboard/summary

Sadece aktif ürünler üzerinden hesaplanır. Arayüzdeki arama ve filtreden etkilenmez.

```json
{
  "productCount": 3,
  "totalQuantity": 90,
  "criticalProductCount": 0,
  "totalStockValue": 6450.00
}
```

| Alan | Açıklama |
|---|---|
| productCount | Aktif ürün çeşidi (FR-024) |
| totalQuantity | Toplam stok adedi (FR-024) |
| criticalProductCount | Stoku kritik seviyeye eşit veya altında olan ürün sayısı (FR-024) |
| totalStockValue | Her ürün için stok × birim fiyat toplamı (FR-025) |

## Güvenlik notları

- API sadece `appsettings.json` içindeki `Cors:AllowedOrigins` listesinde olan adreslerden gelen tarayıcı isteklerini kabul eder.
- Bu sürümde kimlik doğrulama yoktur. API yerel kullanım için tasarlanmıştır.