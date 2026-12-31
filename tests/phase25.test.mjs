import assert from 'node:assert/strict';
import test from 'node:test';
import {access} from '../services/access.ts';
import {productFromPanel,sorted,inWindow,returned,filterMenu} from '../services/catalogue.ts';
import {preferred} from '../services/home.ts';
const item=(id,data)=>productFromPanel(id,{price:100,name:'Köfte & Piyaz',...data});
const a=item('a',{ingredients:'Tahinli sos',grams:280,allergens:'Susam',macros:{protein:24,carbs:'30,5',fat:0},kcal:420});
const b=item('b',{name:'Salata',price:80,tags:['Vegan']});
test('Turkish multiword ingredient search and explicit nutrient zero',()=>{
  assert.deepEqual(filterMenu([a,b],'Tümü','KOFTE tahinli'),[a]);
  assert.deepEqual([a.carbs,a.fat,a.grams,b.fat,a.allergens],['30.5','0','280','','Susam']);
});
test('nutrition selections intersect and exclude unreported values',()=>{
  assert.deepEqual(preferred([a,b],['20 g+ protein','500 kcal altı']),[a]);
  assert.deepEqual(preferred([a,b],['Vegan','500 kcal altı']),[]);
});
test('sort without mutating inventory, missing facts last',()=>{
  const rows=[b,a];
  for(const sort of [2,3,4])assert.deepEqual(sorted(rows,sort),[a,b]);
  assert.deepEqual(rows,[b,a]);
});
test('display dates include both days in Istanbul',()=>{
  const p=item('p',{starts:'2027-01-01',ends:'2027-01-02'});
  for(const [when,shown] of [['2026-12-31T20:59Z',false],['2026-12-31T21:00Z',true],['2027-01-02T20:59Z',true],['2027-01-02T21:00Z',false]])
    assert.equal(inWindow(p,Date.parse(when)),shown);
});
test('venue opening is inclusive and closing exclusive, unknown hours never open',()=>{
  const v={status:'active',day5:'08:00-18:00'};
  assert.equal(access(v,Date.parse('2027-01-01T05:00Z')).open,true);
  assert.equal(access(v,Date.parse('2027-01-01T15:00Z')).open,false);
  assert.equal(access({status:'active'}).open,false);
  assert.equal(access({alwaysOpen:true,status:'maintenance'}).open,false);
});
test('favorite restock needs a prior observation and a transition',()=>{
  assert.deepEqual(returned(null,['a'],['a']),[]);
  assert.deepEqual(returned(['b'],['a','b','c'],['a','b']),['a']);
});
import {addUnits} from '../services/cart.ts';
test('multi-add never partially fills a request beyond verified stock',()=>{
  const market={products:[a],inventory:{a:3},location:'Otomat'};
  const lines=addUnits([],market,'a',2);
  assert.equal(lines[0].quantity,2);
  for(const count of [0,-1,1.1,2])assert.equal(addUnits(lines,market,'a',count),lines);
  assert.equal(addUnits(lines,market,'a',1)[0].quantity,3);
  assert.equal(addUnits(lines,{...market,issue:'offline'},'a',1),lines);
});
