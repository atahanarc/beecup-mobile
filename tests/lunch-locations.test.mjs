import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lunchRequest,scheduledTime,hours,lunchId } from '../services/lunch.ts';
import { sortLocations } from '../services/locations.ts';
test('local schedule is daily, identifiable and replaceable',()=>{
  assert.deepEqual(lunchRequest('12:30').trigger,{hour:12,minute:30,channelId:lunchId});
  assert.equal(scheduledTime([{identifier:'other',content:{}}]),null);
  for (const hour of hours) {
    const request = lunchRequest(hour);
    assert.equal(request.identifier,lunchId);
    assert.equal(scheduledTime([request]),hour);
  }
  assert.throws(()=>lunchRequest('25:77'));
});
test('directions and labels work without location permission',()=>{
  const rows=sortLocations([{id:'a',name:'Çam & Gül',lat:'41,02',long:'29.11'},{id:'b',name:'A & B',latitude:'',longitude:null}],null);
  assert.equal(rows[0].distance,'');
  assert.equal(new URL(rows[0].url).searchParams.get('destination'),'41.02,29.11');
  assert.equal(rows[1].valid,false);
  assert.equal(new URL(rows[1].url).searchParams.get('destination'),'A & B');
});
test('nearest location can be at zero distance',()=>{
  const rows=sortLocations([{id:'a',lat:41.1,lng:29.1},{id:'b',lat:41,lng:29}],{latitude:41,longitude:29});
  assert.equal(rows[0].id,'b');
  assert.equal(rows[0].distance,'0 m');
});
