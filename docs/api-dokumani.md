# API Dokümanı

Stok Takip ve Yönetim Sistemi'nin backend'i bir **ASP.NET Core Web API**'dir. Arayüz (`dosya.html`) veritabanına doğrudan erişmez; tüm işlemleri bu API üzerinden yapar (FR-027).

- **Temel adres (geliştirme):** `https://localhost:7231/api`
- **Veri biçimi:** JSON (`Content-Type: application/json`)
- **Etkileşimli doküman:** API geliştirme ortamında çalışırken `https://localhost:7231/swagger` adresinden tüm uç noktalar denenebilir.
- **Örnek istekler:** `StokTakip.Api/StokTakip.Api.http` dosyası (VS Code REST Client eklentisiyle çalıştırılabilir).

## Uç noktaların özeti

| Yöntem | Adres | Açıklama | Gereksinim |
|---|---|---|---|
| `GET` | `/api/categories` | Aktif kategorileri listeler | FR-014 |
| `GET` | `/api/categories/{id}` | Tek kategori getirir | FR-014 |
| `POST` | `/api/categories` | Yeni kategori ekler | FR-014 |
| `GET` | `/api/products` | Aktif ürünleri listeler; arama ve kategori filtresi | FR-017, FR-018 |
| `GET` | `/api/products/{id}` | Tek ürün getirir | |
| `POST` | `/api/products` | Yeni ürün ekler | FR-001, FR-013, FR-015, FR-019 |
| `PUT` | `/api/products/{id}` | Ürün bilgilerini günceller (stok hariç) | FR-016 |
| `DELETE` | `/api/products/{id}` | Ürünü pasife alır | FR-029 |
| `GET` | `/api/products/{productId}/movements` | Ürünün stok hareket geçmişi | FR-022 |
| `POST` | `/api/products/{productId}/movements` | Stok girişi veya çıkışı yapar | FR-021, FR-023, FR-028 |
| `GET` | `/api/dashboard/summary` | Özet bilgiler | FR-024, FR-025 |

## Ortak yanıt kodları

| Kod | Anlamı |
|---|---|
| `200 OK` | İstek başarılı, yanıtta veri var |
| `201 Created` | Kayıt oluşturuldu |
| `204 No Content` | İstek başarılı, yanıt gövdesi yok |
| `400 Bad Request` | Gönderilen veri geçersiz veya iş kuralına aykırı |
| `404 Not Found` | Kayıt bulunamadı (veya pasif) |
| `409 Conflict` | Benzersiz olması gereken bir değer zaten kayıtlı |

**İş kuralı hataları** (`400`, `409`) şu biçimdedir:

```json
{ "message": "Bu ürün kodu zaten kayıtlı." }
```

**Doğrulama hataları** (eksik alan, aralık dışı değer vb.) ASP.NET Core'un standart biçimindedir:

```json
{
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "UnitPrice": ["The field UnitPrice must be between 0 and 9999999999999999."]
  }
}
```

---

## Kategoriler

### `GET /api/categories`

Aktif kategorileri ada göre sıralı döndürür.

**Yanıt `200`:**

```json
[
  { "id": 1, "name": "Genel" },
  { "id": 2, "name": "İçecek" }
]
```

### `GET /api/categories/{id}`

**Yanıt `200`:** `{ "id": 1, "name": "Genel" }`
**Yanıt `404`:** Kategori yok veya pasif.

### `POST /api/categories`

**İstek gövdesi:**

| Alan | Tür | Zorunlu | Kural |
|---|---|---|---|
| `name` | string | Evet | En fazla 100 karakter, benzersiz |

```json
{ "name": "İçecek" }
```

**Yanıt `201`:** `{ "id": 2, "name": "İçecek" }`
**Yanıt `409`:** `{ "message": "Bu kategori zaten kayıtlı." }`

---

## Ürünler

### Ürün nesnesi

| Alan | Tür | Açıklama |
|---|---|---|
| `id` | int | Ürün numarası |
| `productCode` | string | Benzersiz ürün kodu |
| `name` | string | Ürün adı |
| `categoryId` | int | Kategori numarası |
| `categoryName` | string | Kategori adı |
| `quantity` | int | Mevcut stok |
| `unitPrice` | decimal | Birim fiyat (₺) |
| `criticalStockLevel` | int | Kritik stok seviyesi |
| `isActive` | bool | Aktif mi? |

Bir ürün, `quantity <= criticalStockLevel` olduğunda **kritik** kabul edilir (FR-020).

### `GET /api/products`

Aktif ürünleri ada göre sıralı döndürür.

| Sorgu parametresi | Tür | Zorunlu | Açıklama |
|---|---|---|---|
| `search` | string | Hayır | Ürün adında veya kodunda geçen metin (FR-017) |
| `categoryId` | int | Hayır | Sadece bu kategorideki ürünler (FR-018) |

Örnek: `GET /api/products?search=kahve&categoryId=1`

**Yanıt `200`:**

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

### `GET /api/products/{id}`

**Yanıt `200`:** Ürün nesnesi. **Yanıt `404`:** Ürün yok veya pasif.

### `POST /api/products`

**İstek gövdesi:**

| Alan | Tür | Zorunlu | Kural |
|---|---|---|---|
| `productCode` | string | Evet | En fazla 50 karakter, benzersiz |
| `name` | string | Evet | En fazla 150 karakter |
| `categoryId` | int | Evet | Aktif bir kategori olmalı |
| `quantity` | int | Evet | `0` veya daha büyük (başlangıç stoku) |
| `unitPrice` | decimal | Evet | `0` veya daha büyük |
| `criticalStockLevel` | int | Evet | `0` veya daha büyük |

```json
{
  "productCode": "URN-005",
  "name": "Kola",
  "categoryId": 2,
  "quantity": 20,
  "unitPrice": 35.50,
  "criticalStockLevel": 5
}
```

Başlangıç stoku `0`'dan büyükse otomatik olarak **"Açılış stoku"** notlu bir giriş hareketi de kaydedilir.

**Yanıt `201`:** Oluşturulan ürün nesnesi.
**Yanıt `400`:** `{ "message": "Geçerli bir kategori seçmelisin." }` veya doğrulama hatası.
**Yanıt `409`:** `{ "message": "Bu ürün kodu zaten kayıtlı." }`

### `PUT /api/products/{id}`

Ürünün kodunu, adını, kategorisini, fiyatını ve kritik seviyesini günceller. İstek gövdesi `POST` ile aynıdır.

> **Önemli:** `quantity` alanı doğrulama için gönderilmelidir ama **dikkate alınmaz**. Stok yalnızca stok hareketleriyle değişir; böylece her değişiklik kayıt altına alınır.

**Yanıt `204`:** Güncellendi.
**Yanıt `400`:** Geçersiz kategori veya doğrulama hatası.
**Yanıt `404`:** Ürün yok veya pasif.
**Yanıt `409`:** `{ "message": "Bu ürün kodu başka bir üründe kullanılıyor." }`

### `DELETE /api/products/{id}`

Ürünü veritabanından silmez, **pasife alır** (`isActive = false`). Pasif ürün listelerde görünmez ama hareket geçmişi korunur (FR-029).

**Yanıt `204`:** Pasife alındı. **Yanıt `404`:** Ürün yok veya zaten pasif.

---

## Stok hareketleri

### Hareket nesnesi

| Alan | Tür | Açıklama |
|---|---|---|
| `id` | int | Hareket numarası |
| `productId` | int | Ürün numarası |
| `type` | string | `Inbound` (giriş) veya `Outbound` (çıkış) |
| `quantity` | int | Hareket miktarı (her zaman pozitif) |
| `movementDateUtc` | datetime | Hareket zamanı (UTC) |
| `note` | string \| null | Açıklama |

### `GET /api/products/{productId}/movements`

Ürünün hareket geçmişini en yeniden eskiye doğru döndürür. **Pasif ürünler için de çalışır** (FR-029).

**Yanıt `200`:**

```json
[
  {
    "id": 2,
    "productId": 1,
    "type": "Outbound",
    "quantity": 2,
    "movementDateUtc": "2026-12-06T07:15:00",
    "note": null
  },
  {
    "id": 1,
    "productId": 1,
    "type": "Inbound",
    "quantity": 5,
    "movementDateUtc": "2026-12-06T07:00:00",
    "note": "Tedarikçi teslimatı"
  }
]
```

**Yanıt `404`:** Ürün yok.

### `POST /api/products/{productId}/movements`

Stok girişi veya çıkışı yapar. Ürünün stok miktarı güncellenir ve hareket kaydedilir; **ikisi tek transaction içindedir** (FR-028). Biri başarısız olursa ikisi de geri alınır.

**İstek gövdesi:**

| Alan | Tür | Zorunlu | Kural |
|---|---|---|---|
| `type` | string | Evet | `Inbound` veya `Outbound` |
| `quantity` | int | Evet | `1` veya daha büyük |
| `note` | string | Hayır | En fazla 500 karakter |

```json
{ "type": "Inbound", "quantity": 5, "note": "Tedarikçi teslimatı" }
```

**Yanıt `201`:**

```json
{
  "movement": {
    "id": 3,
    "productId": 1,
    "type": "Inbound",
    "quantity": 5,
    "movementDateUtc": "2026-12-06T08:00:00Z",
    "note": "Tedarikçi teslimatı"
  },
  "newQuantity": 15
}
```

**Yanıt `400`:** Mevcut stoktan fazla çıkış (FR-023):

```json
{ "message": "Yetersiz stok. Mevcut stok: 5." }
```

veya geçersiz tür/miktar için doğrulama hatası.
**Yanıt `404`:** Ürün yok veya pasif.

---

## Özet

### `GET /api/dashboard/summary`

Yalnızca **aktif** ürünler üzerinden hesaplanır.

**Yanıt `200`:**

```json
{
  "productCount": 4,
  "totalQuantity": 57,
  "criticalProductCount": 1,
  "totalStockValue": 3218.50
}
```

| Alan | Açıklama | Gereksinim |
|---|---|---|
| `productCount` | Aktif ürün çeşidi sayısı | FR-024 |
| `totalQuantity` | Tüm aktif ürünlerin toplam stok adedi | FR-024 |
| `criticalProductCount` | Stoku kritik seviyede veya altında olan ürün sayısı | FR-020, FR-024 |
| `totalStockValue` | Σ (stok × birim fiyat), ₺ | FR-025 |

---

## Notlar

- **Tarihler:** `movementDateUtc` UTC'dir. Veritabanından okunan değerlerde saat dilimi eki (`Z`) bulunmayabilir; istemci bu değerleri UTC olarak yorumlamalıdır. Arayüz bunu yapıp Türkiye saatine çevirir.
- **CORS:** API yalnızca `appsettings.json` içindeki `Cors:AllowedOrigins` listesindeki adreslerden gelen tarayıcı isteklerine izin verir.
- **Kimlik doğrulama:** Bu sürümde kimlik doğrulama yoktur; API yerel geliştirme ortamı için tasarlanmıştır. Ayrıntılar için [güvenlik taraması](guvenlik-taramasi.md) dokümanına bakın.
