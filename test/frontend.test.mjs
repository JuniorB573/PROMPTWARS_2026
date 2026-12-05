import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const serviceWorker = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const pagesWorkflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
const ids = [...`${html}\n${appJs}`.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const idSet = new Set(ids);

test('HTML element IDs are unique', () => {
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], []);
});

test('JavaScript element lookups point to existing HTML IDs', () => {
  const lookups = [...appJs.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(match => match[1]);
  const missing = [...new Set(lookups.filter(id => !idSet.has(id)))];
  assert.deepEqual(missing, []);
});

test('internal navigation links point to existing HTML IDs', () => {
  const anchors = [...html.matchAll(/href=["']#([^"']+)["']/g)].map(match => match[1]);
  const missing = [...new Set(anchors.filter(id => !idSet.has(id)))];
  assert.deepEqual(missing, []);
});

test('share failures use translated error feedback instead of success feedback', () => {
  assert.match(appJs, /shareError:'Sharing failed\./);
  assert.match(appJs, /shareError:'Le partage a échoué\./);
  assert.match(appJs, /shareError:'साझा नहीं हो सका/);
  assert.match(appJs, /if\(e\.name!=='AbortError'\)\$\('scanStatus'\)\.textContent=tr\('shareError'\)/);
});

test('HTML loads the separated application assets', () => {
  assert.match(html, /href=["']\.\/styles\.css["']/);
  assert.match(html, /src=["']\.\/app\.js["']/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
});

test('application JavaScript parses successfully', () => {
  assert.doesNotThrow(() => new Function(appJs));
});

test('HTML applies a restrictive policy compatible with the configured Worker', () => {
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /object-src ['"]none/);
  assert.match(html, /script-src ['"]self/);
  assert.match(html, /connect-src ['"]self['"] https:\/\/\*\.workers\.dev/);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /<style\b/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(appJs, /\.style\.[A-Za-z]+\s*=/);
});

test('language and mode selectors expose their current pressed state', () => {
  assert.match(html, /data-lang="en"[^>]*aria-pressed="true"/);
  assert.match(html, /data-lang="hi"[^>]*aria-pressed="false"/);
  assert.match(html, /data-lang="fr"[^>]*aria-pressed="false"/);
  assert.match(html, /class="mode-switch" role="group"/);
  assert.match(appJs, /b\.setAttribute\('aria-pressed',String\(selected\)\)/);
  assert.match(appJs, /setAttribute\('aria-pressed',String\(detector\)\)/);
  assert.match(appJs, /setAttribute\('aria-pressed',String\(!detector\)\)/);
  assert.match(appJs, /Mode d’entraînement/);
  assert.match(appJs, /अभ्यास मोड/);
});

test('keyboard focus remains visibly highlighted', () => {
  assert.match(styles, /:focus-visible\s*\{/);
});

test('GitHub Pages publishes the assets needed by the app', () => {
  for (const asset of ['index.html', 'styles.css', 'api-config.js', 'app.js', 'service-worker.js', 'ScamSathi-share.svg']) {
    assert.ok(pagesWorkflow.includes(asset), `GitHub Pages is missing ${asset}`);
  }
});

test('the offline shell caches both separated application assets', () => {
  assert.match(serviceWorker, /['"]\.\/styles\.css['"]/);
  assert.match(serviceWorker, /['"]\.\/app\.js['"]/);
});

test('external links opened in a new tab include noopener protection', () => {
  const externalLinks = [...html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)].map(match => match[0]);
  assert.ok(externalLinks.length > 0);
  assert.ok(externalLinks.every(link => /rel=["'][^"']*noopener/i.test(link)));
});
