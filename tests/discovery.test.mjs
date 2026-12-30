import test from 'node:test';
import assert from 'node:assert/strict';
import {suggest,alertKey,unseen} from '../services/discovery.ts';

const products=['Bowl','Bowl','Wrap','Salata','İçecek'].map((cat,id)=>({id:String(id),cat}));
test('personal suggestions prioritize favorites, delivery, then similar meals in stock',()=>{
  assert.deepEqual(suggest(products,products,['2'],['0']).map(p=>p.id),['2','0','1']);
  assert.deepEqual(suggest(products,products.slice(1),[],['0']).map(p=>p.id),['1']);
  assert.deepEqual(suggest(products,products,[],[]),[]);
  assert.deepEqual(suggest(products,[],['0'],['1']),[]);
});
test('alerts are account scoped, skip seen and expired campaigns',()=>{
  assert.notEqual(alertKey('a','birthday'),alertKey('b','birthday'));
  assert.notEqual(alertKey('a','birthday'),alertKey('a','offers'));
  assert.deepEqual(unseen([{code:'old',end:100},{code:'new',end:101},{code:'seen',end:110}],['seen'],100),['new']);
});
