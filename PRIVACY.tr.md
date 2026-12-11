# Gizlilik Politikası

[English](PRIVACY.md)

Potpourri'nin kendi sunucusu yoktur; analiz veya telemetri toplamaz. Geliştirici verilerinden hiçbirini almaz.

## Cihazında saklanan veriler

Ayarların (açık araçlar, sabitlenen araçlar, dil, vurgu rengi, araç seçenekleri ve yakınlaştırmanın kapalı olduğu siteler) tarayıcının eklenti depolamasında tutulur; tarayıcı eşitlemesini kullanıyorsan hesabın üzerinden eşitlenebilir. Renk seçici geçmişi yalnızca cihazında kalır, eşitlenmez. Ayarları dışa ve içe aktarma, seçtiğin bir dosyayla çalışır.

## Herhangi bir yere gönderilen veri

Hiçbiri. Görseller tarayıcının içinde okunur ve dönüştürülür. EXIF verisi yerelde ayrıştırılır. "Google Fonts'ta ara" düğmesi yalnızca tıkladığın bir bağlantıyı açar.

## İzinler

- `activeTab`, `scripting`: font bulucuyu çalıştırır ve sayfa paletini okur; yalnızca sen işlem yaptıktan sonra, geçerli sekmede.
- `contextMenus`: sağ tık görsel seçeneklerini ekler.
- `storage`: ayarlarını saklar.
- `sidePanel`: uzun sonuçlu araçları gösterir.
- `offscreen`: görselleri gizli bir sayfada PNG, JPG veya WebP'ye dönüştürür.
- Tüm sitelere erişim (içerik betiği): üzerine gelince yakınlaştırmanın, gezdiğin sayfalarda tam boyutlu görselleri göstermesini sağlar. Yalnızca baktığın sayfadaki görsel adreslerini okur; aracı kapatınca ya da bir siteyi devre dışı bırakınca durur.
- İsteğe bağlı `downloads`: bir görseli ilk kez kaydederken istenir.
- İsteğe bağlı görsel sunucusu erişimi: o siteden bir görseli ilk kez kaydederken ya da incelerken istenir.
