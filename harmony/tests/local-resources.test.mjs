import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import { payloadPaths } from '../tools/web-source.mjs';

class WebResponse {
  setResponseData(body) { this.body = body; }
  setResponseCode(status) { this.status = status; }
  setResponseMimeType(mime) { this.mime = mime; }
  setResponseHeader(headers) { this.headers = headers; }
  setResponseEncoding() {}
  setReasonMessage() {}
}

const source = readFileSync(new URL('../entry/src/main/ets/platform/LocalResources.ets', import.meta.url), 'utf8')
  .replace(/^import .+$/m, '')
  .replace(/^export /gm, '');
const { assetPath, LocalResources, LOCAL_ORIGIN } = vm.runInNewContext(
  stripTypeScriptTypes(source) + '\n({ assetPath, LocalResources, LOCAL_ORIGIN })',
  { WebResourceResponse: WebResponse },
);
const request = (url, method = 'GET') => ({ getRequestUrl: () => url, getRequestMethod: () => method });

test('maps the gallery and all six same-origin demo frames to packaged paths', () => {
  assert.equal(assetPath(LOCAL_ORIGIN), 'index.html');
  assert.equal(assetPath(LOCAL_ORIGIN + '/gallery/#keep'), 'gallery/index.html');
  const resources = new LocalResources({
    getRawFileContentSync(path) {
      assert.equal(path.startsWith('pixelworlds/'), true);
      if (!payloadPaths.includes(path.slice('pixelworlds/'.length))) throw Error('Not packaged');
      return new Uint8Array([4, 8, 15]);
    },
  });
  for (const path of payloadPaths.filter(path => path.endsWith('/index.html'))) {
    const frameUrl = LOCAL_ORIGIN + '/' + path.replace('index.html', '') + '?embed=1';
    assert.equal(assetPath(frameUrl), path);
    const reply = resources.respond(request(frameUrl));
    assert.equal(reply.status, 200);
    assert.equal(reply.mime, 'text/html');
    const policy = reply.headers.find(header => header.headerKey === 'Content-Security-Policy').headerValue;
    assert.match(policy, /frame-src 'self'; frame-ancestors 'self'/);
  }
  assert.equal(resources.respond(request(LOCAL_ORIGIN + '/keep/keep.js')).mime, 'application/javascript');
  assert.equal(resources.respond(request(LOCAL_ORIGIN + '/LICENSE.txt', 'HEAD')).body.byteLength, 0);
});

test('refuses outside origins, unsafe paths and writes without a resource lookup', () => {
  let lookups = 0;
  const resources = new LocalResources({
    getRawFileContentSync() { lookups++; throw Error('No file'); },
  });
  assert.equal(resources.respond(request('https://pixelworlds.invalid.example/gallery/')).status, 403);
  assert.equal(resources.respond(request(LOCAL_ORIGIN + '/gallery/', 'POST')).status, 405);
  for (const path of ['/gallery/../gallery/index.html', '/%2e%2e/keep/keep.js', '/gallery/%5cindex.html', '/%zz/index.html']) {
    assert.equal(assetPath(LOCAL_ORIGIN + path), '');
    assert.equal(resources.respond(request(LOCAL_ORIGIN + path)).status, 404);
  }
  assert.equal(lookups, 0);
});
