import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, setAssistantMenu } from '../services/menuAssistant.ts';

const menu = [
  { name: 'Chicken & Rice "Sarı" Bowl', cat: 'Bowl', price: 257, desc: 'Izgara tavuk, Basmati pirinç' },
  { name: 'Falafel Bowl', cat: 'Bowl', price: 180 },
  { name: 'Sıkma Nar', cat: 'İçecek', price: '90' },
  { name: 'Su', cat: 'İçecek' }
];
for (const [question, pattern] of [
  ['Chicken & Rice bowl kaç TL ve içinde neler var?', /257 TL\nIzgara tavuk/],
  ['CHICKEN RICE', /257 TL/], ['sikma nar', /90 TL/],
  ['bowl', /257 TL[\s\S]*180 TL/], ['İçecekler', /Sıkma Nar/],
  ['Su', /Fiyat belirtilmemiş/], ['Falafel', /açıklama bulunmuyor/],
  ['Alerjim var', /alerjen/], ['Chicken protein', /etiket/],
  ['Stok var mı', /BeeBul/], ['Bilinmeyen', /ürün adı/]
]) test(question, () => { setAssistantMenu(menu); assert.match(answer(question), pattern); });


test('empty and loading menus', () => {
  setAssistantMenu(null);
  assert.match(answer('Su'), /henüz/);
  setAssistantMenu([]);
  assert.match(answer('Su'), /kullanılamıyor/);
});

test('only public fields, missing rows and a legacy category', () => {
  const row = { name: 'Hindi Füme', cat: 'Wrapaaa', price: '179,50', internal: 'not-shown' };
  setAssistantMenu([null, {}, row]);
  row.price = '1';
  assert.match(answer('wrap'), /Hindi Füme · 179,50 TL/);
  assert.doesNotMatch(answer('Hindi'), /not-shown/);
});

test('the assistant has no remote model or client credential', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const file of ['../app/ai-chat.tsx', '../services/menuAssistant.ts']) {
    const code = await readFile(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /\bfetch\s*\(|googleapis\.com|process\.env|google\/generative-ai|\baxios\b/);
  }
});
