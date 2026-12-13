export type LlmMessage = { role: "system" | "user" | "assistant"; content: string };

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

const UPSTREAM_TIMEOUT_MS = 120_000;

export async function complete(
  messages: LlmMessage[],
  options: { maxTokens: number; temperature: number; json?: boolean },
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL;
  const reasoningEffort = process.env.OPENAI_REASONING_EFFORT;

  if (!apiKey || !model) {
    throw new LlmError("Set OPENAI_API_KEY and OPENAI_MODEL in .env.local, then restart the server.", 500);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: options.maxTokens,
        temperature: options.temperature,
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
        ...(options.json ? { response_format: { type: "json_object" } } : {}),
        messages,
      }),
      // Without a timeout a stalled provider would pin a request forever.
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Provider request failed", error);
    throw new LlmError("The AI provider could not be reached. Try again.", 502);
  }

  if (!upstream.ok) {
    console.error("Provider error", upstream.status, await upstream.text());
    throw new LlmError(
      `The AI provider returned an error (${upstream.status}). Check the server log.`,
      502,
    );
  }

  const data = (await upstream.json()) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
  };
  const choice = data.choices?.[0];
  const reply = choice?.message?.content?.trim() ?? "";
  if (choice?.finish_reason === "length") {
    throw new LlmError("The AI reply was cut off before it finished. Try again.", 502);
  }
  if (!reply) {
    throw new LlmError("The AI returned an empty reply.", 502);
  }
  return reply;
}

export function parseJsonReply(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) {
    console.error("Reply without JSON object:", raw.slice(0, 500));
    throw new LlmError("The AI returned invalid JSON. Try again.", 502);
  }
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    console.error("Unparseable JSON reply:", raw.slice(0, 500));
    throw new LlmError("The AI returned invalid JSON. Try again.", 502);
  }
}
