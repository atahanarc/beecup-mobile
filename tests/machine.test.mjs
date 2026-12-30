import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encodeMachine,decodeMachine,resolveMachine} from '../services/machine.ts';
test('only the exact BeeCup v1 machine label is accepted',()=>{
  const id='GSU_01-b';
  assert.equal(decodeMachine(encodeMachine(id)),id);
  for (const code of ['','BEECUP:1:','BEECUP:2:id','https://beecupco.com','BEECUP:1:../x','BEECUP:1:__name__','BEECUP:1:x?price=1','BEECUP:1:'+ 'x'.repeat(129)]) assert.equal(decodeMachine(code),null);
});
test('offline, missing, malformed and unavailable documents cannot select a machine',()=>{
  const row={name:'Forum',status:'active'};
  assert.ok(resolveMachine('x',row,false).error);
  for(const bad of [undefined,{...row,name:''},{...row,status:'maintenance'},{...row,status:'inactive'},{}])
    assert.ok(resolveMachine('x',bad,true).error);
});
test('only the verified name, path id and address reach the confirmation',()=>{
  assert.deepEqual(resolveMachine('x',{id:'zzz',name:' Forum ',status:'active',district:'Bayrampaşa',price:1},true),
    {machine:{id:'x',name:'Forum',address:'Bayrampaşa'}});
});
