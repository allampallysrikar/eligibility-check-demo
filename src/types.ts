/** One patient on today's schedule, as the dental office knows them. */
export interface Visit {
  memberId: string;
  name: string;
  dob: string; // YYYY-MM-DD
  procedure: "cleaning" | "filling" | "crown";
  estimatedCost: number; // USD the office expects insurance to pay
  visitDate: string; // YYYY-MM-DD
}

/** What we managed to read from the portal. null means "the page did not say". */
export interface Coverage {
  name: string | null;
  dob: string | null;
  status: string | null;
  annualMaxRemaining: number | null;
  deductibleRemaining: number | null;
  cleaningsLeft: number | null;
  majorWaitingUntil: string | null; // null = no waiting period shown
}

/** The portal lookup either found a page, found nobody, or broke. */
export type Lookup =
  | { kind: "found"; coverage: Coverage }
  | { kind: "not_found" }
  | { kind: "error"; message: string };

export interface Decision {
  result: "VERIFIED" | "NOT_COVERED" | "NEEDS_REVIEW";
  reasons: string[];
}
