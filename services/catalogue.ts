type Row = Record<string,unknown>;
const text = (v:unknown) => typeof v === 'string' ? v.trim() : '';
function decimal(value:unknown) {
  const s = typeof value === 'number' ? String(value) : text(value);
  return /^\d+(?:[.,]\d{1,2})?$/.test(s) ? Number(s.replace(',','.')) : NaN;
}
export function productFromPanel(id:string, row:Row) {
  const name = text(row.name);
  const price = decimal(row.price);
  const category = text(row.cat) || text(row.category);
  if (row.active===false || !id || !name || !Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(Math.round(price*100))) return null;
  const kcal = decimal(row.kcal);
  const protein = decimal((row.macros as Row | undefined)?.protein);
  return {
    id, name, price, cat: category === 'Wrapaaa' ? 'Wrap' : category || 'Diğer',
    isPopular: row.isPopular === true,
    kcal: Number.isFinite(kcal) ? String(kcal) : '',
    macros: Number.isFinite(protein) ? {protein} : undefined,
    desc: text(row.desc), ingredients: Array.isArray(row.ingredients)
      ? row.ingredients.map(text).filter(Boolean).join(', ') : text(row.ingredients),
    imgPackaged: text(row.imgPackaged), imgPlated: text(row.imgPlated),
    tags: Array.isArray(row.tags) ? row.tags.map(text).filter(Boolean) : []
  };
}
export type Product = NonNullable<ReturnType<typeof productFromPanel>>;
function reservations(row?:Row):{id:string;quantity:number;until:number}[] {
  if (!Array.isArray(row?.reservedStock)) return [];
  return row.reservedStock.filter(h=>typeof h?.id==='string' &&
    Number.isSafeInteger(h.quantity) && h.quantity>0 && Number.isSafeInteger(h.until) && h.until>=0);
}
export function saleInventory(row?:Row,now=Date.now()):Record<string,number> {
  const stock = row?.inventory;
  if (row?.status !== 'active' || !stock || typeof stock !== 'object' || Array.isArray(stock)) return {};
  const held=new Map<string,number>();
  for(const {id,quantity,until} of reservations(row)) {
    // Paid items stay reserved until delivery or release by the server.
    if(until===0 || until>now) held.set(id,(held.get(id) ?? 0)+quantity);
  }
  return Object.fromEntries(Object.entries(stock).flatMap(([id,value])=>{
    const qty = typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value.trim())) ? Number(value) : NaN;
    const available=qty-(held.get(id) ?? 0);
    return Number.isSafeInteger(qty) && available>0 ? [[id,available]] : [];
  }));
}
// Recompute when a reservation expires even without a Firestore write.
export function watchSaleInventory(row:Row|undefined,emit:(items:Record<string,number>)=>void) {
  let timer:ReturnType<typeof setTimeout>|undefined;
  const refresh=()=>{
    const now=Date.now();
    emit(saleInventory(row,now));
    let next=Infinity;
    for(const {until} of reservations(row)) if(until>now && until<next) next=until;
    if(next!==Infinity) timer=setTimeout(refresh,Math.min(next-now,2147483647));
  };
  refresh();
  return ()=>clearTimeout(timer);
}
export function filterMenu(items:Product[], category:string, query:string) {
  const lower = (s:string)=>s.toLocaleLowerCase('tr-TR');
  const q = lower(query.trim());
  return items.filter(p=>q ? [p.name,p.cat,...p.tags].some(v=>lower(v).includes(q))
    : category==='Tümü' || (category==='Çok Sevilenler' ? p.isPopular : p.cat===category));
}
