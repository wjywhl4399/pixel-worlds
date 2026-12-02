import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const baseline = '0c3da8446f8a4fb1182bebc0eab72b0114605ed5';
export const rawGallery = `https://raw.githubusercontent.com/finktheartist/pixel-worlds/${baseline}/gallery/`;
export const galleryPath = 'gallery/index.html';
export const demoIds = ['keep', 'round', 'hoard', 'sage', 'raven', 'sigil'];
export const payloadPaths = [
  'index.html',
  galleryPath,
  ...demoIds.flatMap(id => [`${id}/index.html`, `${id}/${id}.js`]),
  'LICENSE.txt',
];

function git(args) {
  return execFileSync('git', args, { cwd: root, windowsHide: true });
}

export function upstreamFile(path) {
  return git(['show', `${baseline}:${path}`]);
}

export function verifyUpstream() {
  const files = git(['ls-tree', '-rz', '--name-only', baseline]).toString('utf8').split('\0')
    .filter(path => path && path !== '.gitignore');
  const changed = git(['diff', '--name-only', '-z', baseline, '--', ...files]).toString('utf8')
    .split('\0').filter(Boolean);
  if (changed.length) {
    throw new Error(`Upstream sources differ from ${baseline}: ${changed.join(', ')}. Adapt the packaged copy under harmony/.`);
  }
  applyGalleryOverlay(upstreamFile(galleryPath).toString('utf8'));
}

function replaceOnce(html, anchor, replacement) {
  if (html.split(anchor).length !== 2) {
    throw new Error(`Expected exactly one upstream gallery anchor for ${JSON.stringify(anchor)}.`);
  }
  return html.replace(anchor, replacement);
}

export function applyGalleryOverlay(html) {
  const workflow = "const WORKFLOW = { name: 'pixel-worlds', url: new URL('../skills/pixel-worlds/SKILL.md', location.href).href, install: 'npx skills add finktheartist/pixel-worlds' };";
  const publicSources = replaceOnce(html, workflow,
    `const UPSTREAM_GALLERY = '${rawGallery}';\n` + workflow.replace('location.href', 'UPSTREAM_GALLERY'));
  let gallery = replaceOnce(publicSources, 'const it = ITEMS[at], url = new URL(it.file, location.href).href;',
    'const it = ITEMS[at], url = new URL(it.file, UPSTREAM_GALLERY).href;');
  const authors = [
    ['https://x.com/crtvTeknologist', '@crtvTeknologist on X'],
    ['https://www.instagram.com/finktheartist/', '@finktheartist on Instagram'],
    ['https://github.com/finktheartist/pixel-worlds', 'The repo on GitHub'],
  ];
  for (const [url, label] of authors) {
    const anchor = `      <a class="by" href="${url}" target="_blank" rel="noopener">${label} <span aria-hidden="true">&#8599;</span></a>`;
    const link = anchor.replace(' target="_blank"', '');
    const license = label === 'The repo on GitHub' ? '\n      <a class="by" href="../LICENSE.txt">MIT license</a>' : '';
    gallery = replaceOnce(gallery, anchor, link + license);
  }
  return replaceOnce(gallery,
    "how: 'Click the field and type a password. The stronger it is, the more castle you get.'",
    "how: 'Type a sample like Maple42! to build a castle. Use demo text instead of a real password.'");
}
