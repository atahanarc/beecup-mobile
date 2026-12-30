# BeeCup Faz 2 doğrulaması

## Ortam

Mobil proje için FAZ1.md içindeki Firebase ayarlarını ve EXPO_PUBLIC_ACCOUNT_ORIGIN değerini yerel ortamda tanımlayın. Hesap servisinin desteklediği adresler https://beecupco.com ve https://www.beecupco.com. Sunucunun /api/promos yolunda aynı Firebase projesi ve güncel üyelik kodu çalışmalı. Yönetici anahtarları mobil uygulamaya girilmez.

Node 24 ile npm run config:check, npm test ve npx tsc --noEmit çalıştırın. Web deposunda node --test tests/*.test.mjs ve npm run build kullanın. Üyelik ve kampanya kurallarını security altında demo-beecup Firestore emülatöründe sınayın.

## İşleyiş

- Filiz kayıtla başlar. Çiçek 5, Petek 15 teslim edilmiş ücretli sipariş ister. Harcanan yıldızlar seviyeyi düşürmez. Seviyeler için otomatik ek yıldız dağıtılmaz.
- Panelde yeni kampanya oluştururken minimum seviye belirlenir. Etkinleştirme ve mobil ana sayfada gösterme ayrı seçeneklerdir.
- Sana özel listesi cihazdaki favorileri, son 20 siparişte teslim alınan ürünleri ve aynı kategorileri sırasıyla değerlendirir. Seçili otomat stokları dışında kalanları eler.
- Doğum günü ve kampanya hatırlatmaları cihaz ve hesap başına ayrı, başlangıçta kapalıdır. Ana sayfa öndeyken kontrol edilir. Uygulama kapalıyken uzaktan bildirim gönderilmez.

## Fiziksel cihaz kabul listesi

Aşağıdaki adımları iPhone ve Android üzerinde doğrulayın. Gerçek bakiye yüklemeyin. Ödül işlemlerini yalnızca izole test verileriyle sınayın.

- [ ] Misafir, doğrulanmamış hesap ve doğrulanmış hesap arasında geçişte eski bakiye, öneri ve favori gösterilmez.
- [ ] Yeni üyede 5 yıldız görünür. İlk 400 TL test yüklemesinde 10 yıldız bir kez eklenir. 15 yıldızla stoktaki herhangi bir ürün seçilebilir.
- [ ] Davet her iki hesaba bir kez 5 yıldız kazandırır. Kod tekrarında bakiye değişmez.
- [ ] Farklı otomata geçince arama ve kategori sıfırlanır. Tükenen ürün önerilerden çıkar.
- [ ] Sipariş tekrarında yeni fiyat görünür. Eksik stokta mevcut sepet değişmez.
- [ ] Seviyeye özel kampanyayı uygun hesap görür. Diğer hesap kodu elle girse de ödülü alamaz.
- [ ] İzin reddi, izin açma, uygulamanın öne gelmesi, hesap değiştirme ve bildirim kapatma denenir. Aynı kampanya ve yıllık doğum günü hatırlatması tekrarlanmaz.
- [ ] Küçük ekranda ve büyük yazı boyutunda petek, kart, sekme ve butonlar okunur.
