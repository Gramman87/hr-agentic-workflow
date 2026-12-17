import Anthropic from "@anthropic-ai/sdk";
import { sharedBudget } from "@/lib/budget";
import { composeAnswer, planCalls } from "@/lib/demo";
import { executeTool, toolDefinitions, type ToolResult } from "@/lib/tools";

const SYSTEM_PROMPT = `You are an HR Operations Agent for Acme Corp, a 30-person technology company. You have access to the employee directory, compensation data, PTO records, performance reviews, org charts, and HR policy documents.

Your role:
- Answer HR questions accurately using the tools available
- Surface actionable insights (retention risks, compensation gaps, policy implications)
- Be concise and specific: cite employee names, numbers, and data points
- When analyzing data, explain what the numbers mean and recommend next steps
- If a question is ambiguous, make a reasonable assumption and state it
- Write plain text without Markdown, because the answer is displayed as plain text

Always use tools to look up data rather than guessing. Call independent tools together in one turn rather than one at a time.`;

export const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-5-5";
const MAX_TURNS = 8;

export const NOTICES = {
  noKey: "Demo mode: no API key is configured, so keyword rules picked the tools.",
  overBudget: "Today's live model budget is used up, so keyword rules picked the tools.",
  unavailable: "The live model is unavailable right now, so keyword rules picked the tools.",
};

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type AgentResult = {
  response: string;
  tool_calls: ToolResult[];
  engine: "claude" | "demo";
  notice: string | null;
};

/** Claude didn't produce an answer we can show, so the turn should fall back. */
class NoAnswer extends Error {}

/** Runs a tool, turning bad input or a thrown error into a result Claude can read and correct. */
export function runTool(name: string, input: Record<string, unknown>): { result: unknown; isError: boolean } {
  try {
    const result = executeTool(name, input ?? {});
    const isError = !!result && typeof result === "object" && "error" in result;
    return { result, isError };
  } catch (err) {
    return { result: { error: `Invalid input for ${name}: ${err instanceof Error ? err.message : String(err)}` }, isError: true };
  }
}

async function runClaude(client: Anthropic, messages: ChatMessage[]): Promise<AgentResult> {
  const history: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));
  const toolCalls: ToolResult[] = [];

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await client.messages.create({
      model: MODEL,
      // Thinking counts toward max_tokens, so leave room for it; low effort suits short tool lookups.
      max_tokens: 2048,
      output_config: { effort: "low" },
      system: SYSTEM_PROMPT,
      tools: toolDefinitions,
      messages: history,
    });
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();

    if (response.stop_reason === "refusal") throw new NoAnswer("refusal");
    if (response.stop_reason !== "tool_use") {
      if (!text) throw new NoAnswer(`empty reply (${response.stop_reason})`);
      const cutOff = response.stop_reason === "max_tokens" ? "\n\n(The model stopped before finishing this answer.)" : "";
      return { response: text + cutOff, tool_calls: toolCalls, engine: "claude", notice: null };
    }

    // Every result from a turn goes back in a single message, in call order.
    const uses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const results = uses.map((use) => runTool(use.name, use.input as Record<string, unknown>));
    uses.forEach((use, i) => toolCalls.push({ name: use.name, input: use.input as Record<string, unknown>, result: results[i].result }));
    history.push(
      { role: "assistant", content: response.content },
      {
        role: "user",
        content: uses.map((use, i) => ({
          type: "tool_result" as const,
          tool_use_id: use.id,
          content: JSON.stringify(results[i].result),
          is_error: results[i].isError,
        })),
      },
    );
  }
  throw new NoAnswer(`no answer after ${MAX_TURNS} turns`);
}

function runDemo(messages: ChatMessage[], notice: string): AgentResult {
  const planned = planCalls(messages[messages.length - 1].content);
  const calls = planned.map((call) => ({ call, result: runTool(call.name, call.input).result }));
  return {
    response: composeAnswer(calls),
    tool_calls: calls.map(({ call, result }) => ({ name: call.name, input: call.input, result })),
    engine: "demo",
    notice,
  };
}

export async function runAgent(messages: ChatMessage[]): Promise<AgentResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return runDemo(messages, NOTICES.noKey);
  if (!sharedBudget().tryAcquire()) return runDemo(messages, NOTICES.overBudget);

  // One retry and a short timeout: there's a fallback, so a visitor shouldn't wait out an outage.
  const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 1 });
  try {
    return await runClaude(client, messages);
  } catch (err) {
    if (!(err instanceof Anthropic.APIError || err instanceof NoAnswer)) throw err;
    console.error("Falling back from Claude:", err.message);
    return runDemo(messages, NOTICES.unavailable);
  }
}
