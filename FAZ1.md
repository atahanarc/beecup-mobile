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
