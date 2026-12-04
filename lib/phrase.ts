const BASE_URL =
  "https://rxxwmyrh6f6rntlrs6hqtsgpau0fzoim.lambda-url.us-east-1.on.aws/v1";

function preservesFacts(codeReply: string, modelReply: string): boolean {
  const lines = codeReply
    .split("\n")
    .filter((line) => /^(Pile|Reason|Rule card IDs|Due date):/.test(line));
  return lines.every((line) => modelReply.includes(line));
}

export async function phraseReply(codeReply: string): Promise<string> {
  const apiKey = process.env.BLOCKCONVEY_API_KEY;
  if (!apiKey) return codeReply;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "blockconvey-research",
        thinking: false,
        messages: [
          {
            role: "system",
            content:
              "Phrase this claims-desk answer. Keep every line that starts with Pile, Reason, Rule card IDs, or Due date exactly as written. You may rephrase only the Next step line. Do not decide coverage, payment, denial, or settlement. Do not give legal advice. Do not change a date or a pass or fail result.",
          },
          { role: "user", content: codeReply },
        ],
      }),
    });
    if (!response.ok) return codeReply;
    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text || !preservesFacts(codeReply, text)) return codeReply;
    return text;
  } catch {
    return codeReply;
  } finally {
    clearTimeout(timer);
  }
}
