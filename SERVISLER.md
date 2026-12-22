# BeeCup mobil servisleri

Menü asistanı mevcut ürünleri kullanır. Mesajlar cihazda işlenir. Gemini anahtarı veya ayrı bir sohbet sunucusu gerekmez.

BeeBul konumları izin istemeden listeler. Yakındakileri sıralama düğmesi konum iznini kullanıcıdan ister. Mesafe cihaz üzerinde hesaplanır. iOS sistem haritasını kullanır. Android, web haritasını uygulama içi tarayıcıda açar. Her iki platformda yol tarifi Google Maps bağlantısıyla çalışır.

## Bildirimler

Ana sayfadaki zil, bildirim ayarlarını açar. Günlük öğle hatırlatması cihazda planlanır. Saat değiştiğinde aynı kayıt güncellenir. Bu hatırlatma kapatılırken diğer bildirimler korunur.

Android menü haberlerinin kullanılabilmesi için com.beecup.mobile paketine ait Firebase Android yapılandırması gerekir. Dosyayı kaynak deposuna eklemeyin. Android derlemesinde GOOGLE_SERVICES_JSON değişkenine google-services.json dosyasının yolunu verin. Uygulamaya sunucu anahtarı veya hizmet hesabı koymayın. Expo Go yerine yerel modülü içeren Android derlemesi gerekir.

- BeeNews yerel modülü FCM hazır olduğunda seçenek görünür. Kullanıcı açarsa cihaz beecup-menu-tr konusuna abone olur. Kapatırsa abonelik kaldırılır. Uygulama cihaz belirteçlerini kaydetmez.
- Bu konu yalnızca herkese açık menü haberleri içindir. Kişisel mesajlar ve sipariş bilgileri için kullanılmamalıdır. Android kanal adı beecup-news olarak ayarlanır.
- iOS'ta yerel hatırlatma kullanılabilir. Uzaktan duyurular için iOS bağlantısı bu sürümde bulunmaz.

## Doğrulama

Node 24 ile çalıştırın.

```sh
npm ci
node --test tests/*.test.mjs
npx tsc --noEmit
npx expo export --platform android --platform ios
```

Fiziksel cihazda izin reddini, saat değiştirmeyi, kapatmayı ve Android konu aboneliğini ayrıca doğrulayın. Paket dışa aktarma işlemi yerel modülü derlemez. Geri dönüş için önceki sürüm backup/ucretsiz-servisler-ff0f6c5 dalındadır.
