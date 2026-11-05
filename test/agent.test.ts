import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { POST } from "../app/api/chat/route";
import { runAgent, type ChatMessage } from "../lib/agent";
import { resetSharedBudget } from "../lib/budget";
import { composeAnswer, planCalls } from "../lib/demo";
import { FakeAnthropic, message, text, toolUse } from "./fakeAnthropic";

const ask = (q: string): ChatMessage[] => [{ role: "user", content: q }];
const fake = new FakeAnthropic();

before(async () => {
  process.env.ANTHROPIC_BASE_URL = await fake.start();
  mock.method(console, "error", () => {});
});

after(async () => {
  await fake.stop();
  mock.restoreAll();
});

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  delete process.env.CLAUDE_DAILY_LIMIT;
  fake.requests.length = 0;
  fake.replies = [];
  resetSharedBudget();
});

describe("Claude engine", () => {
  it("runs tools and answers from them, with every result in one message", async () => {
    fake.replies = [
      message("tool_use", toolUse("t1", "check_pto", {}), toolUse("t2", "get_retention_risks", { department: "Engineering" })),
      message("end_turn", text("PTO looks fine.")),
    ];

    const result = await runAgent(ask("PTO?"));

    assert.equal(result.engine, "claude");
    assert.equal(result.response, "PTO looks fine.");
    assert.deepEqual(result.tool_calls.map((c) => c.name), ["check_pto", "get_retention_risks"]);
    const sent = fake.requests[1].messages;
    assert.equal(sent.length, 3);
    assert.deepEqual((sent[2].content as { tool_use_id: string }[]).map((r) => r.tool_use_id), ["t1", "t2"]);
    assert.match(fake.requests[0].system!, /plain text/);
  });

  it("sends bad tool input back to Claude as an error instead of failing the chat", async () => {
    fake.replies = [message("tool_use", toolUse("t1", "search_policies", {})), message("end_turn", text("Which policy?"))];

    const result = await runAgent(ask("policy?"));

    assert.equal(result.response, "Which policy?");
    const [toolResult] = fake.requests[1].messages[2].content as { is_error: boolean }[];
    assert.equal(toolResult.is_error, true);
  });

  it("marks an answer that hit the token limit", async () => {
    fake.replies = [message("max_tokens", text("Half an ans"))];

    assert.match((await runAgent(ask("q"))).response, /^Half an ans[\s\S]*stopped before finishing/);
  });
});

describe("fallback to the rule-based engine", () => {
  const question = "Who are the retention risks in Engineering?";

  it("answers with real tool results when there's no key", async () => {
    delete process.env.ANTHROPIC_API_KEY;

    const result = await runAgent(ask(question));

    assert.equal(result.engine, "demo");
    assert.match(result.notice!, /no API key/);
    assert.deepEqual(result.tool_calls, [{ name: "get_retention_risks", input: { department: "Engineering" }, result: result.tool_calls[0].result }]);
    assert.match(result.response, /people meet the retention-risk rules/);
    assert.equal(fake.requests.length, 0);
  });

  for (const [name, replies] of [
    ["an API 500", [{ status: 500 }]],
    ["an API 400 such as no credits", [{ status: 400 }]],
    ["a refusal, even one with text", [message("refusal", text("I can't help with that."))]],
    ["an empty reply", [message("end_turn")]],
    ["a loop that never answers", [message("tool_use", toolUse("t1", "check_pto", {}))]],
  ] as const) {
    it(`falls back on ${name}`, async () => {
      fake.replies = [...replies];

      const result = await runAgent(ask(question));

      assert.equal(result.engine, "demo");
      assert.match(result.notice!, /unavailable/);
      assert.match(result.response, /retention-risk rules/);
    });
  }

  it("stops calling the API when the daily budget is used up", async () => {
    process.env.CLAUDE_DAILY_LIMIT = "1";
    fake.replies = [message("end_turn", text("Hi."))];

    await runAgent(ask("hello"));
    const result = await runAgent(ask(question));

    assert.match(result.notice!, /budget/);
    assert.equal(fake.requests.length, 1);
  });
});

describe("rule-based planning", () => {
  const cases: [string, string[]][] = [
    ["Who are the retention risks in Engineering?", ["get_retention_risks"]],
    ["What's our PTO usage across the company? Anyone at risk of burnout?", ["check_pto"]],
    ["Compare compensation across departments for IC3 level", ["analyze_compensation"]],
    ["What's the promotion policy? Who's eligible right now?", ["search_policies"]],
    ["Show me the org chart for the Sales team", ["get_org_chart"]],
    ["What's our remote work policy and who's currently fully remote?", ["search_policies", "search_employees"]],
  ];

  for (const [question, tools] of cases) {
    it(`handles "${question}"`, () => assert.deepEqual(planCalls(question).map((c) => c.name), tools));
  }

  it("answers every example with real data", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    for (const [question] of cases) {
      const { response, tool_calls } = await runAgent(ask(question));
      assert.ok(tool_calls.length > 0, question);
      assert.doesNotMatch(response, /undefined|NaN|\[object Object\]/, question);
    }
  });

  it("scopes to the department that was asked about", () => {
    assert.deepEqual(planCalls("Show me the org chart for the Sales team")[0].input, { department: "Sales" });
    assert.deepEqual(planCalls("Compare compensation across departments for IC3 level")[0].input, { level: "IC3" });
  });

  it("says when nothing matched rather than guessing", () => {
    assert.match(composeAnswer([]), /nothing in that question matched/);
  });
});

describe("POST /api/chat", () => {
  const chat = (body: string) => POST(new Request("http://test/api/chat", { method: "POST", body }));

  it("rejects bad conversations before calling anything", async () => {
    for (const body of [
      "{nope",
      JSON.stringify({ messages: [] }),
      JSON.stringify({ messages: [{ role: "system", content: "x" }] }),
      JSON.stringify({ messages: [{ role: "user", content: "x".repeat(2001) }] }),
      JSON.stringify({ messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] }),
    ]) {
      assert.equal((await chat(body)).status, 400, body.slice(0, 50));
    }
    assert.equal(fake.requests.length, 0);
  });

  it("returns a labelled answer", async () => {
    delete process.env.ANTHROPIC_API_KEY;

    const body = await (await chat(JSON.stringify({ messages: ask("Show me the org chart for the Sales team") }))).json();

    assert.equal(body.engine, "demo");
    assert.match(body.response, /Sales|VP/);
  });
});
