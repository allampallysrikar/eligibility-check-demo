import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, parseMoney, parseUsDate, sameName } from "../src/rules.ts";
import type { Coverage, Visit } from "../src/types.ts";

const visit: Visit = { memberId: "M1", name: "Maria Lopez", dob: "1988-04-12", procedure: "filling", estimatedCost: 200, visitDate: "2027-01-05" };
const good: Coverage = { name: "Lopez, Maria", dob: "1988-04-12", status: "Active", annualMaxRemaining: 1000, deductibleRemaining: 0, cleaningsLeft: 1, majorWaitingUntil: null };
const run = (c: Partial<Coverage> = {}, v: Partial<Visit> = {}) => decide({ ...visit, ...v }, { kind: "found", coverage: { ...good, ...c } });

test("verifies a clean match", () => assert.equal(run().result, "VERIFIED"));
test("terminated plan is not covered", () => assert.equal(run({ status: "Terminated" }).result, "NOT_COVERED"));
test("unknown status goes to a person", () => assert.equal(run({ status: "Pending" }).result, "NEEDS_REVIEW"));
test("identity is checked before plan status", () => {
  const d = run({ dob: "1990-01-01", status: "Terminated" });
  assert.equal(d.result, "NEEDS_REVIEW");
  assert.match(d.reasons[0]!, /birth/);
});
test("missing amounts are never treated as fine", () => {
  assert.equal(run({ annualMaxRemaining: null }).result, "NEEDS_REVIEW");
  assert.equal(run({ deductibleRemaining: null }).result, "NEEDS_REVIEW");
  assert.equal(run({ cleaningsLeft: null }, { procedure: "cleaning" }).result, "NEEDS_REVIEW");
});
test("annual maximum equal to the estimate is enough, one dollar less is not", () => {
  assert.equal(run({ annualMaxRemaining: 200 }).result, "VERIFIED");
  assert.equal(run({ annualMaxRemaining: 199 }).result, "NEEDS_REVIEW");
});
test("waiting period blocks a crown before the date, not on it, and not a filling", () => {
  assert.equal(run({ majorWaitingUntil: "2027-01-06" }, { procedure: "crown" }).result, "NEEDS_REVIEW");
  assert.equal(run({ majorWaitingUntil: "2027-01-05" }, { procedure: "crown" }).result, "VERIFIED");
  assert.equal(run({ majorWaitingUntil: "2027-01-06" }).result, "VERIFIED");
});
test("a blank waiting period sends a crown to a person, but not a filling", () => {
  assert.equal(run({ majorWaitingUntil: null }, { procedure: "crown" }).result, "NEEDS_REVIEW");
  assert.equal(run({ majorWaitingUntil: null }).result, "VERIFIED");
});
test("every problem is listed, not only the first", () => assert.equal(run({ annualMaxRemaining: 10, deductibleRemaining: 50 }).reasons.length, 2));
test("portal errors and unknown members go to a person", () => {
  assert.equal(decide(visit, { kind: "error", message: "x" }).result, "NEEDS_REVIEW");
  assert.equal(decide(visit, { kind: "not_found" }).result, "NEEDS_REVIEW");
});
test("names match in either order but not partly", () => {
  assert.ok(sameName("LOPEZ, Maria", "maria  lopez"));
  assert.ok(!sameName("Maria", "Maria Lopez"));
});
test("money: unreadable text is null, not zero", () => {
  assert.equal(parseMoney("$1,250.00"), 1250);
  assert.equal(parseMoney("$0.00"), 0);
  for (const bad of [null, "", "N/A", "$1,25", "see plan"]) assert.equal(parseMoney(bad), null);
});
test("dates: impossible dates are null", () => {
  assert.equal(parseUsDate("04/12/1988"), "1988-04-12");
  assert.equal(parseUsDate("02/30/2027"), null);
  assert.equal(parseUsDate("1988-04-12"), null);
});
