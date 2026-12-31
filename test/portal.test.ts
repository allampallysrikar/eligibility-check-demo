import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Server } from "node:http";
import { chromium, type Browser, type Page } from "playwright";
import { lookUp, signIn } from "../src/lookup.ts";
import { startPortal } from "../src/portal.ts";

let browser: Browser, page: Page, server: Server, url: string;
before(async () => { ({ url, server } = await startPortal()); browser = await chromium.launch(); page = await browser.newPage(); await signIn(page, url); });
after(async () => { await browser.close(); server.closeAllConnections(); server.close(); });

test("reads a member page", async () => {
  const r = await lookUp(page, url, "M1001");
  assert.equal(r.kind, "found");
  if (r.kind === "found") assert.deepEqual(r.coverage, { name: "Lopez, Maria", dob: "1988-04-12", status: "Active", annualMaxRemaining: 1250, deductibleRemaining: 0, cleaningsLeft: 1, majorWaitingUntil: null });
});
test("a blank field is null", async () => {
  const r = await lookUp(page, url, "M1007");
  assert.ok(r.kind === "found" && r.coverage.annualMaxRemaining === null);
});
test("unknown member", async () => assert.equal((await lookUp(page, url, "NOPE")).kind, "not_found"));
test("a page that hangs becomes an error, and the next lookup still works", async () => {
  assert.equal((await lookUp(page, url, "M1008", 1000)).kind, "error");
  assert.equal((await lookUp(page, url, "M1001")).kind, "found");
});
