import { departments, employees } from "@/lib/data";

/** A tool call the rule-based engine makes, with the same tools Claude would use. */
export type PlannedCall = { name: string; input: Record<string, unknown> };

/** Picks tools from keywords. It can't reason, so it covers the example questions and little else. */
export function planCalls(question: string): PlannedCall[] {
  const q = question.toLowerCase();
  const department = departments.find((d) => new RegExp(`\\b${d.toLowerCase()}\\b`).test(q));
  const scope = department ? { department } : {};
  const person = employees.find((e) => q.includes(e.name.toLowerCase()));
  const level = question.match(/\b(IC[1-5]|M[1-3])\b/i)?.[1].toUpperCase();

  if (person) return [{ name: "get_employee_details", input: { employee_id: person.id } }];
  if (/\bretention|attrition|flight risk|at risk of leaving\b/.test(q)) return [{ name: "get_retention_risks", input: scope }];
  if (/\bremote\b/.test(q)) {
    return [
      { name: "search_policies", input: { query: "remote" } },
      { name: "search_employees", input: { location: "Remote" } },
    ];
  }
  if (/\bpromot/.test(q)) return [{ name: "search_policies", input: { query: "promotion" } }];
  if (/\bpto\b|time off|vacation|burnout/.test(q)) return [{ name: "check_pto", input: scope }];
  if (/\borg chart|reports? to|reporting\b/.test(q)) return [{ name: "get_org_chart", input: scope }];
  if (/\bcompensation|salary|salaries|pay\b/.test(q)) return [{ name: "analyze_compensation", input: level ? { level } : scope }];
  if (/\bpolic(y|ies)\b/.test(q)) return [{ name: "search_policies", input: { query: q.match(/\b(leave|termination|review|compensation|pto)\b/)?.[1] ?? "policy" } }];
  if (department) return [{ name: "get_department_summary", input: { department } }];
  return [];
}

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

type Row = Record<string, unknown>;
type OrgNode = { name: string; role: string; reports: OrgNode[] };

function orgLines(nodes: OrgNode[], depth = 0): string[] {
  return nodes.flatMap((n) => [`${"  ".repeat(depth)}${n.name}, ${n.role}`, ...orgLines(n.reports, depth + 1)]);
}

function describe(call: PlannedCall, result: unknown): string {
  const r = (result ?? {}) as Row;
  if (typeof r.error === "string") return r.error;
  switch (call.name) {
    case "get_retention_risks": {
      const risks = (r.risks ?? []) as { employee: Row; risk_factors: string[]; risk_level: string }[];
      if (risks.length === 0) return "No one meets the retention-risk rules.";
      return `${risks.length} people meet the retention-risk rules:\n${risks
        .map((x) => `- ${x.employee.name} (${x.employee.role}, ${x.risk_level}): ${x.risk_factors.join("; ")}`)
        .join("\n")}`;
    }
    case "check_pto": {
      if (r.employee) return `${r.employee} has used ${r.pto_used} of 20 PTO days, with ${r.pto_balance} left.`;
      const low = (r.low_usage ?? []) as Row[];
      const high = (r.high_usage ?? []) as Row[];
      return [
        `Across ${r.count} active employees, average PTO used is ${r.average_used} days with ${r.average_balance} left.`,
        low.length ? `Used 2 days or fewer (possible burnout): ${low.map((e) => `${e.name} (${e.pto_used})`).join(", ")}.` : "",
        high.length ? `Used 15 days or more: ${high.map((e) => `${e.name} (${e.pto_used})`).join(", ")}.` : "",
      ].filter(Boolean).join("\n");
    }
    case "analyze_compensation": {
      const salary = r.salary as Row;
      const rows = (r.by_employee ?? []) as Row[];
      const byDept = new Map<string, number[]>();
      for (const e of rows) byDept.set(e.department as string, [...(byDept.get(e.department as string) ?? []), e.salary as number]);
      const depts = [...byDept].map(([d, s]) => `${d} ${usd(s.reduce((a, b) => a + b, 0) / s.length)} (${s.length})`);
      return `${r.count} people, average ${usd(salary.average as number)}, median ${usd(salary.median as number)}, range ${usd(salary.min as number)} to ${usd(salary.max as number)}.\nAverage by department: ${depts.join(", ")}.`;
    }
    case "search_policies": {
      const found = (r.policies ?? []) as Row[];
      if (found.length === 0) return "No matching policy.";
      return found.map((p) => `${p.title} (${p.id}): ${p.content}`).join("\n\n");
    }
    case "search_employees": {
      const list = (r.employees ?? []) as Row[];
      return `${r.count} matching: ${list.map((e) => `${e.name} (${e.role}, ${e.location})`).join(", ")}.`;
    }
    case "get_org_chart":
      return orgLines((r.org ?? []) as OrgNode[]).join("\n");
    case "get_department_summary": {
      const salary = r.salary as Row;
      const reviews = r.review_scores as Row;
      return `${r.department}: ${r.headcount} active people, average salary ${usd(salary.average as number)}, average review ${reviews.average}.`;
    }
    case "get_employee_details":
      return `${r.name} is ${r.role} (${r.level}) in ${r.department}, ${r.location}, with ${r.tenure_years} years of tenure, a last review of ${r.last_review_score}, and ${r.pto_balance} PTO days left.`;
    default:
      return JSON.stringify(result);
  }
}

export function composeAnswer(calls: { call: PlannedCall; result: unknown }[]): string {
  if (calls.length === 0) {
    return "In this mode I can only match keywords to tools, and nothing in that question matched. Try one of the examples: retention risks, PTO, compensation by level, promotions, an org chart, or remote work.";
  }
  return calls.map(({ call, result }) => describe(call, result)).join("\n\n");
}
