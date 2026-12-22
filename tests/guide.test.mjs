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

test('a club sandwich never wins a wrap search and tavuksuz is not tavuk',()=>{
  const menu = [
    {name:'Hindi Füme Club',cat:'Wrap',price:60},
    {name:'Hindi Füme',cat:'Wrap',price:160,desc:'Tam buğday lavaş'},
    {name:'Falafel & Humus Wrap',cat:'Wrap',price:150,desc:'Falafel, humus, turşu (Tavuksuz)'},
    {name:'Tavuk Sezar Wrap',cat:'Wrap',price:165,desc:'Izgara tavuk'},
  ];
  assert.match(guideReply('En ucuz wrap',menu),/Falafel & Humus Wrap · 150 TL$/);
  assert.match(guideReply('tavuklu wrap öner',menu),/Tavuk Sezar Wrap/);
  assert.doesNotMatch(guideReply('tavuklu wrap öner',menu),/Falafel/);
  assert.match(guideReply('en ucuz sandviç',menu),/Hindi Füme Club/);
});
test('a general lunch budget prioritizes main dishes, explicit drink requests stay intact',()=>{
  assert.doesNotMatch(guideReply('250 TL altı',rows),/Su ·/);
  assert.match(guideReply('250 TL altı içecek',rows),/Su ·/);
  assert.match(guideReply('20 TL altı',rows),/Su ·/);
});
