"use client";

import { useState, useRef, useEffect } from "react";

type ToolCall = { name: string; input: Record<string, unknown>; result: unknown };
type Message = {
  role: "user" | "assistant";
  content: string;
  tool_calls?: ToolCall[];
  engine?: "claude" | "demo";
  notice?: string | null;
  failed?: boolean;
};

const TOOL_LABELS: Record<string, string> = {
  search_employees: "Employee Search",
  get_employee_details: "Employee Details",
  get_department_summary: "Department Summary",
  analyze_compensation: "Compensation Analysis",
  get_retention_risks: "Retention Risks",
  check_pto: "PTO Check",
  search_policies: "Policy Search",
  get_org_chart: "Org Chart",
};

const EXAMPLES = [
  "Who are the retention risks in Engineering?",
  "What's our PTO usage across the company? Anyone at risk of burnout?",
  "Compare compensation across departments for IC3 level",
  "What's the promotion policy? Who's eligible right now?",
  "Show me the org chart for the Sales team",
  "What's our remote work policy and who's currently fully remote?",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedTool, setExpandedTool] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text?: string) => {
    const msg = text ?? input.trim();
    if (!msg || loading) return;
    setInput("");

    const userMsg: Message = { role: "user", content: msg };
    // Drop a failed exchange so the history alternates cleanly.
    const kept = messages.filter((m, i) => !m.failed && !messages[i + 1]?.failed);
    const updated = [...kept, userMsg];
    setMessages(updated);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updated.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setMessages([...updated, { role: "assistant", content: `Error: ${data.error ?? res.status}`, failed: true }]);
      } else {
        setMessages([
          ...updated,
          { role: "assistant", content: data.response, tool_calls: data.tool_calls, engine: data.engine, notice: data.notice },
        ]);
      }
    } catch {
      setMessages([...updated, { role: "assistant", content: "Failed to reach the agent. Please try again.", failed: true }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f]">
      {/* Header */}
      <header className="border-b border-white/[0.06] px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">HR Operations Agent</h1>
            <p className="text-xs text-gray-600">Acme Corp (fictional) &middot; 30 employees &middot; 8 tools</p>
          </div>
        </div>
        <a href="https://github.com/Gramman87/hr-agentic-workflow" target="_blank" rel="noopener noreferrer" className="text-xs text-gray-600 hover:text-white transition-colors border border-white/[0.06] rounded-full px-3 py-1">
          View source
        </a>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8">
          {messages.length === 0 && (
            <div className="space-y-8">
              <div className="text-center pt-12">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600/20 to-fuchsia-600/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" /></svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">HR Operations Agent</h2>
                <p className="text-gray-500 max-w-md mx-auto">
                  Ask questions about employees, compensation, PTO, policies, org structure, and retention risks. The agent uses tools to query data and surface insights.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => send(ex)}
                    className="text-left text-sm text-gray-400 bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 hover:border-violet-500/30 hover:text-white transition-colors"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`mb-6 ${msg.role === "user" ? "flex justify-end" : ""}`}>
              {msg.role === "user" ? (
                <div className="bg-violet-600/20 border border-violet-500/20 rounded-2xl rounded-tr-md px-5 py-3 max-w-lg">
                  <p className="text-sm text-white whitespace-pre-wrap">{msg.content}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Tool calls */}
                  {msg.tool_calls && msg.tool_calls.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {msg.tool_calls.map((tc, j) => {
                        const key = `${i}-${j}`;
                        const isExpanded = expandedTool === key;
                        return (
                          <div key={j} className="w-full">
                            <button
                              onClick={() => setExpandedTool(isExpanded ? null : key)}
                              className="flex items-center gap-2 text-xs bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 hover:border-violet-500/30 transition-colors w-full text-left"
                            >
                              <svg className="w-3.5 h-3.5 text-violet-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                              <span className="text-violet-300 font-medium">{TOOL_LABELS[tc.name] || tc.name}</span>
                              <span className="text-gray-600 truncate">{JSON.stringify(tc.input)}</span>
                              <svg className={`w-3 h-3 text-gray-600 ml-auto shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            </button>
                            {isExpanded && (
                              <pre className="mt-1 text-xs text-gray-500 bg-black/30 border border-white/[0.04] rounded-lg p-3 overflow-x-auto max-h-64 overflow-y-auto">
                                {JSON.stringify(tc.result, null, 2)}
                              </pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Response text */}
                  <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                  {msg.engine && (
                    <p className="text-xs text-gray-600">
                      {msg.engine === "claude" ? "Answered by Claude" : "Rule-based demo"}
                      {msg.notice && <span className="text-amber-300/80"> &middot; {msg.notice}</span>}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="mb-6 flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-violet-400 bg-white/[0.03] border border-white/[0.06] rounded-lg px-4 py-2.5">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
                Agent is working...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-white/[0.06] px-6 py-4 shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about employees, compensation, PTO, policies..."
              rows={1}
              className="flex-1 bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-500/50 resize-none"
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || loading}
              className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white px-5 py-3 rounded-xl transition-colors text-sm font-semibold shrink-0"
            >
              Send
            </button>
          </div>
          <p className="text-xs text-gray-700 mt-2 text-center">
            Demo agent with synthetic HR data &middot; No real employee information
          </p>
        </div>
      </div>
    </div>
  );
}
