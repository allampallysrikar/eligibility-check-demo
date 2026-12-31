import type { Decision, Visit } from "./types.ts";
export interface Line { visit: Visit; decision: Decision }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const label = { NEEDS_REVIEW: "Needs review", NOT_COVERED: "Not covered", VERIFIED: "Verified" } as const;
const order = ["NEEDS_REVIEW", "NOT_COVERED", "VERIFIED"] as const;

/** Work for a person goes first, because that is why someone opens this page. */
export function reportHtml(lines: Line[]): string {
  const count = (r: Decision["result"]) => lines.filter((l) => l.decision.result === r).length;
  const rows = order.flatMap((r) => lines.filter((l) => l.decision.result === r)).map(({ visit: v, decision: d }) =>
    `<tr><td><b class="${d.result}">${label[d.result]}</b></td><td>${esc(v.name)}<br><small>${esc(v.memberId)}</small></td><td>${v.procedure}<br><small>$${v.estimatedCost}</small></td><td>${d.reasons.map(esc).join("<br>")}</td></tr>`).join("\n");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Eligibility report</title>
<style>body{font:16px/1.5 system-ui;max-width:900px;margin:40px auto;padding:0 16px;color:#1b2733}table{border-collapse:collapse;width:100%}
th,td{text-align:left;vertical-align:top;padding:12px 16px 12px 0;border-bottom:1px solid #d5dde5}small{color:#5a6b7b}b{white-space:nowrap}
.NEEDS_REVIEW{color:#9a4b00}.NOT_COVERED{color:#a1202c}.VERIFIED{color:#17663a}</style>
<h1>Eligibility report</h1><p>${lines.length} patients: ${count("NEEDS_REVIEW")} need review, ${count("NOT_COVERED")} not covered, ${count("VERIFIED")} verified.</p>
<table><thead><tr><th>Result</th><th>Patient</th><th>Visit</th><th>Why</th></tr></thead><tbody>${rows}</tbody></table>
<p><small>Demo with invented data.</small></p></html>`;
}
