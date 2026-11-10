import { categoryList } from './fashion-policy.js';

const LIST = categoryList().join(', ');

const FIELDS = '{"color":"black|white|grey|brown|beige|red|blue|pink|green|unknown","pattern":"solid|striped|floral|plaid|graphic|patterned","material":"cotton|denim|leather|wool|silk|knit|unknown","sleeve":"sleeveless|short|long|unknown","neckline":"crew|v|mock|turtleneck|scoop|collar|square|halter|unknown","length":"cropped|mini|midi|maxi|short|regular|long|unknown","style":["short tags"]}';

export function verificationInstruction() {
  return `You see a cropped product photo, outfit, or screenshot. Decide whether it shows clothing, footwear, a bag, jewelry, or an accessory. Flat lays and unworn product shots count. Answer with JSON {"is_fashion": boolean, "category": one of [${LIST}] or "none", "confidence": 0-1, "attributes": ${FIELDS}}. Use "unknown" when a field is unclear. If it is furniture, food, a pet, a face, or a screen with no garment, answer is_fashion=false.`;
}

export function detectionInstruction() {
  return `Find wearable fashion items: tops, bottoms, dresses, outerwear, shoes, bags, and accessories. Include garments in outfit photos, product shots, and screenshots. Answer with JSON {"items":[{"category": one of [${LIST}], "confidence": 0-1, "box": {"x":0-1,"y":0-1,"w":0-1,"h":0-1}, "attributes": ${FIELDS}}]}. Use a tight box around each garment. Omit furniture, food, pets, faces, phones, and background. If none are visible, return {"items":[]}.`;
}

export function createVisionDetector(env) {
  return {
    async propose(image) {
      const parsed = await ask(env, image.jpeg, detectionInstruction());
      return Array.isArray(parsed?.items) ? parsed.items.map((item) => ({ ...item, label: item.category })) : [];
    },
    async verify(crop) {
      const parsed = await ask(env, crop, verificationInstruction());
      return {
        is_fashion: parsed?.is_fashion === true,
        category: typeof parsed?.category === 'string' ? parsed.category : 'none',
        confidence: Number(parsed?.confidence),
        attributes: parsed?.attributes,
      };
    },
  };
}

async function ask(env, jpeg, instruction) {
  const response = await fetch(env.FASHION_VISION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(env.FASHION_VISION_KEY ? { Authorization: `Bearer ${env.FASHION_VISION_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: env.FASHION_VISION_MODEL || 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: instruction },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` } },
          ],
        },
      ],
    }),
  });
  if (!response.ok) return null;
  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content;
  if (typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
