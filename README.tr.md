<div align="center">

<img src="icons/icon-128.png" alt="" width="104">

# Potpourri

**Küçük tarayıcı araçlarından oluşan bir alet çantası, hepsi tek eklentide.**

Görselleri istediğin biçimde kaydet, üzerine gelince yakınlaştır, EXIF verisini oku, renk seç ve font bul. Her şey cihazında çalışır. Sunucu, hesap ve izleme yoktur.

[English](README.md)

![Platform](https://img.shields.io/badge/Platform-Chrome_Edge_Brave-0078D4)
![Version](https://img.shields.io/badge/version-0.1.0-7b3fb3)
![License](https://img.shields.io/badge/license-MIT-blue)

</div>

<br>

## Neler yapabilirsin

| Araç | Ne yapabilirsin |
|---|---|
| **Görseli kaydet** | Bir görsele sağ tıkla, PNG, JPG, WebP ya da orijinal dosya olarak kaydet |
| **Üzerine gelince yakınlaştır** | Görselin üzerine gelince tam boyutunu gör. İstersen Shift tuşunu şart koş |
| **EXIF görüntüleyici** | Kamera, tarih ve GPS verisini oku. Verisiz bir kopya kaydet |
| **Renk seçici** | Ekrandaki her rengi seç, geçmişi tut, sayfa paletini çıkar, WCAG kontrastını denetle |
| **Font bulucu** | Bir metne tıkla, tarayıcının çizdiği fontu, boyutu, kalınlığı ve kopyalanabilir CSS'i gör |

**Ayrıca:**

- Arama, kategori, sabitlenen ve son kullanılan araçlarla bir açılır pencere
- Uzun sonuçlar veren araçlar için yan panel
- Dil ayarlı İngilizce ve Türkçe arayüz, açık ve koyu tema, özel vurgu rengi
- Ayarları yedekleme ve geri yükleme

## Başlarken

1. **Kur.** [Sürümler sayfasından](../../releases) indir ya da aşağıdaki gibi kaynaktan derle.
2. Potpourri'yi araç çubuğuna sabitle ve aç, ya da bir görsele sağ tıkla.
3. Araçları açıp kapatmak ve ayarlamak için ayarları aç.

### Kısayollar

| İşlem | Varsayılan |
|---|---|
| Renk seçiciyi aç | Alt+Shift+C |
| Sayfadaki bir fontu incele | Alt+Shift+F |

Kısayolları `chrome://extensions/shortcuts` adresinden değiştirebilirsin.

## Gereksinimler

- Chrome 116 veya üstü, ya da Edge ve Brave gibi bir Chromium tarayıcı

## Kaynaktan derleme

```powershell
npm run build
```

`dist/chrome` klasörünü paketlenmemiş eklenti olarak yükle. Birim testlerini `npm test` ile çalıştır.

## Sorular

**İzinleri neden sonradan istiyor?**
Potpourri en az izinle kurulur. İndirme ve belirli bir görsel sunucusuna erişim, bir araç ilk kez gerek duyduğunda istenir.

**Verim nereye gidiyor?**
Hiçbir yere. Bkz. [PRIVACY.tr.md](PRIVACY.tr.md).

## Yol haritası

Planlanan araçlar [ROADMAP.md](ROADMAP.md) dosyasında.

## Sorun bildirme

Bir [issue](../../issues/new/choose) aç; tarayıcıyı, sürümünü ve gördüğün sorunu yaz.

## Katkı

Yeni bir araç, `src/tools/<id>/` altında bir klasördür. `npm run new-tool <id>` ile oluştur, ardından adlarını hem `_locales/en` hem `_locales/tr` içine yaz.

## Lisans

[MIT](LICENSE)
