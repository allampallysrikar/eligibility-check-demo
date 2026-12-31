import type { Page } from "playwright";
import { parseCount, parseMoney, parseUsDate } from "./rules.ts";
import type { Lookup } from "./types.ts";

export async function signIn(page: Page, baseUrl: string): Promise<void> {
  await page.goto(baseUrl);
  await page.getByLabel("User name").fill("demo");
  await page.getByLabel("Password").fill("demo");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("heading", { name: "Find a member" }).waitFor();
}

/** Looks up one member. It never throws: a broken page becomes an "error" result, so one bad patient cannot stop the rest. */
export async function lookUp(page: Page, baseUrl: string, memberId: string, timeoutMs = 4000): Promise<Lookup> {
  try {
    await page.goto(`${baseUrl}/search`, { timeout: timeoutMs });
    await page.getByLabel("Member ID").fill(memberId);
    await page.getByRole("button", { name: "Search" }).click({ timeout: timeoutMs });
    const found = page.getByRole("heading", { name: "Eligibility" });
    const missing = page.getByRole("heading", { name: "No member found" });
    await found.or(missing).waitFor({ timeout: timeoutMs });
    if (await missing.isVisible()) return { kind: "not_found" };

    // Read by row label, not by position, so a reordered table still works.
    const read = async (label: string): Promise<string | null> => {
      const cell = page.getByRole("row", { name: label }).getByRole("cell");
      if ((await cell.count()) !== 1) return null;
      return (await cell.innerText()).trim() || null;
    };
    const waiting = await read("Major work waiting period ends");
    const majorWaitingUntil = parseUsDate(waiting);
    if (waiting && !majorWaitingUntil) return { kind: "error", message: `could not read the waiting period "${waiting}"` };

    return { kind: "found", coverage: {
      name: await read("Member"),
      dob: parseUsDate(await read("Date of birth")),
      status: await read("Status"),
      annualMaxRemaining: parseMoney(await read("Annual maximum remaining")),
      deductibleRemaining: parseMoney(await read("Deductible remaining")),
      cleaningsLeft: parseCount(await read("Cleanings left this year")),
      majorWaitingUntil,
    } };
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    return { kind: "error", message: timedOut ? "the page did not load in time" : "the page did not look as expected" };
  }
}
