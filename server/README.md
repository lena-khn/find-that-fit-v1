# Adjust photo renderer

The phone uploads the original photo once. Crop, rotation, and enhance stay as edit state. This service applies that state to the original at full resolution. Item matching uses the edited JPEG. Colour descriptors use the denoised image from before contrast, sharpen, and saturation.

## Run

```bash
cd server
npm install
npm test
npm start
```

The server listens on port 8787. Point the app at it with `EXPO_PUBLIC_PHOTO_API_URL=http://127.0.0.1:8787`.

## API

`POST /v1/photos` with multipart field `file`. JPEG, PNG, WebP, or HEIC. Maximum 15 MB.

```json
{ "photo_id": "…", "width": 3024, "height": 4032 }
```

`width` and `height` are after EXIF orientation.

`POST /v1/photos/{photo_id}/render`

```json
{
  "rotation_deg": 90,
  "flip_h": false,
  "crop": { "x": 0.1, "y": 0.05, "w": 0.8, "h": 0.9 },
  "aspect": "4:5",
  "enhance": true
}
```

`rotation_deg` is 90° steps plus a straighten angle within -45° to +45° of the nearest step. `crop` is normalized to the rotated image. The response is cached by a hash of `photo_id` and that state.

```json
{ "edited_url": "…", "colour_url": "…", "width": 1600, "height": 2000 }
```

`edited_url` is the image detection should see. `colour_url` is the denoised frame without the contrast boost.

## Order

1. Read EXIF, auto-orient, and drop EXIF on the way out.
2. Flip horizontally when `flip_h` is set.
3. Rotate about the centre. Right angles are a pixel copy. Other angles use Lanczos3 and expand the canvas, then the largest inscribed rectangle is kept so the corners are not empty.
4. Crop. Left and top are floored, width and height are rounded, then clamped. Fixed ratios are snapped to within 1 px. Crops under 64 px are rejected.
5. When enhance is on: bilateral denoise (radius 1), luminance auto-levels from the 1st to the 99th percentile, CLAHE on L in LAB (clip 2.0, 8×8 tiles), unsharp mask (radius 1, amount 0.5), saturation +8%. Hue is not shifted. A short side under 800 px is upscaled 2× with Lanczos, never past 2048 px.
6. The longest side is capped at 2048 px.
7. Encode JPEG quality 90, 4:4:4.

## Storage

Files land in `server/data` and are served with signed URLs. Set `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and optional `S3_ENDPOINT` to use S3-compatible storage instead. No extra client library is required.

Sharp is the only dependency. Denoise and CLAHE run in this process so a separate OpenCV worker is not required.

## Item detection

`POST /v1/detect` accepts the same image uploads. The long side is reduced to 1024 px in memory. Live preview frames are not saved. The response is only `{ items, rejected_count }`. Rejected objects, including furniture, food, pets and faces, are not returned.

A pill is possible only for the wearable whitelist. Clothing and footwear need confidence >= 0.60 and a box of at least 3% of the image. Jewelry and accessories need >= 0.50 and 0.4%. Boxes that sit more than 60% outside the frame, duplicates above IoU 0.5, and anything past 8 items are dropped. Product photos and screenshots are kept even when the garment is not being worn.

Each kept item includes a colour, pattern, material, sleeve, neckline, and length when those can be read, a 32-number visual embedding, and part boxes for neckline, sleeves, bodice, waist, hem, collar, or pattern. Exact product matches are a separate ranking step: they need the same category, no conflicting colour or structure, and either a very high embedding similarity or a top visual hit whose title states the colour. Uncertain rows stay close or similar.

Labeled match pairs live in JSONL (`image`, `crop`, `category`, `attributes`, `product_id`, `relation`). `node src/fashion-train.js data/fashion-samples.example.jsonl` fits the exact-match cosine gate. Ship a higher threshold when that precision is still 1.

Set `FASHION_VISION_URL` to an OpenAI-compatible vision endpoint. Optional: `FASHION_VISION_KEY`, `FASHION_VISION_MODEL`. The check uses temperature 0 and JSON only. Without that endpoint the detector returns no items, so the camera does not invent a pill.

`POST /v1/photos/{photo_id}/analyze` applies the saved edit, then decides `ok`, `no_item_detected`, `item_not_relevant`, or `low_quality`. Product matching is not called unless the status is `ok`. A low-confidence guess is never substituted.
