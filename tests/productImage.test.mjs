import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveImageUrl as resolve} from '../services/productImage.ts';

test('legacy package and plate use separate BeeCup assets after router decoding',()=>{
  const base = 'https://firebasestorage.googleapis.com/v0/b/beecup-5ad27.firebasestorage.app/o/products';
  const origin = 'https://www.beecupco.com/yemekler/';
  assert.equal(resolve(base+'%2F1767364346212_packaged_a.jpg?alt=media'),origin+encodeURIComponent('tavukpilavsarıPaket.jpg'));
  assert.equal(resolve(base+'/1767364357048_plated_a.jpg'),origin+encodeURIComponent('tavuk pilav sarı Tabak.jpg'));
  assert.equal(resolve(base+'/1767363597316_packaged_a.jpg'),'');
  const fresh = base+'%2F1999999999999_packaged_a.jpg?alt=media';
  assert.equal(resolve(fresh),fresh);
  assert.equal(resolve(fresh.replace('%2F','/')),fresh);
  assert.equal(resolve(resolve('kurucacik.jpg')),origin+'cacik.webp');
  assert.equal(resolve(undefined),'');
});
