# BeeCup mobil kurulum ve doğrulama

Node 24 ile proje kökünde npm ci çalıştırın. Mevcut Codespace içindeki .env.local korunur.
Yeni Codespace için GitHub Codespaces ortamında veya Git dışında tutulan .env.local dosyasında aşağıdaki Firebase Web istemci alanlarını tanımlayın. Yayın derlemesinde aynı alanları ilgili EAS ortamında doğrulayın.

- EXPO_PUBLIC_FIREBASE_API_KEY
- EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
- EXPO_PUBLIC_FIREBASE_PROJECT_ID
- EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
- EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
- EXPO_PUBLIC_FIREBASE_APP_ID

Bunlar uygulama paketinde görünür. Yönetici erişim bilgisi, servis hesabı veya özel anahtar eklemeyin. Yetkilendirme Firebase kurallarında uygulanır.
Aynı projenin VITE_FIREBASE_ değişkenleri ortamda tanımlıysa node scripts/firebase.mjs --from-web ile bir kez aktarabilirsiniz. Web tarafında gönderici alanı VITE_FIREBASE_SENDER_ID olarak adlandırılır. Mevcut mobil ayarların üzerine yazılmaz.

## Kontroller

- npm run config:check ile alanların biçimini kontrol edin. Bu kontrol sunucu erişimini sınamaz.
- npm test ve npx tsc --noEmit çalıştırın.
- Web deposundaki eski fotoğraf listesini node scripts/sync-media.mjs ../beecup/src/services/legacyMedia.js ile karşılaştırın. Güvenilen web deposundan güncellemek için sona --write ekleyin. Yeni fotoğraflar paneldeki görsel alanlarından gelir.
- npm run iphone ile Expo Go bağlantısını başlatın. Ayarlar değiştiyse Expo sunucusunu yeniden başlatın.
- iPhone üzerinde paket ve tabak görsellerini, konum değişiminde stokları, bakım durumunu, oturumun yeniden açılışta korunmasını ve çıkışı kontrol edin. Bağlantıyı kesip tekrar deneyin. Menü asistanı seçili otomatın dışından ürün önermemeli.
- Ödeme ve teslim doğrulaması bağlanana kadar QR, sepet ve bakiye ekranları başarılı işlem bildirmemeli.

Tanılama son 30 hata kodunu yalnızca bellekte tutar. Uzak izleme kurulmamıştır.

## Sepet için iPhone kontrolleri

- Genel menüden aynı ürünü iki kez ekle. Sepette tek satır, iki adet ve tahmini toplam görünmeli.
- BeeBul’dan o üründen yalnızca bir adet bulunan açık bir otomat seç. İki adetlik satır stok uyarısıyla görünmeli ve toplama girmemeli. Adedi bire indirince satır tutarı toplama dönmeli ve artı düğmesi devre dışı kalmalı.
- Ürün başka bir otomatta tükenmişse o noktaya geçince uyarıyı kontrol et. İlk noktaya dönünce adet korunmalı.
- Test ortamında fiyatı değiştir. Ürün detayı ve sepet güncellenmeli. Firestore çevrimdışı önbelleğe geçtiğinde ekleme engellenmeli. Bağlantı gelince tekrar kontrol et.
- Sepet yalnızca bellekte tutulur. Ödeme öncesinde sunucuda fiyat ve stok doğrulaması ile rezervasyon gerekir. Mobil kontrol stok ayırmaz.
