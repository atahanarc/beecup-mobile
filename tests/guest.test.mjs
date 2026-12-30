import test from 'node:test';
import assert from 'node:assert/strict';
import {setAssistantMenu,venueReply} from '../services/menuAssistant.ts';
const menu=[{id:'a',name:'Köfte Bowl',cat:'Bowl',price:210},{id:'b',name:'Hindi Wrap',cat:'Wrap',price:170}];
const sites=[
  {id:'1',name:'Gloria',stock:{a:1},active:true,distanceVal:0.1},
  {id:'2',name:'GSÜ',stock:{b:2},active:true,distanceVal:1},
  {id:'3',name:'Kapalı',stock:{b:4},active:false,distanceVal:0}
];
test('guest asks about BeeCup without location or account',()=>{
  assert.match(venueReply('BeeCup nedir?',null,{}),/kavanoz/);
});
test('closest machine vs closest in-stock machine, follow-up and changed location',()=>{
  setAssistantMenu(menu,menu,'1');
  const memory={};
  const ask=q=>venueReply(q,sites,memory);
  assert.match(ask('En yakın otomatta wrap var mı?'),/Gloria.*\nWrap stokta/);
  assert.match(ask('Yakınımda wrap nerede var?'),/GSÜ.*\nHindi Wrap.*2 adet/);
  assert.match(ask('En ucuzu?'),/170 TL/);
  assert.match(ask('Peki Gloria?'),/Köfte Bowl/);
  assert.match(ask('Yakınımda salata nerede var?'),/stok görünmüyor/);
});
