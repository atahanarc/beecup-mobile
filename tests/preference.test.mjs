import test from 'node:test';
import assert from 'node:assert/strict';
import {preferences,classify,pilotUrl} from '../services/preference.ts';
import {venueReply,setAssistantMenu} from '../services/menuAssistant.ts';

test('no raw input, budgets, venue names, contact data or allergy prompts',()=>{
  const terms=preferences('Atahan, GSÜ’de spor sonrası 250 liram var bol protein');
  assert.deepEqual(terms,['spor','sonra','bol','protein']);
  assert.deepEqual(preferences('Gluten alerjim var ne önerirsin'),[]);
  assert.deepEqual(preferences('05321234567 spor'),[]);
  assert.deepEqual(preferences('spor a@a.com'),[]);
  assert.deepEqual(preferences('Forum'),[]);
});
test('disabled by default and on insecure origin',()=>{
  process.env.EXPO_PUBLIC_ASSISTANT_ORIGIN='http://example.com';
  assert.equal(pilotUrl('x'),undefined);
  process.env.EXPO_PUBLIC_ASSISTANT_ORIGIN='https://www.beecupco.com';
  assert.equal(pilotUrl(),undefined);
  assert.equal(pilotUrl('x'),'https://www.beecupco.com/api/menu');
});
test('fallback on quota, offline, arbitrary text and auth failure',async t=>{
  const token=async()=>'fake';
  const f=t.mock.method(globalThis,'fetch',async()=>Response.json({},{status:429}));
  const call=()=>classify('https://example.com',token,'spordan çıktım');
  assert.equal(await call(),undefined);
  f.mock.mockImplementation(async()=>{throw Error()});
  assert.equal(await call(),undefined);
  f.mock.mockImplementation(async()=>Response.json({goal:'hello'}));
  assert.equal(await call(),undefined);
  f.mock.mockImplementation(async()=>Response.json({goal:'protein'}));
  assert.equal(await call(),'protein');
  assert.equal(await classify('',async()=>{throw Error()},'spordan çıktım'),undefined);
});
test('budget and stock enforced on the device regardless of provider',()=>{
  const items=[['a',240,32],['b',257,42],['c',190,56],['d',250,34]].map(([id,price,protein])=>({id,price,name:'Bowl '+id,cat:'Bowl',macros:{protein}}));
  const sites=[{id:'x',name:'Forum İstanbul',active:true,stock:{a:2,b:3,c:0,d:1}}];
  setAssistantMenu(items,items,'x');
  for(const goal of ['protein',undefined]){
    const reply=venueReply('Spor salonundan çıktım, 250 liram var. Protein ağırlıklı ne yiyebilirim? Forumdayım',sites,{},goal);
    assert.match(reply,/Bowl d.*34 g/);
    assert.doesNotMatch(reply,/Bowl [bc]/);
    assert.doesNotMatch(venueReply('250 TL altı protein',sites,{},goal),/Bowl d/);
  }
});
test('remember a budget while changing ranking, never infer stock on failure',()=>{
  const products=[{id:'a',name:'A Bowl',cat:'Bowl',price:180,macros:{protein:21}},
    {id:'b',name:'B Bowl',cat:'Bowl',price:220,macros:{protein:32}}];
  const sites=[{id:'v',name:'Vadi',active:true,stock:{a:2,b:1}}];
  setAssistantMenu(products,products,'v');
  const memory={};
  venueReply('200 TL altı bowl',sites,memory);
  assert.doesNotMatch(venueReply('Peki en yüksek protein?',sites,memory,'protein'),/B Bowl/);
  assert.match(venueReply('spor sonrası öner',null,memory,'protein'),/doğrulayamadım/);
});
