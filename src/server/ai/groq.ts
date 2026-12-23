import "server-only";
import { z } from "zod";
import { AiError, type AiProvider } from "./provider";

const MODEL = "openai/gpt-oss-120b";
const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
  usage: z.object({ total_tokens: z.number() }),
});

/** Undefined without a key: the app works without AI. */
export function groq(): AiProvider | undefined {
  const key = process.env.GROQ_API_KEY;
  if (!key) return undefined;
  return {
    model: MODEL,
    async ask({ system, input, answer }, { maxOutputTokens, signal }) {
      const schema: Record<string, unknown> = z.toJSONSchema(answer);
      delete schema.$schema;
      const body = await post(key, signal, {
        model: MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: input },
        ],
        response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema } },
        max_completion_tokens: maxOutputTokens,
        reasoning_effort: "low",
        include_reasoning: false,
        temperature: 0.2,
      });
      const completion = completionSchema.safeParse(body);
      if (!completion.success) throw new AiError("INVALID_ANSWER");
      const parsed = answer.safeParse(parseJson(completion.data.choices[0]!.message.content));
      if (!parsed.success) throw new AiError("INVALID_ANSWER");
      return { answer: parsed.data, tokens: completion.data.usage.total_tokens };
    },
  };
}

/** Errors never carry the response body, which may repeat text from the repository. */
async function post(key: string, signal: AbortSignal, body: object): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal,
    });
    if (response.ok) return await response.json();
  } catch {
    throw new AiError("UNAVAILABLE");
  }
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after"));
    throw new AiError("RATE_LIMITED", seconds > 0 ? seconds * 1000 : undefined);
  }
  if (response.status === 401 || response.status === 403) console.error("Groq rejected GROQ_API_KEY", response.status);
  if (response.status === 413) throw new AiError("TOO_LARGE");
  // 400 also means that the model failed to follow the schema.
  throw new AiError(response.status === 400 || response.status === 422 ? "INVALID_ANSWER" : "UNAVAILABLE");
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
