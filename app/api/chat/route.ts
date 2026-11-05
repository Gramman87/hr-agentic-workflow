import { runAgent, type ChatMessage } from "@/lib/agent";
import { validateMessages } from "@/lib/validate";

export const maxDuration = 60;

export async function POST(req: Request) {
  let messages: unknown;
  try {
    ({ messages } = await req.json());
  } catch {
    return Response.json({ error: "Request body must be JSON" }, { status: 400 });
  }
  const invalid = validateMessages(messages);
  if (invalid) return Response.json({ error: invalid }, { status: 400 });

  try {
    return Response.json(await runAgent(messages as ChatMessage[]));
  } catch (err) {
    // Details go to the log. Internals don't belong in a public response.
    console.error("Chat failed:", err);
    return Response.json({ error: "Something went wrong answering that." }, { status: 500 });
  }
}
