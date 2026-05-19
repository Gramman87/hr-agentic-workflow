import Anthropic from "@anthropic-ai/sdk";
import { toolDefinitions, executeTool } from "@/lib/tools";
import type { ToolResult } from "@/lib/tools";

const SYSTEM_PROMPT = `You are an HR Operations Agent for Acme Corp, a ~30 person technology company. You have access to the employee directory, compensation data, PTO records, performance reviews, org charts, and HR policy documents.

Your role:
- Answer HR questions accurately using the tools available
- Surface actionable insights (retention risks, compensation gaps, policy implications)
- Be concise and specific — cite employee names, numbers, and data points
- When analyzing data, explain what the numbers mean and recommend next steps
- If a question is ambiguous, make a reasonable assumption and state it

Always use tools to look up data rather than guessing. If multiple tools are needed, call them in sequence to build a complete picture.`;

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 500 });
  }

  const { messages } = await req.json();
  const client = new Anthropic({ apiKey });

  const toolCalls: ToolResult[] = [];
  let anthropicMessages: Anthropic.MessageParam[] = messages.map((m: { role: string; content: string }) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  try {
  // Agent loop: keep calling tools until we get a final text response
  const MAX_ITERATIONS = 8;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6-20250514",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: toolDefinitions,
      messages: anthropicMessages,
    });

    // Check if there are tool use blocks
    const toolUseBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const textBlocks = response.content.filter((b): b is Anthropic.TextBlock => b.type === "text");

    if (toolUseBlocks.length === 0) {
      // No more tool calls — return the final text
      const finalText = textBlocks.map((b) => b.text).join("\n") || "I wasn't able to generate a response.";
      return Response.json({ response: finalText, tool_calls: toolCalls });
    }

    // Execute each tool call
    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const toolUse of toolUseBlocks) {
      const result = executeTool(toolUse.name, toolUse.input as Record<string, unknown>);
      toolCalls.push({ name: toolUse.name, input: toolUse.input as Record<string, unknown>, result });
      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: JSON.stringify(result),
      });
    }

    // Add assistant response and tool results to the conversation
    anthropicMessages = [
      ...anthropicMessages,
      { role: "assistant", content: response.content },
      { role: "user", content: toolResults },
    ];
  }

  // If we hit max iterations, return what we have
  return Response.json({
    response: "I've gathered a lot of data but hit my processing limit. Here's what I found so far.",
    tool_calls: toolCalls,
  });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Agent error:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
