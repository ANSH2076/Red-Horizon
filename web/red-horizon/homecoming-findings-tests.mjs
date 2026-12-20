import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildLabFindings} from './homecoming-findings.js';

const science=JSON.parse(await readFile(new URL('./data/homecoming-science.json',import.meta.url),'utf8'));
const names=['sampleCollected','sampleSealed','contaminationCleaned','returnSampleContained','exploreLongRoute'];
const protectedFlags={sampleCollected:true,sampleSealed:true,contaminationCleaned:true};

test('protected sample gives three explicitly simulated findings in instrument order',()=>{
 const cards=buildLabFindings({flags:protectedFlags});
 assert.deepEqual(cards.map(c=>c.id),['lab-grains','lab-minerals','lab-integrity']);
 assert.deepEqual(cards.map(c=>c.visual),['grains','minerals','record']);
 for(const card of cards){assert.equal(card.integrity,'protected');assert.match(card.result,/^Simulation:/);assert.match(card.context,/TRAINING LAB/);}
 assert.match(cards[0].result,/grain/);assert.match(cards[1].result,/water/);assert.match(cards[2].result,/seal/);
});
test('every combination of collection, seal, cleanup, late containment and route remains honest',()=>{
 for(let mask=0;mask<32;mask++){
  const flags=Object.fromEntries(names.map((name,i)=>[name,Boolean(mask&(1<<i))]));
  const expected=!flags.sampleCollected?'no-sample':!flags.sampleSealed&&!flags.returnSampleContained?'unsealed':!flags.contaminationCleaned?'contamination-uncertain':!flags.sampleSealed?'late-contained':'protected';
  const cards=buildLabFindings({flags});assert.equal(cards.length,3);
  for(const card of cards){assert.equal(card.integrity,expected,JSON.stringify(flags));assert.match(card.context,/TRAINING LAB/);assert.ok(card.result.split(/\s+/).length<=22);assert.ok(!/[\u2013\u2014]/u.test(JSON.stringify(card)));}
  if(!flags.sampleCollected)for(const card of cards)assert.match(card.result,/No sample|No collected sample/);
 }
});
test('late containment does not erase the missing original seal',()=>{
 const cards=buildLabFindings({flags:{sampleCollected:true,contaminationCleaned:true,returnSampleContained:true}});
 assert.equal(cards[0].integrity,'late-contained');assert.match(cards[2].result,/late|original/i);assert.match(cards[2].context,/original seal/i);
});
test('unclean and unsealed samples retain limits instead of water or life findings',()=>{
 const dirty=buildLabFindings({flags:{sampleCollected:true,sampleSealed:true}});
 assert.equal(dirty[1].integrity,'contamination-uncertain');assert.match(dirty[1].result,/No water-history conclusion/);
 const unsealed=buildLabFindings({flags:{sampleCollected:true,contaminationCleaned:true}});
 assert.equal(unsealed[1].integrity,'unsealed');assert.match(unsealed[1].result,/No water-history conclusion/);
});
test('survey route changes location context, never the mineral result',()=>{
 const short=buildLabFindings({flags:protectedFlags});const long=buildLabFindings({flags:{...protectedFlags,exploreLongRoute:true}});
 assert.notEqual(short[0].context,long[0].context);assert.match(long[0].context,/longer survey|landmark/i);
 assert.equal(short[1].result,long[1].result);
 const missing=buildLabFindings({flags:{exploreLongRoute:true}});assert.match(missing[0].context,/plan/);
});
test('module preserves mission state and returns fresh plain JSON cards',()=>{
 const mission={flags:Object.freeze({...protectedFlags}),resources:{ice:9},log:[{id:'existing'}]};const before=JSON.stringify(mission);
 const cards=buildLabFindings(mission);assert.equal(JSON.stringify(mission),before);assert.deepEqual(JSON.parse(JSON.stringify(cards)),cards);
 cards[0].sourceRefs.push('test');assert.ok(!buildLabFindings(mission)[0].sourceRefs.includes('test'));
 assert.equal(buildLabFindings().length,3);assert.equal(buildLabFindings(null)[0].integrity,'no-sample');
});
test('NASA source references resolve to complete qualitative provenance',()=>{
 assert.equal(science.records.length,3);
 const ids=new Set(science.records.map(r=>r.id));
 for(const flags of [{},protectedFlags,{sampleCollected:true}])for(const card of buildLabFindings({flags}))for(const ref of card.sourceRefs)assert.ok(ids.has(ref),ref);
 for(const record of science.records){
  for(const field of ['id','title','sourceUrl','recordId','retrievedUtc','units','interpretation','limitations','fact'])assert.ok(record[field],field);
  assert.equal(new URL(record.sourceUrl).protocol,'https:');assert.ok(new URL(record.sourceUrl).hostname.endsWith('.nasa.gov'));
  assert.match(record.units,/N\/A|qualitative/);assert.match(record.retrievedUtc,/^2026-11-15/);assert.ok(record.fact.split(/\s+/).length<=22);
 }
 assert.match(science.simulationLimitations,/ice.*supplies/i);assert.match(science.simulationLimitations,/not.*life/i);
});
