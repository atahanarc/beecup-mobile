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
  const info = beeCupInfo(normalize(question));
  if (info) return info;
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

type Site={distanceVal?:number;distance?:string;address?:string;aliases?:string[];id:string; name:string; active:boolean; stock:Record<string,number>};
type Memory={budget?:string;pending?:boolean;site?:string; category?:string};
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

type Goal='protein'|'light'|'budget'|'meal'|'portable'|'drink';
function ranked(question:string,rows:Item[],goal:Goal,cat?:string) {
  const q=normalize(question);
  const amount=question.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:tl|lira|₺)/i) || q.match(/(?:en fazla|maksimum|butcem) (\d+)/);
  const limit=amount ? Number(amount[1].replace(',','.')) : Infinity;
  const strict=/\balti(nd[ae])?\b/.test(q);
  const ingredient=/\b(tavuk|kofte|falafel|hindi|nohut)(lu|li)?\b/.exec(q)?.[1];
  let list=rows.filter(p=>{
    const price=Number(p.price);
    if(!Number.isFinite(price) || (strict ? price>=limit : price>limit)) return false;
    const kind=mealType(p);
    if(cat && kind!==normalize(cat)) return false;
    const detail=normalize(p.name+' '+(p.desc||''));
    if(ingredient && !detail.includes(ingredient) && !(ingredient==='tavuk' && detail.includes('chicken'))) return false;
    if(!cat && goal==='drink') return kind==='icecek';
    if(!cat && goal==='portable') return ['wrap','sandvic','atistirmalik'].includes(kind);
    return cat || !['icecek','atistirmalik'].includes(kind);
  });
  if(!list.length) return 'Bu tercihlere uyan bir ürün bulamadım. Bütçeyi veya kategoriyi değiştirebilirsin.';
  const field=(p:Item)=>goal==='protein'?p.macros?.protein:goal==='light'?p.kcal:p.price;
  list=list.filter(p=>String(field(p)??'').trim() && Number.isFinite(Number(field(p))));
  if(!list.length) return 'Karşılaştırmak için yeterli besin bilgisi yok. Ürünün etiketini kontrol edebilirsin.';
  list.sort((a,b)=>(Number(field(a))-Number(field(b)))*(goal==='protein'?-1:1));
  const lead={protein:'Proteini yüksek seçenekler',light:'Kalorisi düşük seçenekler',budget:'En uygun fiyatlı seçenekler',
    meal:'Ana öğün için seçenekler',portable:'Yanına alabileceğin seçenekler',drink:'İçecek seçenekleri'};
  return lead[goal]+(amount?' · '+limit+' TL '+(strict?'altı':'bütçe'):'')+'\n'+list.slice(0,3).map(p=>label(p)+
    (goal==='protein'?' · '+field(p)+' g protein':goal==='light'?' · '+field(p)+' kcal':'')).join('\n');
}

function beeCupInfo(q:string) {
  if (/^(merhaba |selam )?(bee ?cup (nedir|ne ise yarar|ne yapiyor|nasil calisir)|siz kimsiniz|ne satiyorsunuz)$/.test(q))
    return 'BeeCup, kavanozda öğünler sunan bir otomat ağı. Menüde ürünleri ve fiyatları inceleyebilir, BeeBul’da noktaları görebilirsin.';
  if (/^(tesekkur\w*|sag ol|sagol|eyvallah)( ederim)?$/.test(q)) return 'Rica ederim! Afiyet olsun.';
  if (/^(sen kimsin|ne yapabilirsin|yardim|merhaba|selam)$/.test(q))
    return 'Ben BeeCup Asistan. Menüden seçim yapmana yardımcı olabilirim. “250 TL altı bir bowl öner” veya “En hafif wrap hangisi?” diye sorabilirsin.';
  if (/^(iletisim|destek|size nasil ulasabilirim|bee ?cup iletisim)$/.test(q))
    return 'Bize info@beecupco.com adresinden ulaşabilirsin.';
}

export function asksNearest(question:string) {
  return /\b(en yakin|yakinim|yakinda|cevrem|bana yakin|nearest)/.test(normalize(question));
}

export function venueReply(question:string,sites:Site[]|null,memory:Memory,goal?:Goal) {
  const q=normalize(question).replace(/\bforum(?:dayim|da|dan)\b/g,'forum');
  if(/alerj|allerj|gluten|laktoz|intolerans|capraz bulas|yiyebilir mi|guvenli mi|haric|olmasin|without|siz\b|suz\b/.test(q)) return answer(question);
  if(/hastali|diyabet|tansiyon|hamile|ilac|tedavi/.test(q)) return 'Sağlık konusunda öneri veremem. İçerik için ürün etiketini kontrol edebilirsin.';
  const info=beeCupInfo(q);
  if(info) return info;
  const words=q.split(' ');
  if(/\b(?:kac|nedir|ne kadar)\b.*(?:kalori|protein)|(?:kalori|protein).*\b(?:kac|nedir|ne kadar)\b|en az protein|dusuk protein|en yuksek kalori/.test(q)) goal=undefined;
  else if(/\d+\s*(?:kcal|kalori|g\b|gr\b|gram)|stok|kac tane|fiyat|icinde|var mi/.test(q)) goal=undefined;
  else if(/en ucuz|en uygun|en hesapli/.test(q)) goal='budget';
  else if(/protein/.test(q) && !/en az|dusuk|kac/.test(q)) goal='protein';
  else if(/hafif|dusuk kalori/.test(q)) goal='light';
  else if(/spordan|spor salon|antrenman/.test(q)) goal=goal||'protein';
  else if(/pratik|elde yiy/.test(q)) goal=goal||'portable';
  else if(/doyurucu|ne yesem|ne yiyebilirim/.test(q)) goal=goal||'meal';
  const key=words.find(w=>categories[w]);
  const exact=sites?.filter(s=>normalize(s.name)===q) || [];
  const matches=exact.length ? exact : sites?.filter(s=>siteKeys(s).some(n=>(' '+q+' ').includes(' '+n+' '))) || [];
  const named=matches.length || /\b(gsu|galatasaray|gloria|forum)\b/.test(q);
  const stockQuestion=/stok|kaldi|var mi|ne var|neler var|kac tane/.test(q);
  const unknownPlace=!matches.length && (named || /[a-zçğıöşü]['’](da|de|ta|te)\b/iu.test(question));
  if(matches.length>1 || unknownPlace) {
    memory.site=undefined;
    memory.category=undefined; memory.budget=undefined;
    memory.pending=true;
    if(!sites) return 'Dolap stoklarını doğrulayamadım. Biraz sonra tekrar dene.';
    if(matches.length>1) return 'Hangi noktayı kastediyorsun?\n'+matches.map(m=>m.name).join('\n');
    const gloria=sites.find(s=>normalize(s.name).startsWith('gloria'));
    if(/\bforum\b/.test(q) && gloria) return 'Forum adını kayıtlı bir noktayla eşleştiremedim. '+gloria.name+' için mi soruyorsun? Öyleyse adını yazabilirsin.';
    return 'Bu noktayı bulamadım. Başka bir dolap adı yazabilirsin.';
  }
  const nearest=!matches.length && asksNearest(question);
  if(nearest || matches.length) memory.pending=false;
  if(!sites && (nearest || named || stockQuestion || selection || memory.site)) return 'Dolap stoklarını doğrulayamadım. Biraz sonra tekrar dene.';
  if(memory.pending && !/genel menu|tum konumlar/.test(q)) return 'Hangi dolaba bakayım? Bir nokta adı yazabilirsin.';
  if(/genel menu|tum konumlar/.test(q)) {
    memory.site=undefined; memory.category=undefined; memory.budget=undefined; memory.pending=false;
    return 'Genel menü için ana sayfada konum seçimini kaldırabilirsin.';
  }
  // “En yakın otomatta wrap var mı?” checks that machine. “Yakınımda
  // wrap nerede var?” searches other open machines with matching stock.
  const searchStock=nearest && key && /ner(e|de)|hangi|bulabil|olan|bulunur/.test(q) && !/en yakin (otomat|dolap)(ta|da)\b/.test(q);
  const nearby=sites?.filter(s=>s.active && Number.isFinite(s.distanceVal)) ?? [];
  const filterWords=words.filter(w=>w.length>2 && !categories[w] && !['var','kac','tane','stok','hangi','icin','bir','olan','kalan','daha','urun'].includes(w)
    && catalogue?.some(p=>normalize(p.name).split(' ').includes(w)));
  const matchesName=(p:Item)=>filterWords.every(w=>normalize(p.name).split(' ').includes(w));
  if(searchStock && nearby.length && !catalogue?.length) return 'Menüyü doğrulayamadım. Biraz sonra tekrar dene.';
  const closest=nearby.filter(s=>!searchStock || catalogue?.some(p=>s.stock[p.id]>0 && mealType(p)===normalize(categories[key]) && matchesName(p)))
    .sort((a,b)=>a.distanceVal!-b.distanceVal!)[0];
  if(searchStock && nearby.length && !closest) {
    memory.site=undefined; memory.category=undefined; memory.budget=undefined;
    return 'Mesafesini hesaplayabildiğim açık otomatlarda bu ürün için stok görünmüyor.';
  }
  if(nearest && !closest) {
    memory.site=undefined;
    memory.pending=true;
    return 'En yakın açık dolabı belirleyemedim. Konum iznini kontrol et veya bir dolap adı yaz.';
  }
  const id=matches[0]?.id || (nearest ? closest?.id : memory.site || selection || closest?.id);
  const site=sites?.find(s=>s.id===id);
  const follow=/^(peki|ya |en ucuz|en uygun|en hesapli|proteini|en yuksek|en dusuk|kac tane|hangisi)/.test(q);
  const sameSite=!matches.length || memory.site===matches[0].id;
  const cat=key ? categories[key] : follow && sameSite ? memory.category : undefined;
  memory.category=cat;
  const budget=question.match(/\d+(?:[.,]\d{1,2})?\s*(?:tl|lira|₺)/i)?.[0];
  if(budget) memory.budget=budget+(/\balti(nd[ae])?\b/.test(q)?' altı':'');
  else if(!follow || matches.length) memory.budget=undefined;
  const request=budget || !memory.budget ? question : question+' '+memory.budget;
  if(!site) {
    if(id) return 'Seçili dolabı doğrulayamadım. BeeBul üzerinden yeniden seçebilirsin.';
    if(stockQuestion && sites && catalogue) {
      const items=catalogue.filter(p=>cat ? mealType(p)===normalize(cat) : words.some(w=>w.length>2 && normalize(p.name).split(' ').includes(w)));
      if(!items.length) return 'Hangi dolaba bakayım? BeeBul’daki adını yazabilirsin.';
      const found=sites.filter(s=>s.active && items.some(p=>s.stock[p.id]>0));
      return found.length ? 'Stok görünen noktalar\n'+found.map(s=>s.name).join('\n') : 'Açık dolaplarda eşleşen stok görünmüyor.';
    }
    if(goal && catalogue?.length) return 'Genel menü · Stok için dolap seç\n'+ranked(request,catalogue,goal,cat);
    return answer(question+(cat && !key ? ' '+cat : ''));
  }
  memory.site=site.id;
  const title=(searchStock?'Stok bulunan en yakın açık otomat · ':nearest?'En yakın açık otomat · ':'')+site.name+(site.distance?' · '+site.distance+' (kuş uçuşu)':'')+'\n';
  if(nearest && !key && !stockQuestion && !goal && !/menu|urun|fiyat|oner|tl|lira/.test(q))
    return title+(site.address || 'Yol tarifi için BeeBul’u açabilirsin.')+'\nBu dolaptaki ürünleri görmek için “Ne var?” yaz.';
  if(!site.active) return title+'Bu dolap şu an satışa kapalı.';
  if(!catalogue?.length) return title+'Menüyü doğrulayamadım. Ana sayfayı yenileyip tekrar dene.';
  const inStock=catalogue.filter(p=>site.stock[p.id]>0);
  if(!inStock.length) return title+'Şu anda stokta ürün görünmüyor.';
  let items=cat ? inStock.filter(p=>mealType(p)===normalize(cat)) : inStock;
  const specifics=filterWords;
  if(specifics.length && (stockQuestion || named || nearest)) items=items.filter(matchesName);
  if(!nearest && !cat && !specifics.length && /var mi/.test(q) && !/stok|urun|yemek|menu/.test(q))
    return title+'Hangi ürünü aradığını eşleştiremedim. Ürün adını veya kategorisini yazabilirsin.';
  if(!items.length) {
    const choices=[...new Set(inStock.map(p=>categories[mealType(p)] || p.cat).filter(Boolean))];
    return title+(cat || 'Aradığın ürün')+' stokta görünmüyor. Mevcut kategoriler: '+choices.join(', ')+'.';
  }
  if(goal) return title+ranked(request,items,goal,cat);
  const prompt=request.replace(/en yakın|en yakin|yakınım\S*|otomat\S*|dolap\S*/gi,'').replace(/stok\w*/gi,'')+(cat && !key ? ' '+cat : '');
  if(/ucuz|uygun|hesapli|protein|kalori|kcal|\d+\s*(tl|lira)|oner|icerik|icinde|fiyat/.test(q))
    return title+answer(prompt,items);
  if(!nearest && !named && !cat && !stockQuestion && !follow && !/menu|dolap/.test(q)) return title+answer(question,inStock);
  return title+items.slice(0,6).map(p=>label(p)+' · '+site.stock[p.id]+' adet').join('\n')+
    (items.length>6 ? '\nDiğer ürünler için bir kategori yaz.' : '');
}
