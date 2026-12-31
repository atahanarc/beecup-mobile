export const days=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
export function access(row:Record<string,unknown>,now=Date.now()){
  const local=new Date(now+10800000);
  const schedule=days.map((_,i)=>row.alwaysOpen===true?'24 saat':String(row['day'+i]||''));
  const hours=schedule[local.getUTCDay()];
  const time=local.toISOString().slice(11,16);
  const open=row.status==='active' && (hours==='24 saat'||(/^\d\d:\d\d-\d\d:\d\d$/.test(hours)&&time>=hours.slice(0,5)&&time<hours.slice(6)));
  const label=row.status!=='active'?(row.status==='maintenance'?'Bakımda':'Kapalı'):open?'Açık · '+hours:!hours?'Saat bilgisi yok':hours==='Kapalı'?hours:'Kapalı · '+hours;
  return {open,schedule,label};
}
