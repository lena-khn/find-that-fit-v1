import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';

import { renderEdit } from './render.js';
import { fail } from './validate.js';

export function createService(storage) {
  const photos = new Map();
  const renders = new Map();

  return {
    async saveOriginal(bytes, type) {
      const id = randomUUID();
      const key = `originals/${id}`;
      await storage.put(key, bytes, type);
      const meta = await sharp(bytes, { failOn: 'none' }).rotate().metadata();
      const record = { key, type, width: meta.width, height: meta.height };
      photos.set(id, record);
      return { photo_id: id, width: record.width, height: record.height };
    },

    async readOriginal(photoId) {
      const photo = photos.get(photoId);
      if (!photo) fail(404, 'not_found');
      return storage.get(photo.key);
    },

    async render(photoId, edit) {
      const photo = photos.get(photoId);
      if (!photo) fail(404, 'not_found');
      const canonical = canonicalize(edit);
      const hash = createHash('sha256').update(`${photoId}:${JSON.stringify(canonical)}`).digest('hex');
      const cached = renders.get(hash);
      if (cached) return cached;
      const original = await storage.get(photo.key);
      const rendered = await renderEdit(original, canonical);
      const editedKey = `edited/${hash}.jpg`;
      const colourKey = `colour/${hash}.jpg`;
      await storage.put(editedKey, rendered.edited, 'image/jpeg');
      await storage.put(colourKey, rendered.colour, 'image/jpeg');
      const body = {
        edited_url: await Promise.resolve(storage.signedUrl(editedKey)),
        colour_url: await Promise.resolve(storage.signedUrl(colourKey)),
        width: rendered.width,
        height: rendered.height,
      };
      renders.set(hash, body);
      return body;
    },
  };
}

function canonicalize(edit) {
  const round = (value) => Math.round(value * 1e6) / 1e6;
  return {
    aspect: edit.aspect,
    crop: { x: round(edit.crop.x), y: round(edit.crop.y), w: round(edit.crop.w), h: round(edit.crop.h) },
    enhance: edit.enhance,
    flip_h: edit.flip_h,
    rotation_deg: round(edit.rotation_deg),
  };
}
