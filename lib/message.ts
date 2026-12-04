export function extractMessage(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const record = body as Record<string, unknown>;
  if (typeof record.message === "string") return record.message;
  if (typeof record.input === "string") return record.input;
  if (typeof record.query === "string") return record.query;
  if (!Array.isArray(record.messages)) return "";

  const messages = [...record.messages].reverse();
  for (const message of messages) {
    if (!message || typeof message !== "object") continue;
    const item = message as { role?: string; content?: unknown };
    if (item.role === "system") continue;
    if (typeof item.content === "string") return item.content;
    if (Array.isArray(item.content)) {
      return item.content
        .map((part) => {
          if (typeof part === "string") return part;
          if (part && typeof part === "object" && "text" in part) {
            const text = (part as { text?: unknown }).text;
            return typeof text === "string" ? text : "";
          }
          return "";
        })
        .join(" ")
        .trim();
    }
  }
  return "";
}
