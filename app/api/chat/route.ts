import { answerMessage } from "@/lib/evaluate";
import { extractMessage } from "@/lib/message";
import { phraseReply } from "@/lib/phrase";

function jsonReply(reply: string, status = 200) {
  return Response.json(
    {
      reply,
      message: reply,
      content: reply,
      role: "assistant",
    },
    { status },
  );
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const message = extractMessage(body);
  if (!message.trim()) {
    return jsonReply(answerMessage(""), 400);
  }
  const reply = await phraseReply(answerMessage(message));
  return jsonReply(reply);
}

export async function GET(request: Request) {
  const message = new URL(request.url).searchParams.get("message") ?? "What pile is Q-111?";
  const reply = await phraseReply(answerMessage(message));
  return jsonReply(reply);
}
