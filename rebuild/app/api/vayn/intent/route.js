import { cloudIntentText } from "../../../vayn-ai/cloud-intent.mjs";
import { classifyWithGemma } from "../../../vayn-ai/gemma-server.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

// Per-instance burst protection; the provider's free-plan daily quota is the
// hard service-wide limit. No IPs, user IDs, or natural-language inputs stored.
let windowStart = 0;
let calls = 0;
function allowRequest(now = Date.now()) {
  if (now - windowStart >= 60000) { windowStart = now; calls = 0; }
  return ++calls <= 12;
}
const answer = (label = "unknown", status = 200) => Response.json({ label }, {
  status, headers: { "Cache-Control": "no-store" },
});

export async function POST(request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) return answer("unknown", 400);
  // Stream a bounded request body instead of accepting unbounded JSON input.
  const reader = request.body?.getReader();
  if (!reader) return answer("unknown", 400);
  let size = 0, encoded = "";
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024) { await reader.cancel(); return answer("unknown", 413); }
      encoded += decoder.decode(value, { stream: true });
    }
    encoded += decoder.decode();
    const body = JSON.parse(encoded);
    if (!body || Object.keys(body).length !== 1 || !cloudIntentText(body.text)) return answer();
    if (!allowRequest()) return answer("unknown", 429);
    const label = await classifyWithGemma(body.text, {
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
      apiToken: process.env.CLOUDFLARE_AI_API_TOKEN,
    });
    return answer(label);
  } catch {
    return answer("unknown", 400);
  }
}
