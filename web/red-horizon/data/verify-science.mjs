import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const code = fs.readFileSync(path.join(root, 'science.js'), 'utf8');
const {SCIENCE_CARDS, DONKI_SUMMARY} = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const checks = [];
function check(name, run) { run(); checks.push({name, passed:true}); }

check('Twelve unique cards have traceable source metadata', () => {
  assert.equal(SCIENCE_CARDS.length, 12);
  assert.equal(new Set(SCIENCE_CARDS.map(card => card.id)).size, 12);
  for (const card of SCIENCE_CARDS) {
    for (const key of ['id','chapter','title','text','sourceUrl','recordId','credit','retrieved']) assert.ok(card[key]);
    assert.match(new URL(card.sourceUrl).hostname, /(^|\.)nasa\.gov$/);
    if (card.value !== undefined) assert.ok(card.unit);
    assert.ok(!`${card.title} ${card.text}`.includes('\u2014'));
  }
});
check('Offline card and summary JSON match JavaScript exports', () => {
  assert.deepEqual(SCIENCE_CARDS, json('data/science-cards.json'));
  assert.deepEqual(DONKI_SUMMARY, json('data/donki-summary.json'));
});

const source = json('science-sources.json');
check('All source records retain units, date and interpretation', () => {
  assert.equal(source.records.length, 8);
  for (const record of source.records) for (const key of ['id','url','retrieved','units','interpretation']) assert.ok(record[key]);
});

check('Five original photographic JPEGs match recorded bytes and SHA256', () => {
  assert.equal(source.media.length, 5);
  for (const item of source.media) {
    assert.match(item.file, /^nasa-media\/[a-z0-9-]+\.jpg$/);
    const bytes = fs.readFileSync(path.join(root,item.file));
    assert.equal(bytes.length, item.bytes);
    assert.equal(hash(bytes), item.sha256);
    assert.deepEqual([...bytes.subarray(0,3)], [0xff,0xd8,0xff]);
    assert.ok(item.credit && item.record_id && item.source_url && item.image_url && item.retrieved);
  }
  for (const card of SCIENCE_CARDS.filter(card => card.image)) assert.ok(source.media.some(item => item.file === card.image));
  assert.deepEqual(json('nasa-media/provenance.json').media, source.media);
});
check('Photographs fit within the two-megabyte budget', () => {
  const bytes = source.media.reduce((sum,item) => sum + item.bytes, 0);
  assert.equal(bytes, source.media_total_bytes);
  assert.ok(bytes < 2_000_000);
});

const rawBytes = fs.readFileSync(path.join(root,DONKI_SUMMARY.snapshotFile));
const records = JSON.parse(rawBytes);
check('Archived DONKI count and unique IDs match the unchanged raw file', () => {
  assert.equal(hash(rawBytes),DONKI_SUMMARY.snapshotSha256);
  assert.equal(records.length,DONKI_SUMMARY.recordCount);
  assert.equal(new Set(records.map(item=>item.flrID)).size,DONKI_SUMMARY.uniqueRecordCount);
  assert.equal(DONKI_SUMMARY.archived,true);
  assert.equal(DONKI_SUMMARY.quality,'prototyping and research context');
});
check('Class counts, maximum and selected event times are derived from real records', () => {
  const counts = {};
  for (const item of records) counts[item.classType[0]] = (counts[item.classType[0]] || 0) + 1;
  assert.deepEqual(counts,DONKI_SUMMARY.classCounts);
  const rank = item => ({A:1,B:10,C:100,M:1000,X:10000}[item.classType[0]]) * Number(item.classType.slice(1));
  const top = records.reduce((a,b)=>rank(a)>rank(b)?a:b);
  assert.equal(top.flrID,DONKI_SUMMARY.topRecordId);
  assert.equal(top.classType,DONKI_SUMMARY.topClass);
  assert.equal(top.peakTime,DONKI_SUMMARY.topPeakTime);
  for (const chosen of DONKI_SUMMARY.records) {
    const original = records.find(item=>item.flrID===chosen.flrID);
    assert.ok(original);
    for (const key of ['classType','beginTime','peakTime','endTime','versionId']) assert.equal(chosen[key],original[key]);
    assert.equal(chosen.sourceUrl,original.link);
  }
});

const result = {checkedUtc:new Date().toISOString(),passed:true,checks,
  cardCount:SCIENCE_CARDS.length,imageCount:source.media.length,imageBytes:source.media_total_bytes,
  donkiRecordCount:records.length,scienceModuleSha256:hash(Buffer.from(code))};
fs.writeFileSync(path.join(root,'data/science-validation.json'),JSON.stringify(result,null,2)+'\n');
console.log(`Science checks passed: ${checks.length}; ${SCIENCE_CARDS.length} cards; ${source.media.length} photographs; ${records.length} archived DONKI records`);
