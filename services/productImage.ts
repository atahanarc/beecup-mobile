import {legacyMedia} from './legacyMedia.js';
const files = new Map<string,string>(legacyMedia as [string,string][]);

const origin = 'https://www.beecupco.com';
export function resolveImageUrl(src?: string): string {
  if (!src) return '';
  const filename = src.split(/[?#]/)[0].split(/\/|%2F/i).pop() || '';
  const upload = filename.match(/^(\d{13})_(?:packaged|plated)_/);
  const id = upload?.[1] || filename;
  const local = files.get(id);
  if (local === '') return '';
  if (local) return origin + '/yemekler/' + encodeURIComponent(local);
  if (src.startsWith('https://firebasestorage.googleapis.com/')) {
    return src.replace('/o/products/', '/o/products%2F');
  }
  if (/^https:\/\//i.test(src)) return src;
  const relative = src.replace(/^\/+/, '');
  if (!relative.startsWith('yemekler/')) return '';
  try {
    return origin + '/yemekler/' + encodeURIComponent(decodeURIComponent(relative.slice(9)));
  } catch { return ''; }
}
