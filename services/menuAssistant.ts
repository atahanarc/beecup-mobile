import { guideReply } from './guide.js';
// Reuse products already loaded by the menu. Chat text stays on this device.
type Product = { name: string; price?: string | number; cat?: string; desc?: string; kcal?: string | number; macros?: {protein:string | number} };
let menu: Product[] | null = null;

export function setAssistantMenu(rows: readonly unknown[] | null) {
  if (!rows) {
    menu = null;
    return;
  }
  menu = rows.flatMap(row => {
    if (!row || typeof row !== 'object') return [];
    const { name, cat, desc, price, kcal, macros } = row as Record<string, unknown>;
    const protein = (macros as {protein?:unknown} | null)?.protein;
    if (typeof name !== 'string' || !name.trim()) return [];
    return [{
      name: name.trim(),
      ...((typeof kcal === 'number' || typeof kcal === 'string') && {kcal}),
      ...((typeof protein === 'number' || typeof protein === 'string') && {macros:{protein}}),
      cat: cat === 'Wrapaaa' ? 'Wrap' : typeof cat === 'string' ? cat : '',
      desc: typeof desc === 'string' ? desc.trim() : '',
      price: typeof price === 'number' || typeof price === 'string' ? price : '',
    }];
  });
}

const normalize = (text: string | undefined) => String(text ?? '').toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const help = 'Bir ürün adı yazarsan menüdeki fiyatını ve açıklamasını gösterebilirim. Örneğin “Chicken & Rice” veya “Sezar Tavuk”.';
function label(p: Product) {
  const value = String(p.price ?? '').trim();
  return p.name + (/^\d+([.,]\d+)?$/.test(value) ? ' · ' + value + ' TL' : ' · Fiyat belirtilmemiş');
}

export function answer(question: string): string {
  const items = menu;
  const guided = guideReply(question, items);
  if (guided) return guided;
  const q = normalize(question);
  if (/alerj|allerj|gluten|laktoz|intolerans|guvenli mi|yiyebilir|capraz bulas/.test(q))
    return 'Menü açıklaması alerjenleri veya çapraz bulaşma riskini doğrulamaz. Ürün etiketini kontrol et ve gerekirse info@beecupco.com adresinden bilgi al.';
  if (/kalori|protein|makro|besin deger|karbonhidrat|kcal/.test(q))
    return 'Besin değerleri için ürün etiketini kontrol edebilirsin.';
  if (/stok|lokasyon|sube|nerede|otomat|konum|en yakin/.test(q))
    return 'Konum ve stok bilgisi için BeeBul bölümüne bakabilirsin.';
  if (/iletisim|e posta|mail|ulasabil/.test(q)) return 'Bize info@beecupco.com adresinden ulaşabilirsin.';
  if (!q || /^(selam|merhaba|hey|naber)$/.test(q)) return help;
  if (items?.length === 0) return 'Menü şu anda kullanılamıyor. Lütfen daha sonra tekrar dene.';
  if (!items?.length) return 'Menü henüz yüklenmedi. Menüyü açıp tekrar dener misin?';
  const words = new Set(q.split(' '));
  const matches = items.map(p => {
    const name = normalize(p.name);
    const tokens = name.split(' ').filter(t => t.length > 1 && t !== 've');
    const hits = tokens.filter(t => words.has(t)).length;
    const specific = tokens.some(t => words.has(t) && !['bowl', 'salata', 'wrap', 'sandvic'].includes(t));
    const exact = name && (' ' + q + ' ').includes(' ' + name + ' ');
    const category = normalize(p.cat);
    const byCategory = category && (words.has(category) || words.has(category + 'lar') || words.has(category + 'ler'));
    return { p, score: exact ? 100 + tokens.length : specific ? hits + 1 : byCategory ? 1 : 0 };
  });
  const best = Math.max(0, ...matches.map(m => m.score));
  if (!best) return help;
  const results = matches.filter(m => m.score === best).map(m => m.p);
  if (results.length > 1) return 'Eşleşen ürünler\n' + results.slice(0, 5).map(label).join('\n') +
    (results.length > 5 ? '\nDiğer seçenekler için menüye bakabilirsin.' : '');
  const p = results[0];
  return label(p) + '\n' + (p.desc || 'Menüde açıklama bulunmuyor.');
}
