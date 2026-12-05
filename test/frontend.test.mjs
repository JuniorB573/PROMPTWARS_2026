import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const idSet = new Set(ids);

test('HTML element IDs are unique', () => {
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], []);
});

test('JavaScript element lookups point to existing HTML IDs', () => {
  const lookups = [...html.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(match => match[1]);
  const missing = [...new Set(lookups.filter(id => !idSet.has(id)))];
  assert.deepEqual(missing, []);
});

test('internal navigation links point to existing HTML IDs', () => {
  const anchors = [...html.matchAll(/href=["']#([^"']+)["']/g)].map(match => match[1]);
  const missing = [...new Set(anchors.filter(id => !idSet.has(id)))];
  assert.deepEqual(missing, []);
});

test('share failures use translated error feedback instead of success feedback', () => {
  assert.match(html, /shareError:'Sharing failed\./);
  assert.match(html, /shareError:'Le partage a échoué\./);
  assert.match(html, /shareError:'साझा नहीं हो सका/);
  assert.match(html, /if\(e\.name!=='AbortError'\)\$\('scanStatus'\)\.textContent=tr\('shareError'\)/);
});
