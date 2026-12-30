import test from 'node:test';
import assert from 'node:assert/strict';
import {greeting,pickMeals} from '../services/home.ts';
import {productFromPanel,saleInventory} from '../services/catalogue.ts';

test('greeting handles overnight use, guests and first names',()=>{
  assert.equal(greeting(2,undefined),'İyi geceler');
  assert.equal(greeting(8,'  Atahan Berkant '),'Günaydın, Atahan');
  assert.equal(greeting(12,''),'İyi günler');
  assert.equal(greeting(18,'Ece'),'İyi akşamlar, Ece');
});
test('meal filters use explicit product facts and respect the selected inventory',()=>{
  const item=(id,row)=>productFromPanel(id,{name:'Salata',price:160,...row});
  const a=item('a',{kcal:499,macros:{protein:20},tags:['Vegan']});
  const b=item('b',{kcal:500,macros:{protein:19},tags:['vegan değil']});
  const items=[a,b,item('c',{})];
  for(const label of ['20 g+ protein','500 kcal altı','Vegan']){
    assert.deepEqual(pickMeals(items,label),[a]);
    const inventory=saleInventory({status:'active',inventory:{a:0,b:1}});
    assert.deepEqual(pickMeals(items.filter(i=>inventory[i.id]>0),label),[]);
  }
});
