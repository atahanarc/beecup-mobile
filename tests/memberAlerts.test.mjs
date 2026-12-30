import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {alertKey} from '../services/discovery.ts';

// Only replace the device, authentication and network adapters in this test process.
const adapters={
  'expo-notifications':"export const getPermissionsAsync=async()=>({granted:globalThis.phone.granted}), scheduleNotificationAsync=async d=>globalThis.phone.sent.push(d.content.body)",
  '@react-native-async-storage/async-storage':"export default {getItem:async k=>globalThis.phone.store.get(k),setItem:async(k,v)=>globalThis.phone.store.set(k,v)}",
  'react-native':"export const AppState={currentState:'active'}",
  '../firebase':"export const auth={currentUser:{uid:'member'}}",
  './usePromo':"export const promoRequest=async()=>({birthday:globalThis.phone.birthday})"
};
const hooks=registerHooks({resolve(name,context,next){
  if(name==='./discovery')return next('./discovery.ts',context);
  if(Object.hasOwn(adapters,name))return {url:'data:text/javascript,'+encodeURIComponent(adapters[name]),shortCircuit:true};
  return next(name,context);
}});
const {notifyMember}=await import('../services/memberAlerts.ts');
hooks.deregister();
test('alerts honor permission and preferences, deduplicate concurrent checks and repeat only next year',async()=>{
  const uid='member';
  const p=globalThis.phone={granted:false,store:new Map(),sent:[],birthday:{year:'2027',state:'ready'}};
  const run=()=>notifyMember(uid,[{code:'ABC123',end:Date.now()+100000}],()=>true);
  await run();
  p.store.set(alertKey(uid,'birthday'),'1');
  await run();
  assert.equal(p.sent.length,0);
  p.granted=true;
  await Promise.all([run(),run()]);
  assert.equal(p.sent.length,1);
  p.store.set(alertKey(uid,'offers'),'1');
  await run();await run();
  assert.equal(p.sent.length,2);
  p.birthday.year='2028';
  await run();
  assert.equal(p.sent.length,3);
  p.birthday={state:'claimed',year:'2029'};
  await run();
  assert.equal(p.sent.length,3);
});
