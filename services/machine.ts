// Public location identifier only. Never use a printed label as proof of payment or presence.
const validId = (id:string) => /^[a-zA-Z0-9_-]{1,128}$/.test(id) && !/^__.*__$/.test(id);
const prefix='BEECUP:1:';
export function encodeMachine(id:string) {
  if (!validId(id)) throw Error('Geçersiz otomat kimliği');
  return prefix+id;
}
export function decodeMachine(data:string) {
  const id=data.slice(prefix.length);
  return data.startsWith(prefix) && validId(id) ? id : null;
}
export function resolveMachine(id:string, row:Record<string,unknown>|undefined, confirmed:boolean) {
  if (!confirmed) return {error:'Güncel otomat bilgisi alınamadı. Bağlantını kontrol et.'};
  if (!row || !validId(id)) return {error:'Bu kodla eşleşen bir BeeCup otomatı bulunamadı.'};
  if (row.status==='maintenance') return {error:'Bu otomat bakımda. BeeBul’dan başka bir nokta seçebilirsin.'};
  if (row.status!=='active') return {error:'Bu otomat şu anda satışa kapalı.'};
  if (typeof row.name!=='string' || !row.name.trim()) return {error:'Otomat adı doğrulanamadı.'};
  const address=[row.address,row.district].filter(t=>typeof t==='string' && t.trim()).join(' · ');
  return {machine:{id,name:row.name.trim(),address}};
}
