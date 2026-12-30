import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjust,summarize} from '../services/cart.ts';
const general={products:[{id:'a',name:'Bowl',price:32.15},{id:'b',name:'Wrap',price:15}]};
const booth={...general,location:'GSÜ',inventory:{a:2}};
const one=adjust([],general,'a',1);
const two=adjust(one,booth,'a',1);
test('repeated adds merge and respect the remaining stock',()=>{
  assert.equal(two.length,1);
  assert.equal(summarize(two,booth).count,2);
  assert.equal(summarize(two,booth).totalAmount,64.3);
  assert.deepEqual(adjust(two,booth,'a',1),two);
  assert.deepEqual(adjust(two,booth,'b',1),two);
});
test('changing machine keeps unavailable lines visible but excludes them',()=>{
  const mixed=adjust(two,general,'b',1);
  const next={...booth,location:'Forum',inventory:{a:1,b:2}};
  const result=summarize(mixed,next);
  assert.equal(result.totalAmount,15);
  assert.equal(result.cart.length,2);
  assert.equal(result.blocked,true);
  const repaired=adjust(mixed,next,'a',-1);
  assert.equal(summarize(repaired,next).totalAmount,47.15);
  assert.equal(summarize(repaired,next).blocked,false);
});
test('stale prices, closed locations and missing records cannot authorize adds',()=>{
  for(const market of [{...booth,issue:'offline'},{...booth,inventory:{}},{...booth,products:[]}]){
    assert.equal(summarize(one,market).totalAmount,0);
    assert.deepEqual(adjust(one,market,'a',1),one);
    assert.deepEqual(adjust(one,market,'a',-1),[]);
  }
});
test('panel price updates replace previous prices',()=>{
  assert.equal(summarize(two,{...booth,products:[{id:'a',price:12.99}]}).totalAmount,25.98);
});
import {review} from '../services/cart.ts';
test('review needs current stock, a machine and confirmed prices',()=>{
  const selected={...booth,locationId:'GSU'};
  assert.equal(review(two,general),null);
  assert.equal(review([],selected),null);
  assert.equal(review(two,{...selected,issue:'offline'}),null);
  assert.equal(review(two,{...selected,inventory:{a:1}}),null);
  assert.deepEqual(review(two,selected),{machineId:'GSU',currency:'TRY',amountCents:6430,items:[{id:'a',quantity:2,unitCents:3215}]});
});
import {rewardReview} from '../services/cart.ts';
test('a reward selects just one unit without mutating the paid basket',()=>{
  const quote=review(two,{...booth,locationId:'GSU'});
  assert.equal(rewardReview(quote,'a',14),null);
  assert.equal(rewardReview(quote,'missing',15),null);
  const gift=rewardReview(quote,'a',15);
  assert.equal(gift.reward,true);
  assert.equal(gift.items[0].quantity,1);
  assert.equal(gift.amountCents,3215);
  assert.equal(quote.items[0].quantity,2);
});

import {repeatOrder} from '../services/cart.ts';
test('repeat respects current prices, combines quantities and rejects partial baskets',()=>{
  const m={products:[{id:'x',price:14.75,name:'X'}],locationId:'m',location:'GSÜ',inventory:{x:3}};
  const old=[{id:'x',quantity:2,unitCents:50}];
  const basket=[{id:'x',name:'X',quantity:1}];
  assert.equal(repeatOrder(basket,m,old).total,44.25);
  assert.equal(repeatOrder(basket,m,old).lines[0].quantity,3);
  assert.ok(repeatOrder(basket,m,[...old,{id:'absent',quantity:1}]).error);
  assert.ok(repeatOrder(basket,{...m,inventory:{x:2}},old).error);
  assert.ok(repeatOrder(basket,{...m,locationId:undefined},old).error);
  assert.ok(repeatOrder(basket,{...m,issue:'offline'},old).error);
  assert.equal(basket[0].quantity,1);
});
