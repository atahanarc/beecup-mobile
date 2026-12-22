// Common offline intent handling. Only published catalogue values are displayed.
const plain = value => String(value ?? '').toLocaleLowerCase('tr-TR').replace(/ı/g,'i')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const number = v => {
  const m = String(v ?? '').trim().match(/^(\d+(?:[,.]\d+)?)\s*(?:₺|TL|kcal|g|gr)?$/i);
  return m ? Number(m[1].replace(',','.')) : null;
};
const price = v => number(v)?.toLocaleString('tr-TR',{maximumFractionDigits:2}) + ' TL';
const aliases = [
  [/\b(salata\w*|salads?)\b/,'salata'], [/\b(bowls?|kaseler)\b/,'bowl'],
  [/\b(wrap\w*|durum\w*)\b/,'wrap'], [/\b(sandvic\w*|sandwich\w*)\b/,'sandvic'], [/\b(icecek\w*|drinks?|beverages?)\b/,'icecek'],
  [/\b(atistirmalik\w*|snacks?)\b/,'atistirmalik']
];
const ingredients = [
  [/\b(tavuk|tavuklu|chicken)\b/,/\b(tavuk(?!suz)\w*|chicken)\b/],
  [/\b(hindi|hindili|turkey)\b/,/\b(hindi(?!siz)\w*|turkey)\b/],
  [/\b(falafel|falafelli)\b/,/\bfalafel(?!siz)\w*\b/],
  [/\b(kofte|kofteli|meatballs?)\b/,/\b(kofte(?!siz)\w*|meatballs?)\b/],
  [/\b(nohut|nohutlu|chickpeas?)\b/,/\b(nohut(?!suz)\w*|chickpeas?)\b/]
];

// The catalogue groups sandwiches and wraps together. Explicit product type wins.
export function mealType(row) {
  const category = plain(row.cat);
  if (category !== 'wrap' && category !== 'wrapaaa') return category;
  const name = plain(row.name);
  if (/\b(wrap|durum)\b/.test(name)) return 'wrap';
  if (/\b(sandvic|sandwich|club|baget|baguette|tost|panini)\b/.test(name)) return 'sandvic';
  const description = plain(row.desc);
  if (/\b(lavas|tortilla)\b/.test(description)) return 'wrap';
  return /\b(ekmek|baget|sandvic)\w*\b/.test(description) ? 'sandvic' : 'wrap';
}

export function guideReply(input, rows) {
  const raw = String(input ?? '').trim().slice(0,300);
  const q = plain(raw);
  const en = /\b(hi|hello|please|under|show|most|least|less|cheap\w*|which|whats|what|how|price|more|recommend\w*|where|drinks?|salads?|calories|directions|allerg\w*|available|nearest)\b/.test(q);
  if (/\b(allerg\w*|celiac|lactose|gluten)\b/.test(q) && en)
    return 'Please check the product label for allergens and cross-contact, or contact info@beecupco.com.';
  if (/tavuksuz|hindisiz|etsiz|nohutsuz|koftesiz|alerj|allerj|gluten|laktoz|intolerans|guvenli mi|yiyebilir|capraz bulas|haric|olmasin|\bwithout\b/.test(q))
    return en ? 'Please check the product label for ingredient exclusions.' : 'İçerik ve alerjenler için lütfen ürün etiketini kontrol et. Çapraz bulaşma riskini menüden doğrulayamam.';
  if (/stok|lokasyon|sube|nerede|otomat|konum|en yakin|nearest|location|where|directions|available/.test(q))
    return en ? 'Open BeeBul to see locations and directions.' : 'Konumları ve yol tarifini BeeBul bölümünde bulabilirsin.';
  if (/^hi$|^hello$/.test(q)) return 'Hello! Try “Chicken bowls under 300 TL” or “Cheapest wrap”.';
  const amount = raw.toLowerCase().match(/(?:^|\s)(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:tl\b|lira\b|₺|try\b)|(?:under|up to|en fazla|maksimum|₺)\s*(\d{1,5}(?:[.,]\d{1,2})?)/iu);
  const cap = amount ? number(amount[1] || amount[2]) : null;
  const strict = /\b(alt[ıi]|altinda|alti|under|less than|dusuk)\b/.test(q);
  const cheapest = /en ucuz|hesapli|en uygun|cheap|lowest price/.test(q);
  const nutrition = /protein|kcal|kalori|calories/.test(q);
  if (nutrition && /\d+\s*(?:kcal|kalori|g\b|gr\b|gram|calories)/.test(q))
    return en ? 'Check the label for exact nutrition limits.' : 'Besin miktarı sınırı için ürün etiketini kontrol et.';
  const filter = aliases.find(([rule])=>rule.test(q))?.[1];
  const ingredient = ingredients.find(([rule])=>rule.test(q))?.[1];
  const suggest = /oner|recommend|ne yesem|ne yiyebilirim/.test(q);
  if (!en && cap == null && !cheapest && !suggest && !nutrition &&
    !(ingredient && /tavuklu|hindili|kofteli|falafelli|nohutlu|hangi|neler var/.test(q) && !/icinde|icerik|kac tl/.test(q))) return null;
  if (!rows?.length) return en ? 'Open the menu to load the products.' : null;
  // Avoid interpreting a specific product's name as a generic ingredient query.
  const exact = rows.filter(row => {
    const name = plain(row.name);
    return name && (' '+q+' ').includes(' '+name+' ');
  }).sort((a,b)=>b.name.length-a.name.length);
  if (exact.length && !nutrition && !en && cap==null && !cheapest && !suggest) return null;
  const candidates = exact.length ? exact.filter(row => plain(row.name).length === plain(exact[0].name).length) : rows;
  let list = candidates.filter(row => {
    const cost=number(row.price);
    return (!filter || filter===mealType(row) || plain(row.name).includes(filter))
      && (!ingredient || ingredient.test(plain(row.name+' '+(row.desc||''))))
      && (cap==null || (cost!=null && (strict ? cost<cap : cost<=cap)));
  });
  if (nutrition) {
    const protein = q.includes('protein');
    const field = row => number(protein ? row.macros?.protein : row.kcal);
    list = list.filter(row=>field(row)!=null);
    if (!list.length) return en ? 'No matching nutrition data. Please check the product label.' : 'Bu seçim için kayıtlı besin değeri yok. Ürün etiketini kontrol et.';
    const high = /en yuksek|en fazla|highest|most/.test(q) || (protein && !/en az|dusuk|lowest|least/.test(q));
    list.sort((a,b)=>(high ? -1 : 1)*(field(a)-field(b)));
    return (en ? 'Menu values' : 'Menüdeki değerler')+'\n'+list.slice(0,4).map(row=>row.name+' · '+field(row)+(protein?' g protein':' kcal')).join('\n');
  }
  if (!filter && !ingredient && !exact.length && !cheapest && !suggest && cap==null)
    return en ? 'Try a product name, a category or “Under 250 TL”.' : null;
  list = list.filter(row=>number(row.price)!=null).sort((a,b)=>number(a.price)-number(b.price));
  if (!cheapest && !filter && !ingredient && !exact.length && (cap!=null || suggest)) {
    const meals = list.filter(row=>['bowl','salata','wrap','sandvic'].includes(mealType(row)));
    if (meals.length) list = meals;
  }
  if (!list.length) return en ? 'No priced items match. Try another category or budget.' : 'Bu seçime uyan fiyatlı ürün bulamadım. Başka bir kategori veya bütçe deneyebilirsin.';
  return (en ? 'From the menu' : 'Menüden seçenekler')+'\n'+list.slice(0,cheapest ? 1 : 4).map(row=>row.name+' · '+price(row.price)).join('\n');
}
