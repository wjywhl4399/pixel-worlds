import { resourceManager } from '@kit.LocalizationKit';

export const LOCAL_ORIGIN: string = 'https://pixelworlds.invalid';
export const GALLERY_URL: string = LOCAL_ORIGIN + '/gallery/';
const ROOT: string = 'pixelworlds/';
const POLICY: string = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
  "frame-src 'self'; frame-ancestors 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'";

export function isLocalUrl(url: string): boolean {
  return url === LOCAL_ORIGIN || url.startsWith(LOCAL_ORIGIN + '/');
}

export function assetPath(url: string): string {
  if (!isLocalUrl(url)) return '';
  const tail = url.slice(LOCAL_ORIGIN.length);
  const separator = tail.search(/[?#]/);
  let path: string;
  try {
    path = decodeURIComponent(separator === -1 ? tail : tail.slice(0, separator));
  } catch (_) {
    return '';
  }
  if (path === '') path = '/';
  if (path.endsWith('/')) path += 'index.html';
  const segments = path.slice(1).split('/');
  if (!path.startsWith('/') || segments.some(value => !/^[A-Za-z0-9_.-]+$/.test(value) ||
    value === '.' || value === '..')) return '';
  return segments.join('/');
}

function mimeFor(path: string): string {
  if (path.endsWith('.html')) return 'text/html';
  if (path.endsWith('.js')) return 'application/javascript';
  if (path.endsWith('.txt')) return 'text/plain';
  return '';
}

export class LocalResources {
  private manager: resourceManager.ResourceManager;

  constructor(manager: resourceManager.ResourceManager) {
    this.manager = manager;
  }

  private response(code: number, reason: string, mime: string, data: ArrayBuffer | string): WebResourceResponse {
    const reply = new WebResourceResponse();
    reply.setResponseCode(code);
    reply.setReasonMessage(reason);
    reply.setResponseMimeType(mime);
    reply.setResponseEncoding('UTF-8');
    reply.setResponseHeader([
      { headerKey: 'Content-Security-Policy', headerValue: POLICY },
      { headerKey: 'X-Content-Type-Options', headerValue: 'nosniff' },
      { headerKey: 'Cache-Control', headerValue: 'no-store' }
    ]);
    if (typeof data === 'string') reply.setResponseData(data);
    else reply.setResponseData(data);
    return reply;
  }

  respond(request: WebResourceRequest): WebResourceResponse | null {
    const url = request.getRequestUrl();
    if (url === 'about:blank' || url.startsWith('data:')) return null;
    if (!isLocalUrl(url)) return this.response(403, 'Forbidden', 'text/plain', 'Forbidden');
    const method = request.getRequestMethod();
    if (method !== 'GET' && method !== 'HEAD') {
      return this.response(405, 'Method Not Allowed', 'text/plain', 'Method Not Allowed');
    }
    const path = assetPath(url);
    const mime = mimeFor(path);
    if (mime !== '') {
      try {
        const bytes = this.manager.getRawFileContentSync(ROOT + path);
        const data = method === 'HEAD' ? new ArrayBuffer(0) :
          bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
        return this.response(200, 'OK', mime, data);
      } catch (_) {
        // ArkWeb must never fall through to the network for an absent bundled asset.
      }
    }
    return this.response(404, 'Not Found', 'text/plain', 'Not Found');
  }
}
