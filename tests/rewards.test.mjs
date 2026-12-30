import test from 'node:test';
import assert from 'node:assert/strict';
import {rewardSummary,walletText} from '../services/rewards.ts';
test('membership and first top-up give one choice while preserving the full balance',()=>{
  assert.equal(rewardSummary(5).missing,10);
  assert.equal(rewardSummary(14).available,0);
  assert.deepEqual(rewardSummary(5+10),{points:15,available:1,remainder:0,missing:15});
});
test('additional rewards and next progress do not overlap',()=>{
  for(let i=0;i<=1000;i++){
    const s=rewardSummary(i);
    assert.equal(s.available*15+s.remainder,i);
    assert.ok(s.missing>0 && s.missing<=15);
    assert.equal(rewardSummary(i+s.missing).available,s.available+1);
  }
});
test('invalid or missing wallet values never become credits',()=>{
  for(const v of [null,undefined,NaN,Infinity,-1,0.001,'15',2**54]){
    assert.equal(rewardSummary(v),null);
    assert.equal(walletText(v),'—');
  }
  assert.match(walletText(400.25),/400,25/);
  assert.match(walletText(0),/0,00/);
});
