import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {EXTRA_SCIENCE_CARDS, SCIENCE_RECORDS} from './science-catalog.js';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const catalog = await readJson('./data/science-catalog-v3.json');
const study = await readJson('./data/osdr-study.json');
const donki = await readJson('./data/donki-summary.json');
const donkiRaw = await readFile(new URL('./data/donki-flares-2024-05-08-12.json', import.meta.url));
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
const hash = value => createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
let checks = 0;
function check(label, fn) { fn(); checks++; console.log(`PASS ${label}`); }

check('offline JavaScript and citation JSON are identical', () => {
  assert.deepEqual(EXTRA_SCIENCE_CARDS, catalog.cards);
  assert.deepEqual(SCIENCE_RECORDS, catalog.records);
  assert.ok(catalog.cards.length >= 12 && catalog.cards.length <= 18);
  assert.equal(new Set(catalog.cards.map(card => card.id)).size, catalog.cards.length);
});
check('every short discovery has complete specific provenance and a safe URL', () => {
  const fields = ['id','chapter','title','text','details','sourceUrl','recordId','retrievedUtc','units','interpretation','limitations'];
  const chapters = new Set(['landing','handover','greenhouse','circuit','leak','solar','ice','garden','comms','explore','return','radiation']);
  for (const card of catalog.cards) {
    for (const field of fields) assert.ok(typeof card[field] === 'string' && card[field].trim(), `${card.id}: ${field}`);
    assert.ok(card.text.trim().split(/\s+/u).length <= 28, `${card.id}: text too long`);
    assert.ok(chapters.has(card.chapter), `${card.id}: chapter`);
    assert.equal(typeof card.archived, 'boolean', `${card.id}: archive flag`);
    const url = new URL(card.sourceUrl);
    assert.equal(url.protocol, 'https:');
    assert.ok(/(^|\.)nasa\.gov$|(^|\.)wiley\.com$|(^|\.)nih\.gov$/.test(url.hostname), `${card.id}: primary source`);
    assert.ok(!url.searchParams.has('api_key'), `${card.id}: credential`);
    assert.match(card.retrievedUtc, /^2026-11-(14|15)(T[\d:.]+Z)?$/);
    assert.ok(!/[\u2013\u2014]/u.test(JSON.stringify(card)), `${card.id}: prohibited dash`);
    assert.ok(catalog.records.some(record => record.recordId === card.recordId && record.sourceUrl === card.sourceUrl), `${card.id}: missing ledger record`);
  }
});
check('citation records retain complete source fields', () => {
  for (const record of catalog.records) {
    for (const field of ['id','title','sourceUrl','recordId','retrievedUtc','units','interpretation','limitations']) {
      assert.ok(typeof record[field] === 'string' && record[field].trim(), `${record.id}: ${field}`);
    }
    assert.equal(typeof record.archived, 'boolean');
    assert.equal(new URL(record.sourceUrl).protocol, 'https:');
  }
  for (const field of ['units','interpretation','limitations']) assert.ok(study[field]);
});
check('OSD-37 retains actual matched flight and ground sample metadata', () => {
  assert.equal(study.recordId, 'OSD-37');
  assert.equal(study.studyVersion, 10);
  assert.equal(study.curated.organism, 'Arabidopsis thaliana');
  assert.equal(study.curated.assay, 'RNA sequencing');
  assert.equal(study.curated.growthDurationDays, 8);
  assert.equal(study.curated.groundControlDelayHours, 48);
  const rows = study.sourceFields.samples;
  assert.equal(rows.length, 56);
  for (const condition of ['Space Flight', 'Ground Control']) assert.equal(rows.filter(row => row.condition === condition).length, 28);
  for (const [ecotype, expected] of Object.entries({'Col-0':8,'Ws-2':8,'Cvi-0':6,'Ler-0':6})) {
    for (const condition of ['Space Flight','Ground Control']) assert.equal(rows.filter(row => row.ecotype === ecotype && row.condition === condition).length, expected);
  }
  assert.match(study.curated.limitations.join(' '), /Ler-2/);
  assert.match(study.curated.limitations.join(' '), /48.*56/);
  assert.match(study.curated.supportedOutcome, /transcript/i);
  assert.match(study.curated.limitations.join(' '), /yield|grow better/);
});
check('curated OSDR fields are hash-bound and raw retrieval is identified honestly', () => {
  assert.equal(hash(study.curated), study.curatedSha256);
  assert.equal(hash(study.sourceFields), study.sourceFieldsSha256);
  assert.match(study.sourceResponseSha256, /^[a-f0-9]{64}$/);
  assert.equal(study.sourceResponseBytes, 702944);
  assert.equal(study.sourceUrl, 'https://osdr.nasa.gov/osdr/data/osd/meta/37');
  assert.match(study.snapshotType, /curated/);
});
check('DONKI card uses the existing historical snapshot without dose conversion', () => {
  const card = catalog.cards.find(card => card.id === 'v3-archive-class');
  assert.equal(card.recordId, donki.topRecordId);
  assert.equal(card.archived, true);
  assert.ok(card.text.includes(donki.topClass));
  assert.match(card.limitations, /dose/);
  assert.equal(createHash('sha256').update(donkiRaw).digest('hex'), donki.snapshotSha256);
  assert.ok(JSON.parse(donkiRaw).some(record => record.flrID === card.recordId && record.classType === donki.topClass));
});
check('radiation cards preserve partner-approved qualitative limits', () => {
  for (const id of ['rad-particles','rad-shelter']) {
    const card = catalog.cards.find(card => card.id === id);
    assert.ok(card);
    assert.equal(card.chapter, 'radiation');
    assert.match(card.units, /qualitative/);
    assert.match(card.limitations, /dose|shielding/);
  }
});
console.log(`${checks} science catalog checks passed`);
