import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runTool } from "../lib/agent";
import { departments, employees, policies } from "../lib/data";
import { executeTool, toolDefinitions } from "../lib/tools";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const call = (name: string, input: Any = {}) => executeTool(name, input) as Any;
const active = employees.filter((e) => e.status === "active");
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe("sample data", () => {
  it("matches what the site and resumes claim", () => {
    assert.equal(employees.length, 30);
    assert.equal(departments.length, 6);
    assert.equal(policies.length, 7);
    assert.equal(toolDefinitions.length, 8);
  });

  it("is internally consistent", () => {
    const ids = new Set(employees.map((e) => e.id));
    for (const e of employees) {
      assert.ok(!e.manager_id || ids.has(e.manager_id), `${e.id} has a missing manager`);
      assert.ok(departments.includes(e.department), `${e.id} has an unknown department`);
      assert.equal(e.pto_balance + e.pto_used, 20, `${e.id} PTO doesn't add up to the 20-day policy`);
    }
  });
});

describe("tools", () => {
  it("every defined tool runs", () => {
    for (const tool of toolDefinitions) {
      const input = tool.name === "get_employee_details" ? { employee_id: "E001" } : tool.name === "search_policies" ? { query: "pto" } : tool.name === "get_department_summary" ? { department: "Sales" } : {};
      assert.ok(!("error" in call(tool.name, input)), tool.name);
    }
  });

  it("summarizes a department from active employees only", () => {
    const sales = active.filter((e) => e.department === "Sales");
    const summary = call("get_department_summary", { department: "sales" });

    assert.equal(summary.headcount, sales.length);
    assert.equal(summary.salary.average, Math.round(mean(sales.map((e) => e.salary))));
  });

  it("analyzes compensation by level", () => {
    const ic3 = active.filter((e) => e.level === "IC3");
    const result = call("analyze_compensation", { level: "IC3" });

    assert.equal(result.count, ic3.length);
    assert.equal(result.salary.min, Math.min(...ic3.map((e) => e.salary)));
    assert.equal(result.salary.max, Math.max(...ic3.map((e) => e.salary)));
  });

  it("flags retention risks with reasons, high risk first", () => {
    const { risks, total_at_risk } = call("get_retention_risks");

    assert.equal(risks.length, total_at_risk);
    assert.ok(risks.every((r: Any) => r.risk_factors.length > 0));
    const firstMedium = risks.findIndex((r: Any) => r.risk_level === "medium");
    assert.ok(firstMedium === -1 || risks.slice(firstMedium).every((r: Any) => r.risk_level === "medium"));
    for (const r of risks) {
      const e = employees.find((x) => x.id === r.employee.id)!;
      if (r.risk_factors.some((f: string) => f.startsWith("Low review"))) assert.ok(e.last_review_score < 3);
    }
  });

  it("finds PTO outliers", () => {
    const result = call("check_pto");

    assert.equal(result.count, active.length);
    assert.deepEqual(result.low_usage.map((e: Any) => e.id).sort(), active.filter((e) => e.pto_used <= 2).map((e) => e.id).sort());
  });

  it("builds an org chart that contains everyone in the department", () => {
    const flatten = (nodes: Any[]): string[] => nodes.flatMap((n) => [n.id, ...flatten(n.reports)]);
    const org = call("get_org_chart", { department: "Engineering" }).org;

    assert.deepEqual(flatten(org).sort(), active.filter((e) => e.department === "Engineering").map((e) => e.id).sort());
  });

  it("finds a policy from a natural phrase, best match first", () => {
    // A whole-phrase match found nothing here, and Claude told a user no promotion policy existed.
    const found = call("search_policies", { query: "promotion policy" }).policies;

    assert.equal(found[0].title, "Promotion and Leveling Framework");
  });

  it("returns nothing for a query that's only filler words", () => {
    assert.equal(call("search_policies", { query: "what is our policy" }).count, 0);
  });

  it("finds policies by keyword", () => {
    assert.ok(call("search_policies", { query: "remote" }).policies.some((p: Any) => p.title === "Remote Work Policy"));
  });
});

describe("get_employee_details", () => {
  it("still looks up one person by employee_id", () => {
    const one = call("get_employee_details", { employee_id: "E001" });

    assert.equal(one.name, employees[0].name);
    assert.ok("tenure_years" in one);
  });

  it("looks up several people in one call, in the order asked", () => {
    const result = call("get_employee_details", { employee_ids: ["E003", "E001", "E999"] });

    assert.equal(result.count, 2);
    assert.deepEqual(result.employees.map((e: Any) => e.id), ["E003", "E001"]);
    assert.deepEqual(result.not_found, ["E999"]);
    assert.deepEqual(result.employees[1], call("get_employee_details", { employee_id: "E001" }));
  });

  it("refuses an empty or oversized batch, and a call with no IDs", () => {
    assert.equal(runTool("get_employee_details", { employee_ids: [] }).isError, true);
    assert.equal(runTool("get_employee_details", { employee_ids: Array(21).fill("E001") }).isError, true);
    assert.equal(runTool("get_employee_details", {}).isError, true);
  });
});

describe("runTool", () => {
  it("turns missing input into an error result instead of throwing", () => {
    for (const [name, input] of [
      ["search_policies", {}],
      ["get_department_summary", {}],
      ["search_employees", { query: 7 }],
    ] as const) {
      const { isError, result } = runTool(name, input as Any);
      assert.equal(isError, true, name);
      assert.match(JSON.stringify(result), /error/i);
    }
  });

  it("marks a not-found result as an error", () => {
    assert.equal(runTool("get_employee_details", { employee_id: "E999" }).isError, true);
    assert.equal(runTool("delete_everything", {}).isError, true);
  });

  it("passes good results through", () => {
    assert.equal(runTool("check_pto", {}).isError, false);
  });
});
