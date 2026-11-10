import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function createStorage(env) {
  if (env.S3_BUCKET) return createS3Storage(env);
  return createLocalStorage(env);
}

export function createLocalStorage(env) {
  const root = env.PHOTO_DATA_DIR || path.join(process.cwd(), 'data');
  const secret = env.PHOTO_SIGNING_SECRET || 'findthatfit-dev-signing-key';
  const base = (env.PHOTO_PUBLIC_BASE || `http://127.0.0.1:${env.PORT || 8787}`).replace(/\/$/, '');
  return {
    kind: 'local',
    async put(key, bytes) {
      const file = path.join(root, key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
    },
    async get(key) {
      return readFile(path.join(root, key));
    },
    signedUrl(key, seconds = 60 * 60) {
      const exp = Math.floor(Date.now() / 1000) + seconds;
      const sig = sign(secret, `${key}.${exp}`);
      return `${base}/v1/files/${encodeURIComponent(key)}?exp=${exp}&sig=${sig}`;
    },
    verify(key, exp, sig) {
      const expires = Number(exp);
      if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false;
      const expected = sign(secret, `${key}.${expires}`);
      const left = Buffer.from(expected);
      const right = Buffer.from(String(sig || ''));
      return left.length === right.length && timingSafeEqual(left, right);
    },
  };
}

function sign(secret, value) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

export function createS3Storage(env) {
  const bucket = env.S3_BUCKET;
  const region = env.S3_REGION || 'us-east-1';
  const endpoint = (env.S3_ENDPOINT || `https://s3.${region}.amazonaws.com`).replace(/\/$/, '');
  const accessKey = env.S3_ACCESS_KEY || '';
  const secretKey = env.S3_SECRET_KEY || '';
  return {
    kind: 's3',
    async put(key, bytes, type = 'image/jpeg') {
      const url = await presign(endpoint, region, accessKey, secretKey, bucket, key, 'PUT', 300);
      const response = await fetch(url, { method: 'PUT', headers: { 'Content-Type': type }, body: bytes });
      if (!response.ok) throw new Error(`s3_put_${response.status}`);
    },
    async get(key) {
      const url = await presign(endpoint, region, accessKey, secretKey, bucket, key, 'GET', 300);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`s3_get_${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    },
    signedUrl(key, seconds = 60 * 60) {
      return presign(endpoint, region, accessKey, secretKey, bucket, key, 'GET', seconds);
    },
  };
}

function presign(endpoint, region, accessKey, secretKey, bucket, key, method, seconds) {
  const host = new URL(endpoint).host;
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${region}/s3/aws4_request`;
  const credential = `${accessKey}/${scope}`;
  const signedHeaders = 'host';
  const canonicalUri = `/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const query = new URLSearchParams({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': credential,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(seconds),
    'X-Amz-SignedHeaders': signedHeaders,
  });
  const canonicalQuery = [...query.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, value]) => `${encodeRFC3986(name)}=${encodeRFC3986(value)}`)
    .join('&');
  const canonical = `${method}\n${canonicalUri}\n${canonicalQuery}\nhost:${host}\n\n${signedHeaders}\nUNSIGNED-PAYLOAD`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonical)}`;
  const signature = hmac(signingKey(secretKey, date, region, 's3'), stringToSign).toString('hex');
  return `${endpoint}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

function encodeRFC3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function hmac(key, value) {
  return createHmac('sha256', key).update(value).digest();
}

function signingKey(secret, date, region, service) {
  const dated = hmac(`AWS4${secret}`, date);
  const regional = hmac(dated, region);
  const serviceKey = hmac(regional, service);
  return hmac(serviceKey, 'aws4_request');
}
