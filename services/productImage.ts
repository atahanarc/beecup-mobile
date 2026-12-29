// Match only broken legacy uploads. New admin uploads have distinct timestamps.
const files = new Map([
  ['1767364346212', 'tavukpilavsarıPaket.jpg'],
  ['1767364357048', 'tavuk pilav sarı Tabak.jpg'],
  ['1767362158775', 'Crispy Schnitzel Paket.jpg'],
  ['1767362163992', 'Crispy Schnitzel tabak.jpg'],
  ['1767362444449', 'Pesto Penne & Mozzarella Paket.jpg'],
  ['1767362452931', 'Pesto Penne & Mozzarella Tabak.jpg'],
  ['1767364439779', 'Köfte & Piyaz Bowl Paket.jpg'],
  ['1767364447667', 'Köfte & Piyaz Bowl Tabak.jpg'],
  ['1767363275708', 'Green Veggie Pasta Paket.jpg'],
  ['1767363283556', 'Green Veggie Pasta Tabak.jpg'],
  ['1767363307455', 'Falafel & Humus Bowl Paket.jpg'],
  ['1767363313590', 'Falafel & Humus Bowl Tabak.jpg'],
  ['1767363086986', 'ege.jpg'],
  ['1767363092344', 'Ege Usulü Tabak.jpg'],
  ['1767363341336', 'Sezar Tavuk Paket.jpg'],
  ['1767363351929', 'Sezar Tavuk Tabak.jpg'],
  ['1767363376095', 'Maş Fasulyesi Paket.jpg'],
  ['1767363384121', 'Maş Fasulyesi Tabak.jpg'],
  ['1767363404319', 'Çıtır Nohutlu Paket.jpg'],
  ['1767363409290', 'Çıtır Nohutlu Tabak.jpg'],
  ['1767363433992', 'Hindi Labne Wrap Paket.jpg'],
  ['1767363444404', 'Hindi Labne Wrap Tabak.jpg'],
  ['1767363471379', 'falafel humus wrap paket.jpg'],
  ['1767363477594', 'falafel humus wrap tabak.jpg'],
  ['1767363510328', 'Schintzel Wrap Paket.jpg'],
  ['1767363519172', 'Schnitzel Wrap Tabak.jpg'],
  ['417_picture_1671453555.jpg', 'club.webp'],
  ['kurucacik.jpg', 'cacik.webp'],
  ['erikli-su-cam-sise-750ml-6li-su-soda-erikli-52362-21-O.webp', 'su.webp'],
]);


const origin = 'https://www.beecupco.com';
export function resolveImageUrl(src?: string): string {
  if (!src) return '';
  const filename = src.split(/[?#]/)[0].split(/\/|%2F/i).pop() || '';
  const upload = filename.match(/^(\d{13})_(?:packaged|plated)_/);
  const id = upload?.[1] || filename;
  // Both legacy Caesar wrap links reference the schnitzel wrap.
  if (id === '1767363597316' || id === '1767363608090') return '';
  const local = files.get(id);
  if (local) return origin + '/yemekler/' + encodeURIComponent(local);
  if (src.startsWith('https://firebasestorage.googleapis.com/')) {
    return src.replace('/o/products/', '/o/products%2F');
  }
  if (/^https?:\/\//i.test(src)) return src;
  return origin + '/' + src.replace(/^\/+/, '');
}
