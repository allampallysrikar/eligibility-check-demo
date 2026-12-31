import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { lookUp, signIn } from "./lookup.ts";
import { startPortal } from "./portal.ts";
import { reportHtml, type Line } from "./report.ts";
import { decide } from "./rules.ts";
import type { Visit } from "./types.ts";

// Invented schedule. Each patient shows a different situation.
export const visits: Visit[] = [
  { memberId: "M1001", name: "Maria Lopez", dob: "1988-04-12", procedure: "cleaning", estimatedCost: 120, visitDate: "2027-01-05" },
  { memberId: "M1002", name: "David Chen", dob: "1975-09-30", procedure: "filling", estimatedCost: 210, visitDate: "2027-01-05" },
  { memberId: "M1003", name: "Alicia Brooks", dob: "1992-01-22", procedure: "filling", estimatedCost: 240, visitDate: "2027-01-05" },
  { memberId: "M1004", name: "Omar Khan", dob: "1980-07-07", procedure: "crown", estimatedCost: 700, visitDate: "2027-01-05" },
  { memberId: "M1005", name: "Linh Nguyen", dob: "1969-03-11", procedure: "cleaning", estimatedCost: 120, visitDate: "2027-01-05" },
  { memberId: "M1006", name: "Sam Rivera", dob: "1999-08-25", procedure: "cleaning", estimatedCost: 120, visitDate: "2027-01-05" },
  { memberId: "M1007", name: "Grace Evans", dob: "2001-02-14", procedure: "filling", estimatedCost: 190, visitDate: "2027-01-05" },
  { memberId: "M1008", name: "Jin Park", dob: "1995-05-19", procedure: "cleaning", estimatedCost: 120, visitDate: "2027-01-05" },
];

const show = process.argv.includes("--show");
const { url, server } = await startPortal();
const browser = await chromium.launch({ headless: !show, slowMo: show ? 350 : 0 });
const lines: Line[] = [];
try {
  const page = await browser.newPage();
  await signIn(page, url);
  for (const visit of visits) {
    const decision = decide(visit, await lookUp(page, url, visit.memberId));
    lines.push({ visit, decision });
    console.log(`${decision.result.padEnd(13)} ${visit.name.padEnd(14)} ${decision.reasons.join(" ")}`);
  }
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
await mkdir("out", { recursive: true });
await writeFile("out/report.html", reportHtml(lines));
await writeFile("out/results.json", JSON.stringify(lines, null, 2));
const n = lines.filter((l) => l.decision.result === "NEEDS_REVIEW").length;
console.log(`\n${lines.length} checked, ${n} need a person. Open out/report.html`);
