import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { applyGalleryOverlay, baseline, galleryPath, payloadPaths, upstreamFile, verifyUpstream } from './web-source.mjs';

const destination = new URL('../entry/src/main/resources/rawfile/pixelworlds/', import.meta.url);
const expectedFiles = new Set(payloadPaths);
const expectedDirectories = new Set(payloadPaths.map(path => posix.dirname(path)).filter(path => path !== '.'));

async function verifyOutput(directory, relative = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = relative + entry.name;
    if (entry.isDirectory() && expectedDirectories.has(path)) {
      await verifyOutput(new URL(path + '/', destination), path + '/');
    } else if (!(entry.isFile() && expectedFiles.has(path))) {
      throw new Error(`Unexpected generated resource: ${path}. Check the contents of ${destination.pathname} before building.`);
    }
  }
}

try {
  verifyUpstream();
  await mkdir(destination, { recursive: true });
  await verifyOutput(destination);
  for (const path of payloadPaths) {
    const source = upstreamFile(path === 'LICENSE.txt' ? 'LICENSE' : path);
    const target = new URL(path, destination);
    await mkdir(new URL('./', target), { recursive: true });
    await writeFile(target, path === galleryPath ? applyGalleryOverlay(source.toString('utf8')) : source);
  }
  console.log(`Packaged ${payloadPaths.length} offline Pixel Worlds resources from ${baseline}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
