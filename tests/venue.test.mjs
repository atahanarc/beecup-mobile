import test from 'node:test';
import assert from 'node:assert/strict';
import {nearby,pinGroups,zoomChanged} from '../services/locations.ts';
import {venueReply,setAssistantMenu} from '../services/menuAssistant.ts';
const shops=[
  {id:'1',name:'Gloria Jean’s Coffees',active:true,stock:{w:5}},
  {id:'2',name:'Galatasaray Üniversitesi',active:true,stock:{b:3,c:2}},
  {id:'3',name:'Kanyon',active:false,stock:{w:8}}
];
const products=[
  {id:'w',name:'Hindi Wrap',cat:'Wrap',price:160},
  {id:'b',name:'Köfte Bowl',cat:'Bowl',price:220},
  {id:'c',name:'Tavuk Bowl',cat:'Bowl',price:180},
];
test('prioritize open locations and keep coincident points selectable',()=>{
  const rows=shops.map((s,i)=>({...s,lat:i===0?41.01:41,lng:29,status:s.active?'active':'closed'}));
  rows.push({...rows[0],id:'4',lat:41.0001});
  const list=nearby(rows,{latitude:41,longitude:29});
  assert.deepEqual(list.map(l=>l.id),['2','4','1','3']);
  assert.equal(list[0].distance,'0 m');
  assert.equal(nearby(rows,null)[0].distance,'');
  const pins=span=>pinGroups(list,{latitude:span,longitude:span},390,480);
  assert.equal(pins(.01).length,2);
  assert.equal(pins(.0005).length,3);
  assert.deepEqual(pins(.0005)[0].members.map(v=>v.id),['2','3']);
});
test('named venue overrides selection in chat only, follow-up keeps context',()=>{
  setAssistantMenu([products[0]],products,'1');
  const memory={};
  const ask=q=>venueReply(q,shops,memory);
  assert.match(ask('GSÜ’de wrap var mı?'),/Wrap stokta görünmüyor.*Bowl/);
  assert.match(ask('Peki bowl?'),/3 adet/);
  assert.match(ask('En ucuzu?'),/Tavuk Bowl/);
  assert.doesNotMatch(ask('250 TL altı'),/Hindi/);
  assert.match(ask('Gloria’da wrap var mı?'),/5 adet/);
  assert.match(ask('Galatasaray'),/Köfte Bowl/);
  assert.match(venueReply('Wrap var mı?',shops,{}),/Gloria/);
});
test('closed, unknown and disconnected venues cannot promise stock',()=>{
  setAssistantMenu(products,products,'1');
  assert.match(venueReply('Kanyon',shops,{}),/kapalı/);
  assert.match(venueReply('GSÜ',null,{}),/doğrulayamadım/);
  assert.match(venueReply('Kadıköy’de wrap var mı?',shops,{}),/bulamadım/);
  assert.match(venueReply('GSÜ’de gluten alerjim var',shops,{}),/etiket/);
});

test('Forum after GSÜ uses registered names, addresses or aliases only',()=>{
  setAssistantMenu(products,products,'2');
  for(const fields of [{address:'Forum İstanbul AVM'},{aliases:['Forum']},{name:'Forum İstanbul'}]){
    const sites=[{...shops[0],...fields},shops[1]];
    const memory={};
    venueReply('GSÜ',sites,memory);
    assert.match(venueReply('Forum',sites,memory),/Hindi Wrap/);
    assert.doesNotMatch(venueReply('Forum’da ne var?',sites,memory),/Galatasaray/);
  }
  const memory={};
  venueReply('GSÜ',shops,memory);
  assert.match(venueReply('Forum',shops,memory),/eşleştiremedim/);
  assert.doesNotMatch(venueReply('Peki bowl?',shops,memory),/Galatasaray|Köfte/);
  assert.match(venueReply('Gloria',shops,memory),/Hindi Wrap/);
});
test('ambiguous Forum branches need clarification before a stock reply',()=>{
  const sites=shops.map(s=>({...s,aliases:['forum']}));
  assert.match(venueReply('Forum',sites,{}),/Hangi noktayı/);
});
test('grouping ignores pan jitter and reacts to zoom',()=>{
  const span={latitude:0.1,longitude:0.1};
  assert.equal(zoomChanged(span,{...span,latitude:0.1001}),false);
  assert.equal(zoomChanged(span,{...span,longitude:0.05}),true);
  assert.equal(zoomChanged(span,{...span,latitude:0.2}),true);
});
import {withDistances} from '../services/locations.ts';
test('nearest uses valid open venues, named requests win, following question stays there',()=>{
  const rows=withDistances(shops.map((s,i)=>({...s,lat:[41.01,41.1,41][i],lng:29})),{latitude:41,longitude:29});
  setAssistantMenu(products,products,'2');
  const memory={};
  assert.match(venueReply('En yakın otomat nerede?',rows,memory),/Gloria.*1,1 km/);
  assert.match(venueReply('Ne var?',rows,memory),/Hindi Wrap/);
  assert.match(venueReply('GSÜ’de wrap var mı?',rows,memory),/Galatasaray.*\nWrap stokta/);
  assert.match(venueReply('Yakınımda ne var?',rows,memory),/Hindi Wrap/);
  assert.match(venueReply('Bana en yakın otomat',shops,memory),/belirleyemedim/);
  assert.match(venueReply('GSÜ',shops,memory),/Köfte/);
  setAssistantMenu(products,products);
  assert.match(venueReply('Ne var?',rows,{}),/Gloria/);
});
