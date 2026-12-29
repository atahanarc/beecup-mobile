import { guideReply, mealType } from './guide.js';
// Reuse products already loaded by the menu. Chat text stays on this device.
type Product = { name: string; price?: string | number; cat?: string; desc?: string; kcal?: string | number; macros?: {protein:string | number} };
let menu: Product[] | null = null;

type Item = Product & {id:string};
let catalogue:Item[] | null=null;
let selection:string|undefined;
export function setAssistantMenu(rows: readonly unknown[] | null,all:Item[]|null=null,id?:string) {
  catalogue=all; selection=id;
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

export function answer(question: string, items:Product[]|null=menu): string {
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

type Site={address?:string;aliases?:string[];id:string; name:string; active:boolean; stock:Record<string,number>};
type Memory={pending?:boolean;site?:string; category?:string};
const categories:Record<string,string>={wrap:'Wrap',durum:'Wrap',salata:'Salata',bowl:'Bowl',sandvic:'Sandviç',icecek:'İçecek',atistirmalik:'Atıştırmalık'};
function siteKeys(site:Site) {
  const n=normalize(site.name);
  const keys=[n,...(site.aliases||[]).map(normalize)];
  const address=normalize(site.address);
  if(/\bforum\b/.test(n) || /\bforum istanbul\b/.test(address)) keys.push('forum','forum istanbul');
  if(/\bforum istanbul\b/.test(n+' '+address)) keys.push('forum istanbul avm');
  if(/galatasaray|\bgsu\b/.test(n)) keys.push('galatasaray','gsu');
  if(/gloria/.test(n)) keys.push('gloria','gloria jean');
  return keys.filter(Boolean);
}

export function venueReply(question:string,sites:Site[]|null,memory:Memory) {
  const q=normalize(question).replace(/\bforum(?:da|dan)\b/g,'forum');
  if(/alerj|allerj|gluten|laktoz|intolerans|capraz bulas|yiyebilir|guvenli mi|haric|olmasin|without|siz\b|suz\b/.test(q)) return answer(question);
  const words=q.split(' ');
  const key=words.find(w=>categories[w]);
  const exact=sites?.filter(s=>normalize(s.name)===q) || [];
  const matches=exact.length ? exact : sites?.filter(s=>siteKeys(s).some(n=>(' '+q+' ').includes(' '+n+' '))) || [];
  const named=matches.length || /\b(gsu|galatasaray|gloria|forum)\b/.test(q);
  const stockQuestion=/stok|kaldi|var mi|ne var|neler var|kac tane/.test(q);
  const unknownPlace=!matches.length && (named || /[a-zçğıöşü]['’](da|de|ta|te)\b/iu.test(question));
  if(matches.length>1 || unknownPlace) {
    memory.site=undefined;
    memory.category=undefined;
    memory.pending=true;
    if(!sites) return 'Dolap stoklarını doğrulayamadım. Biraz sonra tekrar dene.';
    if(matches.length>1) return 'Hangi noktayı kastediyorsun?\n'+matches.map(m=>m.name).join('\n');
    const gloria=sites.find(s=>normalize(s.name).startsWith('gloria'));
    if(/\bforum\b/.test(q) && gloria) return 'Forum adını kayıtlı bir noktayla eşleştiremedim. '+gloria.name+' için mi soruyorsun? Öyleyse aşağıdan adını seçebilirsin.';
    return 'Bu noktayı bulamadım. Aşağıdan bir dolap seçebilirsin.';
  }
  if(matches.length) memory.pending=false;
  if(!sites && (named || stockQuestion || selection || memory.site)) return 'Dolap stoklarını doğrulayamadım. Biraz sonra tekrar dene.';
  if(memory.pending && !/genel menu|tum konumlar/.test(q)) return 'Hangi dolaba bakayım? Aşağıdaki noktalardan birini seçebilirsin.';
  if(/genel menu|tum konumlar/.test(q)) {
    memory.site=undefined; memory.category=undefined; memory.pending=false;
    return 'Genel menü için ana sayfada konum seçimini kaldırabilirsin.';
  }
  const id=matches[0]?.id || memory.site || selection;
  const site=sites?.find(s=>s.id===id);
  const follow=/^(peki|ya |en ucuz|en uygun|en hesapli|proteini|en yuksek|en dusuk|kac tane|hangisi)/.test(q);
  const cat=key ? categories[key] : follow ? memory.category : undefined;
  memory.category=cat;
  if(!site) {
    if(id) return 'Seçili dolabı doğrulayamadım. BeeBul üzerinden yeniden seçebilirsin.';
    if(stockQuestion && sites && catalogue) {
      const items=catalogue.filter(p=>cat ? mealType(p)===normalize(cat) : words.some(w=>w.length>2 && normalize(p.name).split(' ').includes(w)));
      if(!items.length) return 'Hangi dolaba bakayım? BeeBul’daki adını yazabilirsin.';
      const found=sites.filter(s=>s.active && items.some(p=>s.stock[p.id]>0));
      return found.length ? 'Stok görünen noktalar\n'+found.map(s=>s.name).join('\n') : 'Açık dolaplarda eşleşen stok görünmüyor.';
    }
    return answer(question+(cat && !key ? ' '+cat : ''));
  }
  memory.site=site.id;
  const title=site.name+'\n';
  if(!site.active) return title+'Bu dolap şu an satışa kapalı.';
  if(!catalogue?.length) return title+'Menüyü doğrulayamadım. Ana sayfayı yenileyip tekrar dene.';
  const inStock=catalogue.filter(p=>site.stock[p.id]>0);
  if(!inStock.length) return title+'Şu anda stokta ürün görünmüyor.';
  let items=cat ? inStock.filter(p=>mealType(p)===normalize(cat)) : inStock;
  const specifics=words.filter(w=>w.length>2 && !categories[w] && !['var','kac','tane','stok','hangi','icin','bir','olan','kalan','daha','urun'].includes(w)
    && catalogue!.some(p=>normalize(p.name).split(' ').includes(w)));
  if(specifics.length && (stockQuestion || named)) items=items.filter(p=>specifics.every(w=>normalize(p.name).split(' ').includes(w)));
  if(!cat && !specifics.length && /var mi/.test(q) && !/stok|urun|yemek|menu/.test(q))
    return title+'Hangi ürünü aradığını eşleştiremedim. Ürün adını veya kategorisini yazabilirsin.';
  if(!items.length) {
    const choices=[...new Set(inStock.map(p=>categories[mealType(p)] || p.cat).filter(Boolean))];
    return title+(cat || 'Aradığın ürün')+' stokta görünmüyor. Mevcut kategoriler: '+choices.join(', ')+'.';
  }
  const prompt=question.replace(/stok\w*/gi,'')+(cat && !key ? ' '+cat : '');
  if(/ucuz|uygun|hesapli|protein|kalori|kcal|\d+\s*(tl|lira)|oner|icerik|icinde|fiyat/.test(q))
    return title+answer(prompt,items);
  if(!named && !cat && !stockQuestion && !follow && !/menu|dolap/.test(q)) return title+answer(question,inStock);
  return title+items.slice(0,6).map(p=>label(p)+' · '+site.stock[p.id]+' adet').join('\n')+
    (items.length>6 ? '\nDiğer ürünler için bir kategori yaz.' : '');
}
