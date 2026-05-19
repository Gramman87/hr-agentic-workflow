export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  level: string;
  manager_id: string | null;
  start_date: string;
  salary: number;
  pto_balance: number;
  pto_used: number;
  last_review_score: number;
  last_review_date: string;
  status: "active" | "on_leave" | "terminated";
  location: string;
}

export interface Policy {
  id: string;
  title: string;
  category: string;
  content: string;
}

export const employees: Employee[] = [
  // Engineering
  { id: "E001", name: "Sarah Chen", email: "schen@acme.co", department: "Engineering", role: "VP of Engineering", level: "M3", manager_id: null, start_date: "2019-03-15", salary: 245000, pto_balance: 12, pto_used: 8, last_review_score: 4.8, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "E002", name: "Marcus Rivera", email: "mrivera@acme.co", department: "Engineering", role: "Engineering Manager", level: "M2", manager_id: "E001", start_date: "2020-06-01", salary: 195000, pto_balance: 15, pto_used: 5, last_review_score: 4.5, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "E003", name: "Priya Patel", email: "ppatel@acme.co", department: "Engineering", role: "Senior Software Engineer", level: "IC4", manager_id: "E002", start_date: "2021-01-10", salary: 185000, pto_balance: 18, pto_used: 2, last_review_score: 4.7, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "E004", name: "James Park", email: "jpark@acme.co", department: "Engineering", role: "Software Engineer", level: "IC3", manager_id: "E002", start_date: "2022-09-12", salary: 155000, pto_balance: 14, pto_used: 6, last_review_score: 3.8, last_review_date: "2026-01-15", status: "active", location: "Remote" },
  { id: "E005", name: "Ana Kowalski", email: "akowalski@acme.co", department: "Engineering", role: "Software Engineer", level: "IC2", manager_id: "E002", start_date: "2024-03-18", salary: 130000, pto_balance: 20, pto_used: 0, last_review_score: 3.2, last_review_date: "2026-01-15", status: "active", location: "Austin" },
  { id: "E006", name: "David Kim", email: "dkim@acme.co", department: "Engineering", role: "Engineering Manager", level: "M2", manager_id: "E001", start_date: "2020-11-02", salary: 190000, pto_balance: 10, pto_used: 10, last_review_score: 4.2, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "E007", name: "Lisa Zhang", email: "lzhang@acme.co", department: "Engineering", role: "Senior Software Engineer", level: "IC4", manager_id: "E006", start_date: "2021-07-19", salary: 180000, pto_balance: 6, pto_used: 14, last_review_score: 4.6, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "E008", name: "Tom Bradley", email: "tbradley@acme.co", department: "Engineering", role: "Software Engineer", level: "IC3", manager_id: "E006", start_date: "2023-02-27", salary: 150000, pto_balance: 16, pto_used: 4, last_review_score: 2.8, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "E009", name: "Rachel Moore", email: "rmoore@acme.co", department: "Engineering", role: "Staff Engineer", level: "IC5", manager_id: "E001", start_date: "2018-08-05", salary: 220000, pto_balance: 3, pto_used: 17, last_review_score: 4.9, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "E010", name: "Kevin Nguyen", email: "knguyen@acme.co", department: "Engineering", role: "Software Engineer", level: "IC2", manager_id: "E006", start_date: "2025-01-06", salary: 125000, pto_balance: 20, pto_used: 0, last_review_score: 3.5, last_review_date: "2026-01-15", status: "active", location: "Remote" },

  // Product
  { id: "P001", name: "Michelle Torres", email: "mtorres@acme.co", department: "Product", role: "VP of Product", level: "M3", manager_id: null, start_date: "2019-09-01", salary: 235000, pto_balance: 8, pto_used: 12, last_review_score: 4.6, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "P002", name: "Alex Hoffman", email: "ahoffman@acme.co", department: "Product", role: "Senior Product Manager", level: "IC4", manager_id: "P001", start_date: "2021-04-12", salary: 175000, pto_balance: 11, pto_used: 9, last_review_score: 4.3, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "P003", name: "Jordan Lee", email: "jlee@acme.co", department: "Product", role: "Product Manager", level: "IC3", manager_id: "P001", start_date: "2023-01-09", salary: 145000, pto_balance: 17, pto_used: 3, last_review_score: 3.9, last_review_date: "2026-01-15", status: "active", location: "Remote" },
  { id: "P004", name: "Nina Vasquez", email: "nvasquez@acme.co", department: "Product", role: "Product Designer", level: "IC3", manager_id: "P001", start_date: "2022-06-20", salary: 140000, pto_balance: 13, pto_used: 7, last_review_score: 4.1, last_review_date: "2026-01-15", status: "active", location: "Austin" },

  // Sales
  { id: "S001", name: "Robert Walsh", email: "rwalsh@acme.co", department: "Sales", role: "VP of Sales", level: "M3", manager_id: null, start_date: "2020-01-13", salary: 220000, pto_balance: 9, pto_used: 11, last_review_score: 4.4, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "S002", name: "Diane Foster", email: "dfoster@acme.co", department: "Sales", role: "Sales Manager", level: "M1", manager_id: "S001", start_date: "2021-03-01", salary: 165000, pto_balance: 14, pto_used: 6, last_review_score: 4.0, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "S003", name: "Chris Tanaka", email: "ctanaka@acme.co", department: "Sales", role: "Account Executive", level: "IC3", manager_id: "S002", start_date: "2022-08-15", salary: 135000, pto_balance: 16, pto_used: 4, last_review_score: 4.5, last_review_date: "2026-01-15", status: "active", location: "Chicago" },
  { id: "S004", name: "Emily Grant", email: "egrant@acme.co", department: "Sales", role: "Account Executive", level: "IC2", manager_id: "S002", start_date: "2024-06-03", salary: 110000, pto_balance: 19, pto_used: 1, last_review_score: 3.6, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "S005", name: "Mark Sullivan", email: "msullivan@acme.co", department: "Sales", role: "SDR", level: "IC1", manager_id: "S002", start_date: "2025-09-15", salary: 75000, pto_balance: 20, pto_used: 0, last_review_score: 3.0, last_review_date: "2026-01-15", status: "active", location: "Remote" },

  // HR
  { id: "H001", name: "Laura Bennett", email: "lbennett@acme.co", department: "HR", role: "HR Director", level: "M2", manager_id: null, start_date: "2019-05-20", salary: 185000, pto_balance: 7, pto_used: 13, last_review_score: 4.7, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "H002", name: "Carlos Mendez", email: "cmendez@acme.co", department: "HR", role: "HR Business Partner", level: "IC3", manager_id: "H001", start_date: "2022-02-14", salary: 125000, pto_balance: 12, pto_used: 8, last_review_score: 4.0, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "H003", name: "Amy Richardson", email: "arichardson@acme.co", department: "HR", role: "Recruiter", level: "IC2", manager_id: "H001", start_date: "2023-10-30", salary: 95000, pto_balance: 18, pto_used: 2, last_review_score: 3.4, last_review_date: "2026-01-15", status: "active", location: "Remote" },

  // Finance
  { id: "F001", name: "Patricia Hayes", email: "phayes@acme.co", department: "Finance", role: "CFO", level: "M3", manager_id: null, start_date: "2019-01-07", salary: 260000, pto_balance: 5, pto_used: 15, last_review_score: 4.8, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "F002", name: "Ryan Cooper", email: "rcooper@acme.co", department: "Finance", role: "Financial Analyst", level: "IC3", manager_id: "F001", start_date: "2022-04-11", salary: 120000, pto_balance: 15, pto_used: 5, last_review_score: 4.2, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },
  { id: "F003", name: "Jasmine Wright", email: "jwright@acme.co", department: "Finance", role: "Accounting Manager", level: "M1", manager_id: "F001", start_date: "2021-08-23", salary: 145000, pto_balance: 10, pto_used: 10, last_review_score: 4.0, last_review_date: "2026-01-15", status: "active", location: "San Francisco" },

  // Marketing
  { id: "M001", name: "Stephanie Ruiz", email: "sruiz@acme.co", department: "Marketing", role: "VP of Marketing", level: "M3", manager_id: null, start_date: "2020-07-06", salary: 210000, pto_balance: 11, pto_used: 9, last_review_score: 4.3, last_review_date: "2026-01-15", status: "active", location: "New York" },
  { id: "M002", name: "Derek Olson", email: "dolson@acme.co", department: "Marketing", role: "Content Marketing Manager", level: "IC3", manager_id: "M001", start_date: "2022-11-14", salary: 115000, pto_balance: 14, pto_used: 6, last_review_score: 3.7, last_review_date: "2026-01-15", status: "active", location: "Remote" },
  { id: "M003", name: "Tara Singh", email: "tsingh@acme.co", department: "Marketing", role: "Growth Marketing Lead", level: "IC4", manager_id: "M001", start_date: "2021-05-03", salary: 155000, pto_balance: 8, pto_used: 12, last_review_score: 4.4, last_review_date: "2026-01-15", status: "active", location: "New York" },

  // On leave / terminated
  { id: "E011", name: "Brian Foster", email: "bfoster@acme.co", department: "Engineering", role: "Software Engineer", level: "IC3", manager_id: "E002", start_date: "2021-11-08", salary: 160000, pto_balance: 0, pto_used: 20, last_review_score: 3.1, last_review_date: "2026-01-15", status: "on_leave", location: "San Francisco" },
  { id: "S006", name: "Katie Morgan", email: "kmorgan@acme.co", department: "Sales", role: "Account Executive", level: "IC3", manager_id: "S002", start_date: "2022-01-24", salary: 130000, pto_balance: 20, pto_used: 0, last_review_score: 2.5, last_review_date: "2025-07-15", status: "terminated", location: "Chicago" },
];

export const policies: Policy[] = [
  {
    id: "POL-001",
    title: "Paid Time Off Policy",
    category: "Benefits",
    content: `All full-time employees receive 20 PTO days per calendar year, accrued monthly. PTO does not roll over beyond 5 days into the next year. Employees must request PTO at least 2 weeks in advance for absences of 3+ days. Manager approval is required for all PTO requests. Unused PTO above the rollover cap is forfeited on December 31. New hires receive prorated PTO based on their start date.`,
  },
  {
    id: "POL-002",
    title: "Remote Work Policy",
    category: "Workplace",
    content: `Employees may work remotely up to 3 days per week with manager approval. Fully remote arrangements require VP-level approval and are reviewed quarterly. Remote employees must maintain core hours (10am-3pm local time) and be available via Slack during those hours. Equipment stipend of $1,500 is provided for home office setup. Remote employees are expected to travel to their hub office at least once per quarter.`,
  },
  {
    id: "POL-003",
    title: "Performance Review Process",
    category: "Performance",
    content: `Performance reviews are conducted annually in January. Reviews use a 1-5 scale: 1 (Does Not Meet), 2 (Partially Meets), 3 (Meets), 4 (Exceeds), 5 (Exceptional). Reviews include self-assessment, manager assessment, and peer feedback. Employees scoring below 3.0 are placed on a Performance Improvement Plan (PIP) lasting 60 days. Promotion eligibility requires a score of 4.0 or above for two consecutive review cycles. Compensation adjustments are tied to review scores and market benchmarks.`,
  },
  {
    id: "POL-004",
    title: "Promotion and Leveling Framework",
    category: "Career",
    content: `The company uses a dual-track leveling system: Individual Contributor (IC1-IC5) and Management (M1-M3). IC1: Junior, IC2: Mid-level, IC3: Senior, IC4: Staff, IC5: Principal. M1: Manager, M2: Director, M3: VP. Promotions require: (1) two consecutive review scores of 4.0+, (2) demonstrated impact at the next level for 6+ months, (3) manager and skip-level approval. Promotion cycles occur twice yearly in March and September. Level changes include a minimum 10% salary adjustment.`,
  },
  {
    id: "POL-005",
    title: "Compensation Philosophy",
    category: "Compensation",
    content: `The company targets the 75th percentile of market compensation for all roles. Base salary bands are reviewed annually against industry benchmarks. Equity grants vest over 4 years with a 1-year cliff. Annual merit increases range from 0-8% based on performance review scores. Market adjustments may be made outside the review cycle to address retention risks. All compensation decisions require HR and Finance approval.`,
  },
  {
    id: "POL-006",
    title: "Leave of Absence Policy",
    category: "Benefits",
    content: `Medical leave: up to 12 weeks paid at 100% base salary. Parental leave: 16 weeks paid for primary caregivers, 8 weeks for secondary. Personal leave: up to 4 weeks unpaid with VP approval. Sabbatical: employees with 5+ years tenure may request 4 weeks paid sabbatical. All leaves require HR notification at least 30 days in advance when possible. Benefits continue during all paid leave periods.`,
  },
  {
    id: "POL-007",
    title: "Termination and Offboarding",
    category: "Employment",
    content: `Voluntary resignation requires 2 weeks notice (4 weeks for M2+). Involuntary termination requires HR and Legal review. Severance: 2 weeks per year of service for involuntary terminations (excluding cause). Exit interviews are conducted by HR for all departures. System access is revoked on the last day of employment. COBRA benefits information is provided within 14 days of termination.`,
  },
];

export const departments = ["Engineering", "Product", "Sales", "HR", "Finance", "Marketing"];
