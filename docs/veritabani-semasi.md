# Veritabanı Şeması

Uygulama verilerini MySQL üzerinde `stok_takip` adlı veritabanında tutar. Tablolar elle oluşturulmaz; Entity Framework Core migration'ı (`InitialCreate`) ile `dotnet ef database update` komutu çalıştırılınca oluşur.

## Tablolar arası ilişkiler

```mermaid
erDiagram
    categories ||--o{ products : "içerir"
    products ||--o{ stock_movements : "hareketleri"
```

Bir kategoride birden fazla ürün olabilir ama her ürün yalnızca bir kategoriye aittir. Aynı şekilde bir ürünün birden fazla stok hareketi olabilir, her hareket ise yalnızca bir ürüne aittir.

## categories

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| Id | int | Hayır | Birincil anahtar, otomatik artar |
| Name | varchar(100) | Hayır | Kategori adı, en fazla 100 karakter, benzersiz |
| IsActive | tinyint(1) | Hayır | Kategori aktif mi, varsayılan değeri 1 (true) |

## products

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| Id | int | Hayır | Birincil anahtar, otomatik artar |
| ProductCode | varchar(50) | Hayır | Ürün kodu (örn. URN-001), benzersiz |
| Name | varchar(150) | Hayır | Ürün adı |
| CategoryId | int | Hayır | Ürünün kategorisi, `categories.Id` alanına bağlı |
| Quantity | int | Hayır | Mevcut stok miktarı, eksi olamaz |
| UnitPrice | decimal(18,2) | Hayır | Birim fiyat (₺), eksi olamaz |
| CriticalStockLevel | int | Hayır | Bu sayıya eşit veya altına inince uyarı gösterilir |
| IsActive | tinyint(1) | Hayır | Ürün aktif mi, silinen ürün 0 olur, varsayılan 1 |

## stock_movements

| Alan | Tür | Boş olabilir mi | Açıklama |
|---|---|---|---|
| Id | int | Hayır | Birincil anahtar, otomatik artar |
| ProductId | int | Hayır | Hareketin ait olduğu ürün, `products.Id` alanına bağlı |
| Type | varchar(10) | Hayır | `Inbound` (giriş) veya `Outbound` (çıkış) |
| Quantity | int | Hayır | Hareket miktarı, her zaman 1 veya daha büyük |
| MovementDateUtc | datetime(6) | Hayır | Hareketin yapıldığı zaman (UTC) |
| Note | varchar(500) | Evet | İsteğe bağlı açıklama |

## Kurallar

### Benzersiz alanlar

- `categories.Name` (`IX_categories_Name`): Aynı adla iki kategori eklenemez.
- `products.ProductCode` (`IX_products_ProductCode`): Aynı kodla iki ürün eklenemez (FR-013).

API de bu durumları kontrol edip `409 Conflict` döner, ama asıl garantiyi veritabanı verir.

### Kontrol kısıtları

- `CK_products_quantity_nonnegative`: Ürün stoku 0'ın altına düşemez (FR-023).
- `CK_products_price_nonnegative`: Birim fiyat eksi olamaz.
- `CK_products_critical_level_nonnegative`: Kritik stok seviyesi eksi olamaz.
- `CK_stock_movements_quantity_positive`: Hareket miktarı 0 veya eksi olamaz.

Bu kurallar kodda bir hata olsa bile veritabanının yanlış veri kaydetmesini engeller.

### Yabancı anahtarlar

- `products.CategoryId` → `categories.Id`
- `stock_movements.ProductId` → `products.Id`

İkisinde de silme davranışı `Restrict`. Yani başka bir tablodan kendisine bağlı kayıt olan bir satır silinemez. Örneğin hareketi olan bir ürünü veritabanından silmeye çalışırsak MySQL hata verir. Bu yüzden ürünleri silmek yerine `IsActive = 0` yaparak pasife alıyoruz. Böylece ürün listelerde görünmüyor ama geçmiş hareketleri kaybolmuyor (FR-029).

### Index'ler

- `IX_products_CategoryId`: Kategoriye göre filtrelemeyi hızlandırır.
- `IX_stock_movements_ProductId_MovementDateUtc`: Bir ürünün hareketlerini tarihe göre sıralı getirmeyi hızlandırır.

## Tasarım kararları

**Para için neden `decimal(18,2)`?**
`double` ve `float` sayıları ikilik sistemde yaklaşık olarak tutar, bu yüzden `0.1 + 0.2` gibi işlemlerde küçük hatalar çıkar. Parada kuruş hatası kabul edilemeyeceği için tam olarak saklayan `decimal` kullandık. `(18,2)` toplam 18 basamak, bunun 2'si virgülden sonra demek.

**Ürün neden silinmiyor?**
Silinen bir ürünün stok hareketleri de anlamsız kalırdı ve yabancı anahtar kuralı (`Restrict`) zaten buna izin vermiyor. Pasife almak hem geçmişi koruyor hem de ürünü kullanıcının listesinden kaldırıyor.

**Zaman neden UTC?**
Sunucu ile kullanıcı farklı saat dilimlerinde olabilir. Veritabanında tek bir standart saat tutmak karışıklığı önler. MySQL'den okunurken saat dilimi bilgisi kaybolduğu için arayüz tarihin sonuna `Z` ekleyip Türkiye saatine (`Europe/Istanbul`) çevirerek gösteriyor.

**Hareket miktarı neden hep pozitif?**
"Eksi 5 adet giriş" gibi kafa karıştırıcı kayıtlar olmasın diye. Yönü `Type` alanı belirliyor: `Inbound` stoğu artırır, `Outbound` azaltır.

**Stok miktarı neden hem `products` hem `stock_movements` içinde?**
Her seferinde tüm hareketleri toplayarak stok hesaplamak yavaş olurdu, bu yüzden güncel stok `products.Quantity` içinde de tutuluyor. İkisinin birbirini tutması için stok değişikliği ve hareket kaydı aynı transaction içinde yapılıyor (FR-028). Biri başarısız olursa ikisi de geri alınıyor.