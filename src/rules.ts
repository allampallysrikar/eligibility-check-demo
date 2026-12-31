import type { Coverage, Decision, Lookup, Visit } from "./types.ts";

/**
 * Decides what to do with one lookup. No browser and no network in here, so
 * every rule can be tested on its own.
 *
 * The main idea: never guess. If something is missing, odd or does not match,
 * a person looks at it. A wrong "VERIFIED" costs the office money.
 */
export function decide(visit: Visit, lookup: Lookup): Decision {
  if (lookup.kind === "error") return review(`Portal problem: ${lookup.message}`);
  if (lookup.kind === "not_found") return review("Member ID not found. Check the ID with the patient.");

  const c = lookup.coverage;

  // 1. Is this really our patient? Check before trusting anything else.
  const identity: string[] = [];
  if (c.name === null || !sameName(c.name, visit.name))
    identity.push(`Name does not match: office has "${visit.name}", portal has "${c.name ?? "nothing"}".`);
  if (c.dob !== visit.dob)
    identity.push(`Date of birth does not match: office has ${visit.dob}, portal has ${c.dob ?? "nothing"}.`);
  if (identity.length) return { result: "NEEDS_REVIEW", reasons: identity };

  // 2. Is the plan active?
  const status = c.status?.trim().toLowerCase();
  if (status === "terminated" || status === "inactive")
    return { result: "NOT_COVERED", reasons: [`Plan is ${status}.`] };
  if (status !== "active")
    return review(`Plan status is unclear: "${c.status ?? "missing"}".`);

  // 3. Active plan. Will it pay for this visit?
  const reasons = benefitProblems(visit, c);
  if (reasons.length) return { result: "NEEDS_REVIEW", reasons };
  return { result: "VERIFIED", reasons: ["Active plan, identity matches, benefits cover the estimate."] };
}

function benefitProblems(visit: Visit, c: Coverage): string[] {
  const out: string[] = [];

  if (c.annualMaxRemaining === null) out.push("Annual maximum is missing on the portal.");
  else if (c.annualMaxRemaining < visit.estimatedCost)
    out.push(`Only $${c.annualMaxRemaining} left of the annual maximum, estimate is $${visit.estimatedCost}.`);

  if (visit.procedure === "cleaning") {
    if (c.cleaningsLeft === null) out.push("Cleanings left is missing on the portal.");
    else if (c.cleaningsLeft <= 0) out.push("No cleanings left this year.");
    return out; // in this demo, cleanings skip the deductible
  }

  if (c.deductibleRemaining === null) out.push("Deductible is missing on the portal.");
  else if (c.deductibleRemaining > 0)
    out.push(`Patient still owes $${c.deductibleRemaining} of the deductible.`);

  if (visit.procedure === "crown" && c.majorWaitingUntil === null)
    out.push("Waiting period is blank on the portal.");
  else if (visit.procedure === "crown" && c.majorWaitingUntil && visit.visitDate < c.majorWaitingUntil)
    out.push(`Waiting period for major work runs until ${c.majorWaitingUntil}.`);

  return out;
}

function review(reason: string): Decision {
  return { result: "NEEDS_REVIEW", reasons: [reason] };
}

/** "Lopez, Maria" and "maria  lopez" are the same person. "Maria" alone is not. */
export function sameName(a: string, b: string): boolean {
  const parts = (s: string) => s.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean).sort().join(" ");
  return parts(a) === parts(b);
}

/** "$1,250.00" -> 1250. Anything that is not clearly an amount -> null, never 0. */
export function parseMoney(text: string | null): number | null {
  const m = text?.trim().match(/^\$?\s*(\d{1,3}(?:,\d{3})*|\d+)(\.\d{1,2})?$/);
  return m ? Number(m[1]!.replaceAll(",", "") + (m[2] ?? "")) : null;
}

export function parseCount(text: string | null): number | null {
  return text && /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

/** US portals print MM/DD/YYYY. Returns YYYY-MM-DD, or null if it is not a date. */
export function parseUsDate(text: string | null): string | null {
  const m = text?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[1]}-${m[2]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}
