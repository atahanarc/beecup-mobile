import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideReply } from '../services/guide.js';

const rows = [
  {name:'Izgara Tavuk',desc:'Tavuk ve pilav',cat:'Bowl',price:'250',kcal:'450 kcal',macros:{protein:'34g'}},
  {name:'Hindi Füme',cat:'Wrap',price:190,kcal:390,macros:{protein:22}},
  {name:'Falafel',cat:'Wrap',price:'176,50'},
  {name:'Su',cat:'İçecek',price:10}
];
test('budget is strict for altı and inclusive for en fazla',()=>{
  assert.doesNotMatch(guideReply('250 TL altı',rows),/Izgara/);
  assert.match(guideReply('en fazla 250 TL tavuklu bowl',rows),/Izgara/);
  assert.match(guideReply('Chicken bowls under 300 TL',rows),/Izgara/);
  assert.match(guideReply('En ucuz wrap',rows),/Falafel · 176,5 TL$/);
  assert.doesNotMatch(guideReply('En ucuz wrap',rows),/Hindi|Su/);
});
test('nutrition ranking uses only declared values',()=>{
  assert.match(guideReply('En yüksek protein',rows),/\nIzgara Tavuk · 34 g protein\nHindi Füme · 22 g protein$/);
  assert.match(guideReply('En düşük kalori',rows),/\nHindi Füme · 390 kcal/);
  assert.match(guideReply('Falafel protein',rows),/etiket/);
  assert.match(guideReply('Gluten alerjim var ne önerirsin',rows),/etiket/);
  assert.match(guideReply('Is it safe for allergies?',rows),/label/);
});
