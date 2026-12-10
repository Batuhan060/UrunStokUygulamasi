# Güvenlik Taraması

Proje GitHub'da herkese açık yayınlanmadan önce gizli bilgi sızıntısı ve temel güvenlik açıkları için kontrol edildi.

Tarama tarihi: 11 Aralık 2026

## Özet

| Konu | Durum |
|---|---|
| Kodda parola veya anahtar | ✅ Yok |
| Gizli dosyaların Git dışında tutulması | ✅ Var |
| SQL injection | ✅ Korunuyor |
| XSS | ✅ Korunuyor |
| Girdi kontrolü | ✅ Var |
| CORS | ✅ Sadece izinli adresler |
| Swagger | ✅ Sadece geliştirme ortamında |
| Kimlik doğrulama | ⚠️ Yok |

## 1. Gizli bilgiler

Bütün kaynak kodda ve ayar dosyalarında `password`, `secret`, `apikey`, `token` gibi kelimeleri aradım. Hiçbir dosyada gerçek bir parola ya da anahtar yok.

Veritabanı parolası .NET User Secrets ile saklanıyor:

    dotnet user-secrets set "Database:Password" "<parola>"

User Secrets parolayı proje klasörünün dışında, Windows kullanıcı profilinde tutuyor. Bu yüzden yanlışlıkla GitHub'a gitmesi mümkün değil. Parola tanımlı değilse uygulama "Database:Password ayarı bulunamadı." hatasıyla açılmıyor, boş parolayla çalışmaya çalışmıyor.

Sunucu adresi, port, veritabanı adı ve kullanıcı adı gizli bilgi olmadığı için `appsettings.json` içinde duruyor. Başka bir bilgisayarda bu değerler kodu değiştirmeden düzenlenebiliyor.

## 2. Git'e giden dosyalar

`.gitignore` şu dosyaları dışarıda tutuyor:

| Kalıp | Neden |
|---|---|
| `**/bin/`, `**/obj/` | Derleme çıktıları |
| `.vs/`, `*.user`, `*.suo` | Kişisel editör ayarları |
| `.env`, `.env.*` | Gizli ortam değişkenleri |
| `appsettings.*.local.json` | Bilgisayara özel ayarlar |
| `*.log` | Hassas bilgi içerebilecek log dosyaları |

## 3. Uygulama güvenliği

### SQL injection

Veritabanına bütün erişim Entity Framework Core ile LINQ sorguları üzerinden yapılıyor. Arama kutusuna yazılan metin dahil kullanıcıdan gelen değerler SQL'e parametre olarak gidiyor, sorgunun içine yazı olarak eklenmiyor. Projede elle yazılmış SQL yok.

### XSS (Cross-Site Scripting)

Arayüz, API'den gelen verileri (ürün adı, kategori adı, hareket notu) sayfaya `textContent` ile yazıyor. Kullanıcı verisi hiçbir yerde `innerHTML` ile eklenmiyor. Bu yüzden ürün adına HTML ya da `<script>` yazılsa bile düz yazı olarak görünüyor (test T-32).

### Girdi kontrolü

Kontroller iki katmanda yapılıyor:

1. **API:** DTO'lardaki `[Required]`, `[StringLength]`, `[Range]`, `[EnumDataType]` kuralları. Arama metni en fazla 100 karakter. Kurallara uymayan istek `400` ile reddediliyor.
2. **Veritabanı:** Benzersiz index'ler ve `CHECK` kısıtları. Stok, fiyat ve kritik seviye eksi olamıyor, hareket miktarı 0 olamıyor.

Arayüzdeki `maxlength` ve `required` sadece kullanıcıya kolaylık sağlıyor. Asıl kontrol sunucuda, çünkü tarayıcıdaki kontroller atlanabilir.

### Tutarlılık

Stok güncellemesi ve hareket kaydı aynı transaction içinde yapılıyor. Stoktan fazla çıkış istendiğinde ne stok değişiyor ne de hareket kaydediliyor (test T-19, T-22).

### CORS

API, tarayıcıdan gelen istekleri sadece `appsettings.json` içindeki `Cors:AllowedOrigins` listesindeki adreslerden kabul ediyor. Liste bulunamazsa hiçbir adrese izin verilmiyor. Bu ayarın gerçekten dosyadan okunduğunu test ettim (test T-34).

### Swagger

Swagger ve OpenAPI belgesi sadece geliştirme ortamında açılıyor.

### HTTPS

`UseHttpsRedirection` açık, HTTP istekleri HTTPS'e yönlendiriliyor.

## 4. Tarama sırasında yapılan düzeltmeler

| Bulgu | Düzeltme |
|---|---|
| Veritabanı bağlantı bilgileri ve CORS adresleri `Program.cs` içine sabit yazılmıştı | `appsettings.json` dosyasına taşındı, parola User Secrets'ta kaldı |
| `.gitignore` log dosyalarını kapsamıyordu | `*.log` eklendi |
| Kullanılmayan şablon kodu (`WeatherForecast`) vardı | Silindi |

## 5. Bilinen sınırlamalar

Bu proje yerel kullanım için yapılmış bir MVP. İnternete açılmadan önce şunların yapılması gerekir:

| Konu | Risk | Ne yapılmalı |
|---|---|---|
| Kimlik doğrulama yok | API'ye erişen herkes ürün ekleyip silebilir | Kullanıcı girişi ve yetkilendirme (örn. ASP.NET Core Identity veya JWT) |
| `AllowedHosts: "*"` | Her alan adına cevap verir | Gerçek alan adıyla sınırlanmalı |
| İstek sınırı yok | Çok sayıda istekle API yorulabilir | Rate limiting eklenmeli |
| Veritabanı kullanıcısının yetkisi geniş | `stok_takip` üzerinde tam yetki var | Sadece gereken yetkiler verilmeli |
| User Secrets sadece geliştirme için | Sunucuda çalışmaz | Ortam değişkeni ya da bir gizli bilgi kasası kullanılmalı |