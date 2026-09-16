/**
 * AI provider service.
 *
 * Every AI text call in Learnify AI goes through this single module, so the
 * provider can be swapped (Lovable AI Gateway -> OpenAI -> Anthropic -> ...)
 * without touching any feature code.
 */

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const DEFAULT_MODEL = "google/gemini-3.8-flash";

export class AIError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

function apiKey(): string {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) {
    throw new AIError(
      "AI is not configured. Add the AI key to the server environment and try again.",
      401,
    );
  }
  return key;
}

function friendlyError(status: number, raw: string): AIError {
  if (status === 429) {
    return new AIError("The AI service is busy right now. Please try again in a moment.", 429);
  }
  if (status === 402) {
    return new AIError("AI credits have run out. Add credits to continue generating content.", 402);
  }
  if (status === 403) {
    return new AIError("AI access is blocked for this workspace.", 403);
  }
  return new AIError(raw || "The AI service could not complete this request.", status);
}

export async function callAIText(params: {
  system: string;
  prompt: string;
  model?: string;
}): Promise<string> {
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({
      model: params.model ?? DEFAULT_MODEL,
      messages: [
        { role: "system", content: params.system },
        { role: "user", content: params.prompt },
      ],
    }),
  });

  if (!res.ok) {
    throw friendlyError(res.status, await res.text().catch(() => ""));
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) throw new AIError("The AI returned an empty response. Please try again.");
  return text;
}

/** Calls the model and parses a JSON object out of the response. */
export async function callAIJson<T>(params: {
  system: string;
  prompt: string;
  model?: string;
}): Promise<T> {
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({
      model: params.model ?? DEFAULT_MODEL,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `${params.system}\n\nAlways reply with a single valid JSON object and nothing else.`,
        },
        { role: "user", content: params.prompt },
      ],
    }),
  });

  if (!res.ok) {
    throw friendlyError(res.status, await res.text().catch(() => ""));
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = json.choices?.[0]?.message?.content ?? "";
  return parseJson<T>(raw);
}

export function parseJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        /* fall through */
      }
    }
    throw new AIError("The AI response could not be read. Please try again.");
  }
}
