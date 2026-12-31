import test from 'node:test';
import assert from 'node:assert/strict';
import {productFromPanel, saleInventory, watchSaleInventory, filterMenu} from '../services/catalogue.ts';
import {recordFailure, recentFailures} from '../services/diagnostics.ts';
import {resolveImageUrl} from '../services/productImage.ts';
import config from '../services/firebaseConfig.js';
test('reject mixed Firebase projects and incomplete configuration',()=>{
  const v = {API_KEY:'example', AUTH_DOMAIN:'abc.firebaseapp.com',PROJECT_ID:'abc',
    STORAGE_BUCKET:'abc.firebasestorage.app',MESSAGING_SENDER_ID:'12',APP_ID:'1:12:web:abc'};
  assert.deepEqual(config.inspect(v),[]);
  assert.deepEqual(config.inspect({...v,API_KEY:''}),['API_KEY']);
  assert.deepEqual(config.inspect({...v,PROJECT_ID:'other'}),['AUTH_DOMAIN','STORAGE_BUCKET']);
  assert.deepEqual(config.inspect({...v,MESSAGING_SENDER_ID:'456'}),['APP_ID']);
});
test('normalize menu records without generating prices or nutrition values',()=>{
  const p = productFromPanel('p',{name:'Izgara',price:'12,50',cat:'Wrapaaa',id:'old'});
  assert.equal(p.id,'p');
  assert.equal(p.price,12.5);
  assert.equal(p.kcal,'');
  assert.deepEqual(filterMenu([p],'Wrap',''),[p]);
  assert.deepEqual(filterMenu([p],'Tümü',''),[p]);
  assert.deepEqual(filterMenu([p],'Tümü','ızgara'),[p]);
  for(const price of [0,-1,'',true,1.234,Infinity]) assert.equal(productFromPanel('p',{name:'x',price}),null);
});
test('only positive counts at an active location',()=>{
  const inventory = {a:2,b:'3',c:-2,d:0,e:0.5,f:true,g:'2.0'};
  assert.deepEqual(saleInventory({status:'active',inventory}),{a:2,b:3});
  for(const status of ['closed','maintenance',undefined]) assert.deepEqual(saleInventory({status,inventory}),{});
  assert.deepEqual(saleInventory(),{});
});
test('preserve new photo URLs and encode old gallery names once',()=>{
  const url='https://example.org/p.jpg?x=1';
  assert.equal(resolveImageUrl(url),url);
  assert.ok(resolveImageUrl('https://example.org/1767364357048_plated_a').endsWith('tavuk%20pilav%20sar%C4%B1%20Tabak.jpg'));
  assert.ok(resolveImageUrl('/yemekler/a%20b.jpg').endsWith('/yemekler/a%20b.jpg'));
  assert.equal(resolveImageUrl('http://example.org/image'),'');
});
test('bound diagnostic history and discard raw messages',()=>{
  for(let i=0;i<31;i++) recordFailure('profile',{message:'secret',code:'secret'});
  recordFailure('inventory',{code:'permission-denied'});
  const events=recentFailures();
  assert.equal(events.length,30);
  assert.equal(events.at(-1).code,'permission-denied');
  assert.ok(!JSON.stringify(events).includes('secret'));
});
test('hide disabled products and subtract active reservations without negative counts',()=>{
  assert.equal(productFromPanel('p',{name:'Wrap',price:120,active:false}),null);
  const row={status:'active',inventory:{a:4,b:1,c:2},reservedStock:[
    {id:'a',quantity:1,until:0},{id:'a',quantity:2,until:100},
    {id:'b',quantity:2,until:200},{id:'c',quantity:-1,until:0}]};
  assert.deepEqual(saleInventory(row,99),{a:1,c:2});
  assert.deepEqual(saleInventory(row,100),{a:3,c:2});
  assert.deepEqual(saleInventory(row,200),{a:3,b:1,c:2});
});
test('release stock on expiry and stop timers when switching machines',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100});
  const seen=[];
  const stop=watchSaleInventory({status:'active',inventory:{a:2},reservedStock:[
    {id:'a',quantity:1,until:150},{id:'a',quantity:1,until:200}]},v=>seen.push(v));
  t.mock.timers.tick(50);
  stop();
  t.mock.timers.tick(50);
  assert.deepEqual(seen,[{},{a:1}]);
});
