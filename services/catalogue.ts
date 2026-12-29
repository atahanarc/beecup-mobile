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
  if (!id || !name || !Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(Math.round(price*100))) return null;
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
export function saleInventory(row?:Row):Record<string,number> {
  const stock = row?.inventory;
  if (row?.status !== 'active' || !stock || typeof stock !== 'object' || Array.isArray(stock)) return {};
  return Object.fromEntries(Object.entries(stock).flatMap(([id,value])=>{
    const qty = typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value.trim())) ? Number(value) : NaN;
    return Number.isSafeInteger(qty) && qty>0 ? [[id,qty]] : [];
  }));
}
export function filterMenu(items:Product[], category:string, query:string) {
  const lower = (s:string)=>s.toLocaleLowerCase('tr-TR');
  const q = lower(query.trim());
  return items.filter(p=>q ? [p.name,p.cat,...p.tags].some(v=>lower(v).includes(q))
    : category==='Tümü' || (category==='Çok Sevilenler' ? p.isPopular : p.cat===category));
}
