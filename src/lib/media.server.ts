/**
 * Media generation for rendered lesson videos: scene images and narration audio.
 * Runs server-side only; LOVABLE_API_KEY never reaches the browser.
 */
import { AIError } from "./ai.server";

const BASE_URL = "https://ai.gateway.lovable.dev/v1";
const TTS_MODEL = "google/gemini-3.1-flash-tts-preview";
const TTS_VOICE = "Kore";
const IMAGE_MODEL = "openai/gpt-image-2.5-sunburst";

function key(): string {
  const k = process.env["LOVABLE_API_KEY"];
  if (!k) throw new AIError("Video generation is not configured: the AI key is missing on the server.", 401);
  return k;
}

async function failFrom(res: Response, what: string): Promise<never> {
  const raw = await res.text().catch(() => "");
  let msg = "";
  try {
    msg = (JSON.parse(raw) as { error?: { message?: string }; message?: string }).error?.message ?? "";
  } catch {
    msg = raw.slice(0, 200);
  }
  if (res.status === 429) throw new AIError(`The ${what} service is busy. Please try again in a moment.`, 429);
  if (res.status === 402) throw new AIError("AI credits have run out. Add credits to generate videos.", 402);
  if (res.status === 403) throw new AIError(msg || `The ${what} request was blocked.`, 403);
  throw new AIError(`${what} generation failed (${res.status}). ${msg}`.trim(), res.status >= 500 ? 502 : res.status);
}

function toBase64(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64");
}

export async function generateNarration(text: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: TTS_MODEL,
      contents: [{ role: "user", parts: [{ text: `Say in a clear, warm teacher voice: ${text}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } },
      },
      stream_format: "audio",
    }),
  });
  if (!res.ok) await failFrom(res, "Voice-over");
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 1000) throw new AIError("Voice-over came back empty. Please try again.", 502);
  return toBase64(buf);
}

export async function generateSceneImage(prompt: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      prompt: `Clean, friendly flat educational illustration, soft colors, 16:9 composition, no text or letters. ${prompt}`,
      size: "1536x1024",
      quality: "low",
      output_format: "jpeg",
    }),
  });
  if (!res.ok) await failFrom(res, "Image");
  const json = (await res.json()) as { data?: Array<{ b64_json?: string }> };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new AIError("The image service returned no picture. Please try again.", 502);
  return b64;
}
