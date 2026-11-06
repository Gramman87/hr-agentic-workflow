import { employees, policies, departments, type Employee } from "./data";
import type Anthropic from "@anthropic-ai/sdk";

export type ToolResult = {
  name: string;
  input: Record<string, unknown>;
  result: unknown;
};

const MAX_BATCH = 20;

function employeeDetails(emp: Employee) {
  const manager = emp.manager_id ? employees.find((e) => e.id === emp.manager_id) : null;
  const reports = employees.filter((e) => e.manager_id === emp.id);
  return {
    ...emp,
    manager: manager ? { id: manager.id, name: manager.name, role: manager.role } : null,
    direct_reports: reports.map((r) => ({ id: r.id, name: r.name, role: r.role })),
    tenure_years: Math.round(((Date.now() - new Date(emp.start_date).getTime()) / (365.25 * 86400000)) * 10) / 10,
  };
}

export const toolDefinitions: Anthropic.Tool[] = [
  {
    name: "search_employees",
    description:
      "Search the employee directory. Can filter by name, department, role, level, status, or location. Returns matching employees with key details.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Free-text search across name, email, role" },
        department: { type: "string", description: "Filter by department name" },
        status: { type: "string", enum: ["active", "on_leave", "terminated"], description: "Filter by employment status" },
        location: { type: "string", description: "Filter by office location" },
      },
      required: [],
    },
  },
  {
    name: "get_employee_details",
    description:
      "Get full details for one or more employees by ID, including compensation, PTO, performance, and reporting chain. To look up several people, pass all their IDs in employee_ids in a single call rather than calling once per person.",
    input_schema: {
      type: "object" as const,
      properties: {
        employee_id: { type: "string", description: "One employee ID (e.g. E001)" },
        employee_ids: {
          type: "array",
          items: { type: "string" },
          maxItems: MAX_BATCH,
          description: `Several employee IDs to look up at once, up to ${MAX_BATCH}`,
        },
      },
      required: [],
    },
  },
  {
    name: "get_department_summary",
    description:
      "Get a summary of a department: headcount, average salary, org structure, average review score, and PTO usage.",
    input_schema: {
      type: "object" as const,
      properties: {
        department: { type: "string", description: "Department name" },
      },
      required: ["department"],
    },
  },
  {
    name: "analyze_compensation",
    description:
      "Analyze compensation data across the org. Can slice by department, role, or level to find averages, ranges, and outliers.",
    input_schema: {
      type: "object" as const,
      properties: {
        department: { type: "string", description: "Filter by department" },
        level: { type: "string", description: "Filter by level (IC1-IC5, M1-M3)" },
        role: { type: "string", description: "Filter by role title" },
      },
      required: [],
    },
  },
  {
    name: "get_retention_risks",
    description:
      "Identify employees at risk of attrition based on low review scores, high tenure without promotion, low PTO usage (burnout signal), or below-market compensation.",
    input_schema: {
      type: "object" as const,
      properties: {
        department: { type: "string", description: "Optional: scope to a specific department" },
      },
      required: [],
    },
  },
  {
    name: "check_pto",
    description:
      "Check PTO balances and usage for an employee, a team, or the entire org. Can identify who has excessive unused PTO (burnout risk) or who is running low.",
    input_schema: {
      type: "object" as const,
      properties: {
        employee_id: { type: "string", description: "Specific employee ID" },
        department: { type: "string", description: "Check all employees in a department" },
      },
      required: [],
    },
  },
  {
    name: "search_policies",
    description:
      "Search HR policy documents by keyword or topic. Returns relevant policy sections for questions about PTO, compensation, promotions, remote work, leave, etc.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "Search query for policies" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_org_chart",
    description:
      "Get the organizational reporting structure for a department or the whole company. Shows who reports to whom.",
    input_schema: {
      type: "object" as const,
      properties: {
        department: { type: "string", description: "Optional: scope to a department" },
      },
      required: [],
    },
  },
];

const POLICY_STOPWORDS = new Set(["policy", "policies", "the", "and", "our", "what", "for", "about"]);

function matchesQuery(emp: Employee, query: string): boolean {
  const q = query.toLowerCase();
  return (
    emp.name.toLowerCase().includes(q) ||
    emp.email.toLowerCase().includes(q) ||
    emp.role.toLowerCase().includes(q) ||
    emp.department.toLowerCase().includes(q)
  );
}

export function executeTool(name: string, input: Record<string, unknown>): unknown {
  switch (name) {
    case "search_employees": {
      let results = employees;
      if (input.query) results = results.filter((e) => matchesQuery(e, input.query as string));
      if (input.department) results = results.filter((e) => e.department.toLowerCase() === (input.department as string).toLowerCase());
      if (input.status) results = results.filter((e) => e.status === input.status);
      if (input.location) results = results.filter((e) => e.location.toLowerCase().includes((input.location as string).toLowerCase()));
      return {
        count: results.length,
        employees: results.map((e) => ({
          id: e.id, name: e.name, department: e.department, role: e.role, level: e.level, status: e.status, location: e.location,
        })),
      };
    }

    case "get_employee_details": {
      if (Array.isArray(input.employee_ids)) {
        const ids = input.employee_ids as unknown[];
        if (ids.length === 0) return { error: "employee_ids is empty" };
        if (ids.length > MAX_BATCH) return { error: `Look up at most ${MAX_BATCH} employees per call` };
        const found = ids.flatMap((id) => {
          const emp = employees.find((e) => e.id === id);
          return emp ? [employeeDetails(emp)] : [];
        });
        const not_found = ids.filter((id) => !employees.some((e) => e.id === id));
        return { count: found.length, employees: found, not_found };
      }
      if (typeof input.employee_id !== "string") return { error: "Provide employee_id or employee_ids" };
      const emp = employees.find((e) => e.id === input.employee_id);
      if (!emp) return { error: `Employee ${input.employee_id} not found` };
      return employeeDetails(emp);
    }

    case "get_department_summary": {
      const dept = input.department as string;
      const deptEmps = employees.filter((e) => e.department.toLowerCase() === dept.toLowerCase() && e.status === "active");
      if (deptEmps.length === 0) return { error: `No active employees found in ${dept}` };
      const salaries = deptEmps.map((e) => e.salary);
      const reviews = deptEmps.map((e) => e.last_review_score);
      return {
        department: dept,
        headcount: deptEmps.length,
        salary: {
          average: Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length),
          min: Math.min(...salaries),
          max: Math.max(...salaries),
          total: salaries.reduce((a, b) => a + b, 0),
        },
        review_scores: {
          average: Math.round(reviews.reduce((a, b) => a + b, 0) / reviews.length * 10) / 10,
          below_3: deptEmps.filter((e) => e.last_review_score < 3).length,
          above_4: deptEmps.filter((e) => e.last_review_score >= 4).length,
        },
        locations: [...new Set(deptEmps.map((e) => e.location))],
        levels: Object.fromEntries(
          [...new Set(deptEmps.map((e) => e.level))].sort().map((l) => [l, deptEmps.filter((e) => e.level === l).length])
        ),
      };
    }

    case "analyze_compensation": {
      let pool = employees.filter((e) => e.status === "active");
      if (input.department) pool = pool.filter((e) => e.department.toLowerCase() === (input.department as string).toLowerCase());
      if (input.level) pool = pool.filter((e) => e.level === input.level);
      if (input.role) pool = pool.filter((e) => e.role.toLowerCase().includes((input.role as string).toLowerCase()));
      if (pool.length === 0) return { error: "No employees match the criteria" };
      const salaries = pool.map((e) => e.salary).sort((a, b) => a - b);
      return {
        count: pool.length,
        salary: {
          average: Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length),
          median: salaries[Math.floor(salaries.length / 2)],
          min: salaries[0],
          max: salaries[salaries.length - 1],
          p25: salaries[Math.floor(salaries.length * 0.25)],
          p75: salaries[Math.floor(salaries.length * 0.75)],
        },
        by_employee: pool.map((e) => ({ id: e.id, name: e.name, role: e.role, level: e.level, department: e.department, salary: e.salary })),
      };
    }

    case "get_retention_risks": {
      let pool = employees.filter((e) => e.status === "active");
      if (input.department) pool = pool.filter((e) => e.department.toLowerCase() === (input.department as string).toLowerCase());
      const risks: Array<{ employee: { id: string; name: string; department: string; role: string }; risk_factors: string[]; risk_level: string }> = [];
      for (const emp of pool) {
        const factors: string[] = [];
        const tenure = (Date.now() - new Date(emp.start_date).getTime()) / (365.25 * 86400000);
        if (emp.last_review_score < 3.0) factors.push(`Low review score (${emp.last_review_score})`);
        if (emp.pto_used <= 2 && tenure > 1) factors.push(`Very low PTO usage (${emp.pto_used} days), possible burnout`);
        if (tenure > 3 && emp.level.startsWith("IC") && parseInt(emp.level.slice(2)) <= 2) factors.push(`${Math.round(tenure)}yr tenure at ${emp.level}, may feel stuck`);
        if (emp.pto_balance <= 3 && emp.pto_used >= 15) factors.push(`High PTO consumption (${emp.pto_used} days used), possible disengagement`);
        if (factors.length > 0) {
          risks.push({
            employee: { id: emp.id, name: emp.name, department: emp.department, role: emp.role },
            risk_factors: factors,
            risk_level: factors.length >= 2 ? "high" : "medium",
          });
        }
      }
      return { total_at_risk: risks.length, risks: risks.sort((a, b) => (a.risk_level === "high" ? -1 : 1) - (b.risk_level === "high" ? -1 : 1)) };
    }

    case "check_pto": {
      let pool = employees.filter((e) => e.status === "active");
      if (input.employee_id) {
        const emp = employees.find((e) => e.id === input.employee_id);
        if (!emp) return { error: `Employee ${input.employee_id} not found` };
        return { employee: emp.name, pto_balance: emp.pto_balance, pto_used: emp.pto_used, total_annual: 20, utilization: `${Math.round((emp.pto_used / 20) * 100)}%` };
      }
      if (input.department) pool = pool.filter((e) => e.department.toLowerCase() === (input.department as string).toLowerCase());
      return {
        count: pool.length,
        average_balance: Math.round(pool.reduce((s, e) => s + e.pto_balance, 0) / pool.length * 10) / 10,
        average_used: Math.round(pool.reduce((s, e) => s + e.pto_used, 0) / pool.length * 10) / 10,
        low_usage: pool.filter((e) => e.pto_used <= 2).map((e) => ({ id: e.id, name: e.name, pto_used: e.pto_used })),
        high_usage: pool.filter((e) => e.pto_used >= 15).map((e) => ({ id: e.id, name: e.name, pto_used: e.pto_used, balance: e.pto_balance })),
      };
    }

    case "search_policies": {
      // Match words, not the whole phrase: "promotion policy" should find the Promotion framework.
      const terms = (input.query as string)
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length > 2 && !POLICY_STOPWORDS.has(t));
      const scored = policies
        .map((p) => {
          const haystack = `${p.title} ${p.category} ${p.content}`.toLowerCase();
          const title = p.title.toLowerCase();
          return { p, score: terms.reduce((n, t) => n + (title.includes(t) ? 3 : haystack.includes(t) ? 1 : 0), 0) };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      return { count: scored.length, policies: scored.map(({ p }) => ({ id: p.id, title: p.title, category: p.category, content: p.content })) };
    }

    case "get_org_chart": {
      let pool = employees.filter((e) => e.status === "active");
      if (input.department) pool = pool.filter((e) => e.department.toLowerCase() === (input.department as string).toLowerCase());
      const leaders = pool.filter((e) => !e.manager_id || !pool.find((m) => m.id === e.manager_id));
      function buildTree(managerId: string): unknown {
        const reports = pool.filter((e) => e.manager_id === managerId);
        return reports.map((e) => ({ id: e.id, name: e.name, role: e.role, level: e.level, reports: buildTree(e.id) }));
      }
      return {
        departments: input.department ? [input.department] : departments,
        org: leaders.map((l) => ({ id: l.id, name: l.name, role: l.role, level: l.level, department: l.department, reports: buildTree(l.id) })),
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}
