# Güvenlik Taraması

**Tarih:** 7 Aralık 2026
**Kapsam:** Depodaki tüm kaynak kod, ayar dosyaları, `.gitignore` ve Git'e eklenen dosyaların listesi.
**Amaç:** Projenin başlatılması ve GitHub'da herkese açık yayınlanması öncesinde gizli bilgi sızıntısı ve temel güvenlik açıklarını tespit etmek.

## Sonuç özeti

| Alan | Durum |
|---|---|
| Koda gömülü parola, API anahtarı veya bağlantı dizesi | ✅ Yok |
| Gizli dosyaların Git dışında tutulması | ✅ Uygun |
| Swagger / OpenAPI erişimi | ✅ Yalnızca geliştirme ortamında |
| CORS | ✅ Yalnızca izin verilen adresler |
| SQL injection | ✅ Risk yok (EF Core parametreli sorgular) |
| XSS (arayüz) | ✅ Risk yok (`textContent` kullanımı) |
| Girdi doğrulama | ✅ API ve veritabanı seviyesinde |
| Kimlik doğrulama / yetkilendirme | ⚠️ Yok (bilinçli kapsam dışı, aşağıya bakın) |

## 1. Gizli bilgiler

**Tarama:** Kaynak kodda ve Git'e eklenen tüm dosyalarda `password`, `pwd`, `secret`, `apikey`, `token` ve bağlantı dizesi kalıpları arandı.

**Bulgu:** Hiçbir dosyada gerçek bir parola veya anahtar yok.

**Mevcut çözüm:** Veritabanı parolası **.NET User Secrets** ile saklanır:

```powershell
dotnet user-secrets set "Database:Password" "<parola>"
```

User Secrets, parolayı proje klasörünün **dışında**, Windows kullanıcı profilinde (`%APPDATA%\Microsoft\UserSecrets\`) tutar. Bu yüzden yanlışlıkla Git'e eklenmesi mümkün değildir. `.csproj` içindeki `UserSecretsId` bir parola değil, yalnızca bu klasörün adıdır.

> **Not:** Başlangıçta gizli bilgilerin `.env` dosyasına taşınması planlanmıştı. .NET projelerinde geliştirme ortamı için önerilen yöntem User Secrets olduğundan bu yöntem kullanıldı. Amaç aynıdır: gizli bilgi kodda ve depoda bulunmaz. Yine de `.gitignore`, ileride eklenebilecek `.env` dosyalarını da dışarıda tutar.

Parola tanımlı değilse uygulama açık bir hata mesajıyla durur (`Database:Password ayarı bulunamadı.`); boş parolayla çalışmaz.

## 2. Git'e eklenen dosyalar

`.gitignore` şu dosyaları depo dışında tutar:

| Kalıp | Neden |
|---|---|
| `**/bin/`, `**/obj/` | Derleme çıktısı; bilgisayara özel yollar içerir |
| `.vs/`, `*.user`, `*.suo` | Kişisel editör ayarları |
| `.env`, `.env.*` | Gizli ortam değişkenleri |
| `appsettings.*.local.json` | Bilgisayara özel ayarlar |
| `*.log` | Günlük dosyaları; hassas veri içerebilir |

Depodaki dosya listesi kontrol edildi; yalnızca kaynak kod, migration, dokümanlar ve gizli bilgi içermeyen ayar dosyaları bulunuyor.

## 3. Yapılan düzeltmeler

| # | Bulgu | Risk | Düzeltme |
|---|---|---|---|
| 1 | OpenAPI belgesi (`MapOpenApi`) geliştirme ortamı dışında da açıktı | Düşük — API yapısının dışarıya gösterilmesi | Yalnızca `Development` ortamında açılacak şekilde düzeltildi |
| 2 | Veritabanı sunucusu, portu, adı ve kullanıcı adı `Program.cs` içine sabit yazılmıştı | Düşük — gizli değil, ama başka ortamda değiştirmek için kod düzenlemek gerekiyordu | `appsettings.json` içindeki `Database` bölümüne taşındı; parola hâlâ User Secrets'ta |
| 3 | CORS izinli adresleri koda sabit yazılmıştı | Düşük | `appsettings.json` içindeki `Cors:AllowedOrigins` listesine taşındı |
| 4 | `.gitignore` günlük dosyalarını kapsamıyordu | Düşük | `*.log` eklendi |
| 5 | Kullanılmayan şablon kodu (`WeatherForecast`) | Çok düşük — gereksiz uç nokta | Silindi |

## 4. Uygulama güvenliği

### SQL injection

Tüm veritabanı erişimi **Entity Framework Core** üzerinden LINQ sorgularıyla yapılır. Kullanıcıdan gelen değerler (arama metni dahil) SQL'e **parametre** olarak gönderilir, metin olarak eklenmez. Ham SQL kullanılmaz.

### XSS (Cross-Site Scripting)

Arayüz, API'den gelen verileri (ürün adı, not vb.) sayfaya `textContent` ile yazar; `innerHTML` ile kullanıcı verisi eklenmez. Bu yüzden ürün adına HTML veya `<script>` yazılsa bile düz metin olarak gösterilir.

### Girdi doğrulama

Doğrulama iki katmanda yapılır:

1. **API:** DTO'lardaki `[Required]`, `[StringLength]`, `[Range]`, `[EnumDataType]` kuralları; geçersiz istek `400` ile reddedilir.
2. **Veritabanı:** Benzersiz index'ler ve `CHECK` kısıtları (negatif stok, negatif fiyat, sıfır hareket miktarı reddedilir).

Stoktan fazla çıkış hem API'de kontrol edilir hem de veritabanındaki `Quantity >= 0` kısıtıyla engellenir. Stok güncellemesi ve hareket kaydı tek transaction içinde yapılır.

### CORS

API, tarayıcı isteklerini yalnızca `Cors:AllowedOrigins` listesindeki adreslerden kabul eder (varsayılan: `http://127.0.0.1:3000`, `http://localhost:3000`). Herhangi bir sitenin (`*`) API'ye istek atmasına izin verilmez.

### HTTPS

`UseHttpsRedirection` etkindir; HTTP istekleri HTTPS'e yönlendirilir. Geliştirmede ASP.NET Core'un yerel geliştirme sertifikası kullanılır.

## 5. Bilinen sınırlamalar

Bu proje **yerel geliştirme ve öğrenme** amaçlı bir MVP'dir. İnternete açık bir sunucuda yayınlanmadan önce şunlar ele alınmalıdır:

| Konu | Açıklama | Öneri |
|---|---|---|
| Kimlik doğrulama yok | API'ye erişebilen herkes ürün ekleyip silebilir | ASP.NET Core Identity veya JWT ile giriş ve rol tabanlı yetkilendirme |
| `AllowedHosts: "*"` | Tüm host adlarına yanıt verir | Yayın ortamında gerçek alan adıyla sınırlandırılmalı |
| İstek sınırlama yok | Çok sayıda istekle API yorulabilir | `AddRateLimiter` ile hız sınırı |
| Veritabanı kullanıcısının yetkisi | Geliştirmede `stok_takip` üzerinde tam yetki | Yayın ortamında yalnızca gereken yetkiler (`SELECT`, `INSERT`, `UPDATE`) |
| Yayın ortamı için parola | User Secrets yalnızca geliştirme içindir | Ortam değişkeni (`Database__Password`) veya bir gizli bilgi kasası (ör. Azure Key Vault) |

## 6. Tekrar tarama

GitHub'a göndermeden önce Git geçmişinin tamamında parola araması:

```powershell
git rev-list --all | ForEach-Object { git grep -i -n -e "password=" -e "pwd=" $_ }
```

Çıktı boşsa geçmişte gizli bilgi yoktur.
