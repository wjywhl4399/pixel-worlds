import assert from 'node:assert/strict';
import test from 'node:test';
import { applyGalleryOverlay, demoIds, galleryPath, payloadPaths, rawGallery, upstreamFile } from '../tools/web-source.mjs';

test('packaged gallery uses pinned public sources for copied prompts and includes an offline license link', () => {
  const source = upstreamFile(galleryPath).toString('utf8');
  const html = applyGalleryOverlay(source);
  assert.ok(html.includes(`const UPSTREAM_GALLERY = '${rawGallery}';`));
  assert.match(html, /new URL\('\.\.\/skills\/pixel-worlds\/SKILL\.md', UPSTREAM_GALLERY\)/);
  assert.match(html, /new URL\(it\.file, UPSTREAM_GALLERY\)/);
  assert.match(html, /href="\.\.\/LICENSE\.txt">MIT license<\/a>/);
  assert.match(html, /Use demo text instead of a real password\./);
  assert.equal([...html.matchAll(/<a class="by" href="https:\/\/[^"]+" rel="noopener">/g)].length, 3);
  assert.doesNotMatch(html, /new URL\(it\.file, location\.href\)/);
  assert.throws(() => applyGalleryOverlay(source + source), /exactly one upstream gallery anchor/);
});

test('all gallery controls can load both an offline document and their custom element script', () => {
  const gallery = upstreamFile(galleryPath).toString('utf8');
  const embedded = [...gallery.matchAll(/src: '\.\.\/([^/]+)\/\?embed=1'/g)].map(match => match[1]);
  assert.deepEqual(embedded, demoIds);
  for (const id of embedded) {
    assert.ok(payloadPaths.includes(`${id}/index.html`));
    assert.ok(payloadPaths.includes(`${id}/${id}.js`));
    assert.ok(upstreamFile(`${id}/index.html`).toString('utf8').includes(`<script src="${id}.js"></script>`));
  }
  assert.ok(payloadPaths.includes('LICENSE.txt'));
});
