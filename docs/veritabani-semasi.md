# Veritabanı Şeması

Uygulama verilerini **MySQL** veritabanında (`stok_takip`) saklar. Tablolar **Entity Framework Core** migration'ı (`InitialCreate`) ile oluşturulur. Karakter seti `utf8mb4` olduğu için Türkçe karakterler sorunsuz saklanır.

## İlişki diyagramı

```mermaid
erDiagram
    categories ||--o{ products : "içerir"
    products ||--o{ stock_movements : "hareketleri"

    categories {
        int Id PK
        varchar Name UK
        tinyint IsActive
    }

    products {
        int Id PK
        varchar ProductCode UK
        varchar Name
        int CategoryId FK
        int Quantity
        decimal UnitPrice
        int CriticalStockLevel
        tinyint IsActive
    }

    stock_movements {
        int Id PK
        int ProductId FK
        varchar Type
        int Quantity
        datetime MovementDateUtc
        varchar Note
    }
```

- Bir **kategori** birden çok **ürün** içerebilir; her ürün tek bir kategoriye aittir.
- Bir **ürünün** birden çok **stok hareketi** olabilir; her hareket tek bir ürüne aittir.

## Tablolar

### `categories` — Kategoriler

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| `Id` | `int` | Hayır | Birincil anahtar, otomatik artar |
| `Name` | `varchar(100)` | Hayır | Kategori adı, **benzersiz** |
| `IsActive` | `tinyint(1)` | Hayır | Aktif mi? Varsayılan: `1` |

### `products` — Ürünler

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| `Id` | `int` | Hayır | Birincil anahtar, otomatik artar |
| `ProductCode` | `varchar(50)` | Hayır | Ürün kodu, **benzersiz** (FR-013) |
| `Name` | `varchar(150)` | Hayır | Ürün adı |
| `CategoryId` | `int` | Hayır | `categories.Id` alanına yabancı anahtar (FR-014) |
| `Quantity` | `int` | Hayır | Mevcut stok miktarı, `0` veya daha büyük |
| `UnitPrice` | `decimal(18,2)` | Hayır | Birim fiyat, `0` veya daha büyük (FR-015) |
| `CriticalStockLevel` | `int` | Hayır | Kritik stok seviyesi, `0` veya daha büyük (FR-019) |
| `IsActive` | `tinyint(1)` | Hayır | Aktif mi? Silinen ürün `0` olur (FR-029). Varsayılan: `1` |

### `stock_movements` — Stok hareketleri

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| `Id` | `int` | Hayır | Birincil anahtar, otomatik artar |
| `ProductId` | `int` | Hayır | `products.Id` alanına yabancı anahtar |
| `Type` | `varchar(10)` | Hayır | `Inbound` (giriş) veya `Outbound` (çıkış) |
| `Quantity` | `int` | Hayır | Hareket miktarı, her zaman `1` veya daha büyük |
| `MovementDateUtc` | `datetime(6)` | Hayır | Hareket zamanı (UTC) |
| `Note` | `varchar(500)` | Evet | İsteğe bağlı açıklama |

## Kurallar ve kısıtlar

### Benzersizlik (unique index)

| Index | Tablo | Alan | Amaç |
|---|---|---|---|
| `IX_categories_Name` | `categories` | `Name` | Aynı adla iki kategori olamaz |
| `IX_products_ProductCode` | `products` | `ProductCode` | Aynı kodla iki ürün olamaz (FR-013) |

### Kontrol kısıtları (check constraint)

Uygulama kodunda bir hata olsa bile veritabanı geçersiz veriyi reddeder.

| Kısıt | Kural |
|---|---|
| `CK_products_quantity_nonnegative` | `Quantity >= 0` — stok eksiye düşemez (FR-023) |
| `CK_products_price_nonnegative` | `UnitPrice >= 0` |
| `CK_products_critical_level_nonnegative` | `CriticalStockLevel >= 0` |
| `CK_stock_movements_quantity_positive` | `Quantity > 0` — hareket miktarı pozitiftir |

### Yabancı anahtarlar (foreign key)

| Yabancı anahtar | Bağlantı | Silme davranışı |
|---|---|---|
| `FK_products_categories_CategoryId` | `products.CategoryId` → `categories.Id` | `RESTRICT` |
| `FK_stock_movements_products_ProductId` | `stock_movements.ProductId` → `products.Id` | `RESTRICT` |

`RESTRICT`: Kendisine bağlı kaydı olan bir satır silinemez. Örneğin hareketi olan bir ürün veritabanından silinemez. Bu yüzden uygulama ürünleri silmek yerine **pasife alır** (`IsActive = 0`) ve hareket geçmişi korunur (FR-029).

### Performans index'leri

| Index | Alanlar | Amaç |
|---|---|---|
| `IX_products_CategoryId` | `CategoryId` | Kategoriye göre filtrelemeyi hızlandırır (FR-018) |
| `IX_stock_movements_ProductId_MovementDateUtc` | `ProductId`, `MovementDateUtc` | Bir ürünün hareket geçmişini tarihe göre hızlı getirir (FR-022) |

## Tasarım kararları

- **Stok miktarı ve hareketler birlikte tutulur.** `products.Quantity` anlık stoku hızlı göstermek için saklanır; her değişiklik `stock_movements` tablosuna da yazılır. İkisi aynı transaction içinde güncellenir (FR-028), bu yüzden her zaman tutarlıdır.
- **Hareket miktarı her zaman pozitiftir.** Yönü `Type` alanı belirler; "eksi 5 adet giriş" gibi anlamsız kayıtlar oluşamaz.
- **Zaman UTC olarak saklanır.** Arayüz, gösterirken Türkiye saatine (`Europe/Istanbul`) çevirir.
- **Para için `decimal(18,2)`** kullanılır. `float` veya `double` yuvarlama hatası yapabileceği için para hesaplarında tercih edilmez.

## Şemanın oluşturulması

Şema elle değil, migration ile oluşturulur. `StokTakip.Api` klasöründe:

```powershell
dotnet ef database update
```

Kurulumun tamamı için ana dizindeki [README](../README.md) dosyasına bakın.
