import { createServer } from 'node:http';

import { analyzeFashion } from './fashion-analyze.js';
import { detectFashion } from './fashion-detect.js';
import { renderEdit } from './render.js';
import { createVisionDetector } from './fashion-vision.js';
import { createService } from './service.js';
import { createStorage } from './storage.js';
import { assertUpload, parseEdit } from './validate.js';

const env = process.env;
const storage = createStorage(env);
const photos = createService(storage);
const port = Number(env.PORT || 8787);

const server = createServer(async (request, response) => {
  try {
    setCors(request, response);
    if (request.method === 'OPTIONS') {
      response.writeHead(204);
      response.end();
      return;
    }
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (request.method === 'POST' && url.pathname === '/v1/detect') {
      const bytes = await readFilePart(request);
      assertUpload(bytes);
      const detected = await detectFashion(bytes, detectorFor(env));
      send(response, 200, { items: detected.items, rejected_count: detected.rejected_count });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/v1/photos') {
      const bytes = await readFilePart(request);
      const type = assertUpload(bytes);
      const saved = await photos.saveOriginal(bytes, type);
      send(response, 201, saved);
      return;
    }
    const analyzeMatch = url.pathname.match(/^\/v1\/photos\/([^/]+)\/analyze$/);
    if (request.method === 'POST' && analyzeMatch) {
      const edit = parseEdit(JSON.parse((await readBody(request)).toString('utf8') || '{}'));
      const original = await photos.readOriginal(decodeURIComponent(analyzeMatch[1]));
      const rendered = await renderEdit(original, edit);
      const analysis = await analyzeFashion(rendered.edited, detectorFor(env));
      send(response, 200, analysis);
      return;
    }
    const renderMatch = url.pathname.match(/^\/v1\/photos\/([^/]+)\/render$/);
    if (request.method === 'POST' && renderMatch) {
      const edit = parseEdit(JSON.parse((await readBody(request)).toString('utf8') || '{}'));
      const rendered = await photos.render(decodeURIComponent(renderMatch[1]), edit);
      send(response, 200, rendered);
      return;
    }
    const fileMatch = url.pathname.match(/^\/v1\/files\/(.+)$/);
    if (request.method === 'GET' && fileMatch && storage.kind === 'local') {
      const key = decodeURIComponent(fileMatch[1]);
      if (!storage.verify(key, url.searchParams.get('exp'), url.searchParams.get('sig'))) {
        send(response, 403, { error: 'invalid_signature' });
        return;
      }
      const bytes = await storage.get(key);
      response.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': bytes.length, 'Cache-Control': 'private, max-age=300' });
      response.end(bytes);
      return;
    }
    send(response, 404, { error: 'not_found' });
  } catch (error) {
    const status = error.status || 500;
    send(response, status, { error: error.code || error.message || 'failed' });
  }
});

server.listen(port, () => {
  process.stdout.write(`photo server listening on ${port}\n`);
});

function detectorFor(env) {
  if (!env.FASHION_VISION_URL) {
    return {
      async propose() {
        return [];
      },
      async verify() {
        return { is_fashion: false, category: 'none', confidence: 0 };
      },
    };
  }
  return createVisionDetector(env);
}

function setCors(request, response) {
  response.setHeader('Access-Control-Allow-Origin', request.headers.origin || '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Max-Age', '86400');
}

function send(response, status, body) {
  const payload = Buffer.from(JSON.stringify(body));
  response.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': payload.length });
  response.end(payload);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > 16 * 1024 * 1024) {
        reject(Object.assign(new Error('file_too_large'), { status: 413, code: 'file_too_large' }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

async function readFilePart(request) {
  const body = await readBody(request);
  const type = request.headers['content-type'] || '';
  if (!type.includes('multipart/form-data')) return body;
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(type);
  if (!match) return body;
  const boundary = Buffer.from(`--${match[1] || match[2]}`);
  let cursor = body.indexOf(boundary);
  while (cursor !== -1) {
    const start = cursor + boundary.length;
    if (body[start] === 45 && body[start + 1] === 45) break;
    const headerEnd = body.indexOf('\r\n\r\n', start);
    if (headerEnd === -1) break;
    const headers = body.subarray(start, headerEnd).toString('utf8');
    const next = body.indexOf(boundary, headerEnd + 4);
    const end = next === -1 ? body.length : next - 2;
    if (/filename=/i.test(headers)) return body.subarray(headerEnd + 4, end);
    cursor = next;
  }
  const error = new Error('empty_file');
  error.status = 400;
  error.code = 'empty_file';
  throw error;
}
