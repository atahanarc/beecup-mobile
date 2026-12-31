import test from 'node:test';
import assert from 'node:assert/strict';
import {accountError,emailTaken,mobileNumber,requestClosure} from '../services/account.ts';
test('Turkish mobile formats normalize without accepting landlines or garbage',()=>{
  for(const input of ['0532 123 45 67','5321234567','+90 (532) 123-45-67','905321234567'])
    assert.equal(mobileNumber(input),'+905321234567');
  for(const input of ['+2121234567','123','05321234567abc','532123456789','---'])
    assert.equal(mobileNumber(input),null);
  assert.equal(mobileNumber('  '),'');
});
test('closure stops before sending if the session has changed',async t=>{
  const spy=t.mock.method(global,'fetch',async()=>{throw Error()});
  assert.match(await requestClosure('/api/account',async()=>'token',()=>false),/Oturum/);
  assert.equal(spy.mock.callCount(),0);
});
test('closure requires explicit success and reports blockers',async t=>{
  let status='orders';
  t.mock.method(global,'fetch',async()=>({ok:true,json:async()=>({status})}));
  const run=()=>requestClosure('/api/account',async()=>'token',()=>true);
  assert.match(await run(),/sipariş/);
  status='unknown';
  assert.match(await run(),/doğrulanamadı/);
  status='deleted';
  assert.equal(await run(),null);
});

test('registration recognizes an existing account without rendering provider text',()=>{
  const error={code:'auth/email-already-in-use',message:'Firebase: Error (auth/email-already-in-use).'};
  assert.equal(accountError(error,'register'),emailTaken);
  assert.match(emailTaken,/zaten bir BeeCup hesabın var/);
  assert.notEqual(accountError(error,'login'),emailTaken);
});
test('account errors have safe fallbacks and actionable messages',()=>{
  for(const action of ['login','register','update']){
    for(const error of [null,undefined,{code:'auth/internal-error',message:'Firebase: secret'}]){
      assert.doesNotMatch(accountError(error,action),/Firebase|auth:|auth\/|secret/);
    }
    assert.match(accountError({code:'auth/network-request-failed'},action),/İnternet/);
    assert.match(accountError({code:'auth/too-many-requests'},action),/bekleyip/);
  }
});
