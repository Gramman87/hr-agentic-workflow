# HR Operations Agent

**Live demo:** https://hr-agentic-workflow.vercel.app

A Claude tool-use agent over a fictional company's HR data: 30 employees in 6 departments, 7 policies, and 8 tools for compensation, retention risk, PTO, org charts, and policy search. Built with Next.js and TypeScript. No real employee information.

## How it works

`POST /api/chat` runs Claude's tool loop: Claude picks tools, the server runs them against `lib/data.ts`, and the results go back in one message per turn until Claude answers. The UI shows every tool call and its raw result.

| Tool | What it does |
| ---- | ------------ |
| `search_employees` | Filter by name, department, status, or location |
| `get_employee_details` | One person, with manager, reports, and tenure |
| `get_department_summary` | Headcount, salary, and review stats for active staff |
| `analyze_compensation` | Averages, median, and percentiles by department, level, or role |
| `get_retention_risks` | Rule-based flags: low reviews, unused PTO, long tenure at junior levels |
| `check_pto` | Balances and usage outliers |
| `search_policies` | Keyword search over the 7 policies |
| `get_org_chart` | Reporting tree for a department or the company |

A tool that gets bad input returns an error to Claude, so it can correct itself instead of failing the chat.

## Which engine answers

Every answer says which engine produced it.

| Situation | Who answers |
| --------- | ----------- |
| API key set, under the daily limit | Claude, choosing the tools |
| No API key | Keyword rules choosing the tools |
| Daily limit reached | Keyword rules, with no API call |
| API error, refusal, empty reply, or no answer after 8 turns | Keyword rules |

The fallback runs the same tools, so its numbers are real. It only understands the example questions and says so for anything else.

## Latency

Answers take several seconds and vary with how many turns Claude needs: a simple question takes one tool call, and a broad one can take a dozen across several turns.

## Configuration

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `ANTHROPIC_API_KEY` | none | Turns on Claude. |
| `CLAUDE_MODEL` | `claude-haiku-4-5-20251001` | Model to use. |
| `CLAUDE_DAILY_LIMIT` | `200` | Claude-backed chats per UTC day. Counted per server instance and reset on a cold start, so also set a spending limit on the key. |

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add a key to use Claude
npm run dev                  # http://localhost:3000
```

## Test

```bash
npm test
npm run lint && npm run typecheck && npm run build
```

The tests need no API key. They check each tool's numbers against the data directly, check that the data matches what the site claims, and run the agent against a local fake of the Messages API to cover the tool loop, each fallback path, and input validation. That shows the app handles the API as modeled in the fake. It doesn't replace a check against the live API.
