import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderStatus} from '../services/orderStatus.ts';
const status=(state,now=10)=>orderStatus({state,expiresAt:10},now);
test('a local timeout never guesses the payment outcome',()=>{
  assert.equal(status('reserved',9),'Ödeme bekleniyor');
  assert.match(status('reserved'),/Süre doldu/);
  assert.match(status('paid'),/Teslim bekleniyor/);
});
test('uncertain delivery, refund and completion are distinct',()=>{
  assert.equal(status('review'),'Teslimat kontrol ediliyor');
  assert.equal(status('delivered'),'Teslim edildi');
  assert.equal(status('refund_pending'),'İade bekleniyor');
  assert.equal(status('refunded'),'İade işlemi tamamlandı');
  assert.equal(status('unknown'),'Durum doğrulanamadı');
});
