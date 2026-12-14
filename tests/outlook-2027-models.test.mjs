import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const DIR = 'outlook-2027/data/models/';
const bundle = JSON.parse(fs.readFileSync('outlook-2027/data/outlook-2027-models.json', 'utf8'));

test('the Outlook 2027 model bundle holds every model file unchanged', () => {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  assert.deepEqual(Object.keys(bundle.models).sort(), files);
  for (const key of files) {
    const raw = fs.readFileSync(DIR + key + '.json');
    assert.equal(bundle.models[key].sha256, crypto.createHash('sha256').update(raw).digest('hex'), key + ' changed since the bundle was built');
    assert.deepEqual(bundle.models[key].content, JSON.parse(raw), key);
  }
});

test('the Outlook 2027 page loads the bundle, not the single model files', () => {
  const html = fs.readFileSync('outlook-2027.html', 'utf8');
  assert.ok(!html.includes('outlook-2027/data/models/'));
  assert.ok(html.includes('outlook-2027/data/outlook-2027-models.json'));
});
