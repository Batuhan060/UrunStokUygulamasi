# Stok Takip ve Yönetim Sistemi

Ürünleri, kategorileri ve stok hareketlerini yönetmek için geliştirilmiş bir web uygulaması.

Proje iki aşamada geliştirildi:

- **Faz-1:** Verileri tarayıcının LocalStorage alanında tutan, yalnızca HTML/CSS/JavaScript ile çalışan bir MVP.
- **Faz-2 (bu sürüm):** Faz-1 arayüzü korunarak **ASP.NET Core Web API** ve **MySQL** kullanan bir stok yönetim sistemine dönüştürüldü. Arayüz veritabanına doğrudan erişmez; tüm işlemler API üzerinden yapılır.

Gereksinimler `SRS/` klasöründeki SRS dokümanında (`Stok_Takip_Yönetim_Sistemi-SRS-v2.0.docx`) tanımlıdır.

## Özellikler

- Ürün ekleme, düzenleme ve pasife alma (benzersiz ürün kodu, birim fiyat, kategori)
- Kategori ekleme
- Ürün adına veya koduna göre arama, kategoriye göre filtreleme
- Stok girişi ve çıkışı; her değişiklik hareket olarak kaydedilir
- Mevcut stoktan fazla çıkışın engellenmesi
- Ürün bazında stok hareket geçmişi (Türkiye saatiyle)
- Kritik stok seviyesi ve uyarısı
- Özet kartları: ürün çeşidi, toplam adet, kritik ürün sayısı, toplam stok değeri
- Stok güncellemesi ve hareket kaydının tek transaction içinde yapılması

## Kullanılan teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | C#, ASP.NET Core Web API (.NET 10) |
| Veri erişimi | Entity Framework Core 10, MySQL EF Core sağlayıcısı |
| Veritabanı | MySQL |
| Frontend | HTML, CSS, JavaScript (framework yok) |
| API dokümantasyonu | Swagger / OpenAPI |
| Sürüm kontrolü | Git, GitHub |

## Proje yapısı

```text
UrunStokUygulamasi/
├── dosya.html              Arayüz
├── gorunum.css             Arayüz stilleri
├── uygulama.js             Arayüz mantığı (API çağrıları)
├── SRS/                    Gereksinim dokümanları (v1.0 ve v2.0)
├── docs/                   Dokümanlar
│   ├── api-dokumani.md
│   ├── veritabani-semasi.md
│   ├── test-senaryolari.md
│   └── guvenlik-taramasi.md
└── StokTakip.Api/          Backend
    ├── Controllers/        API uç noktaları
    ├── Data/               EF Core DbContext
    ├── Dtos/               İstek ve yanıt modelleri
    ├── Migrations/         Veritabanı şeması (EF Core migration)
    ├── Models/             Veritabanı varlıkları
    ├── Properties/         Çalıştırma profilleri
    ├── Program.cs          Uygulama başlangıcı ve ayarlar
    ├── appsettings.json    Gizli olmayan ayarlar
    └── StokTakip.Api.http  Örnek API istekleri
```

## Kurulum

Aşağıdaki adımlar Windows için yazılmıştır. Komutlar PowerShell'de çalıştırılır.

### 1. Gerekli programlar

| Program | Not |
|---|---|
| [.NET 10 SDK](https://dotnet.microsoft.com/download) | `dotnet --version` ile kontrol edin |
| [MySQL Server](https://dev.mysql.com/downloads/mysql/) | MySQL Workbench ile birlikte kurulması önerilir |
| [Visual Studio Code](https://code.visualstudio.com/) | Arayüzü açmak için **Live Preview** (Microsoft) eklentisi |
| [Git](https://git-scm.com/) | Projeyi indirmek için |

EF Core komut satırı aracını kurun:

```powershell
dotnet tool install --global dotnet-ef
```

### 2. Projeyi indirin

```powershell
git clone https://github.com/Batuhan060/UrunStokUygulamasi.git
cd UrunStokUygulamasi
```

### 3. Veritabanını ve kullanıcıyı oluşturun

MySQL Workbench'te `root` kullanıcısıyla bağlanıp aşağıdaki SQL'i çalıştırın. `GucluBirParola` yerine kendi belirleyeceğiniz bir parola yazın.

```sql
CREATE DATABASE stok_takip CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

CREATE USER 'stok_dev'@'localhost' IDENTIFIED BY 'GucluBirParola';
CREATE USER 'stok_dev'@'127.0.0.1' IDENTIFIED BY 'GucluBirParola';

GRANT ALL PRIVILEGES ON stok_takip.* TO 'stok_dev'@'localhost';
GRANT ALL PRIVILEGES ON stok_takip.* TO 'stok_dev'@'127.0.0.1';

FLUSH PRIVILEGES;
```

Kullanıcıya yalnızca `stok_takip` veritabanı üzerinde yetki verilir; diğer veritabanlarına erişemez.

### 4. Veritabanı parolasını tanımlayın

Parola koda veya ayar dosyasına **yazılmaz**; .NET User Secrets ile bilgisayarınızda, proje klasörünün dışında saklanır:

```powershell
cd StokTakip.Api
dotnet user-secrets set "Database:Password" "GucluBirParola"
```

Diğer bağlantı ayarları (sunucu, port, veritabanı adı, kullanıcı adı) `StokTakip.Api/appsettings.json` dosyasındaki `Database` bölümündedir. Farklıysa oradan değiştirin.

### 5. Tabloları oluşturun

`StokTakip.Api` klasöründe:

```powershell
dotnet ef database update
```

Bu komut `categories`, `products` ve `stock_movements` tablolarını oluşturur. Ayrıntılar: [Veritabanı şeması](docs/veritabani-semasi.md).

### 6. Geliştirme sertifikasına güvenin (ilk seferde bir kez)

```powershell
dotnet dev-certs https --trust
```

Windows onay sorarsa **Evet** deyin. Bu yalnızca bilgisayarınızın yerel `localhost` sertifikasına güvenmesini sağlar.

## Çalıştırma

### API

`StokTakip.Api` klasöründe:

```powershell
dotnet run --launch-profile https
```

Terminalde `Now listening on: https://localhost:7231` satırı görününce API hazırdır. Terminali açık bırakın.

Swagger: <https://localhost:7231/swagger>

### Arayüz

1. VS Code'da proje klasörünü açın.
2. `dosya.html` dosyasına sağ tıklayın → **Show Preview** (Live Preview).
3. Önizleme adresini (`http://127.0.0.1:3000/dosya.html`) tarayıcıda açın.

**Önemli:** API, güvenlik nedeniyle yalnızca `appsettings.json` içindeki `Cors:AllowedOrigins` listesindeki adreslerden gelen isteklere izin verir (varsayılan: `http://127.0.0.1:3000` ve `http://localhost:3000`). Arayüzü başka bir adresten (örneğin Live Server ile `5500` portundan) açıyorsanız o adresi listeye ekleyip API'yi yeniden başlatın. `dosya.html` dosyasını çift tıklayarak (`file://`) açmak çalışmaz.

## Sorun giderme

| Sorun | Çözüm |
|---|---|
| `Çalıştırılacak bir proje bulunamadı` | Komutu `StokTakip.Api` klasöründe çalıştırın |
| `Database:Password ayarı bulunamadı` | Kurulumun 4. adımını yapın |
| `Access denied for user 'stok_dev'` | Parolanın MySQL'deki ile aynı olduğunu ve 3. adımdaki kullanıcıların oluşturulduğunu kontrol edin |
| `Unable to connect to any of the specified MySQL hosts` | MySQL hizmetinin çalıştığını kontrol edin (`services.msc` → MySQL → Başlat) |
| Tarayıcıda "Bağlantınız gizli değil" | Kurulumun 6. adımını yapın |
| Arayüzde "API'ye ulaşılamadı" | API'nin çalıştığını ve arayüz adresinin `Cors:AllowedOrigins` listesinde olduğunu kontrol edin |
| Değişiklikler sayfada görünmüyor | Tarayıcıda `Ctrl + F5` ile önbelleksiz yenileyin |

## Dokümanlar

| Doküman | İçerik |
|---|---|
| [API dokümanı](docs/api-dokumani.md) | Tüm uç noktalar, örnek istek ve yanıtlar |
| [Veritabanı şeması](docs/veritabani-semasi.md) | Tablolar, alanlar, ilişkiler ve kısıtlar |
| [Test senaryoları](docs/test-senaryolari.md) | Gereksinimlere göre test adımları ve sonuçları |
| [Güvenlik taraması](docs/guvenlik-taramasi.md) | Tarama sonuçları, yapılan düzeltmeler ve bilinen sınırlamalar |
| [SRS v2.0](SRS/) | Faz-1 ve Faz-2 işlevsel gereksinimleri (FR-001 – FR-029) |

## Güvenlik

- Veritabanı parolası depoda bulunmaz; User Secrets ile saklanır.
- Swagger yalnızca geliştirme ortamında açıktır.
- Bu sürümde kimlik doğrulama yoktur; uygulama yerel kullanım içindir. İnternete açılmadan önce yapılması gerekenler [güvenlik taraması](docs/guvenlik-taramasi.md) dokümanında listelenmiştir.
