# Eligibility check demo

Checks dental insurance eligibility for a day's patients on a **fake** insurance portal. It verifies the clear cases and sends everything else to a person, with the reason.

![Report showing eight patients, with the ones that need review first](docs/report.png)

All patients, IDs and amounts are invented. It does not connect to any real insurer.

## Run it

Needs Node 22 or newer.

```
npm run setup
npm start          # runs in the background, writes out/report.html
npm run watch-it   # same, but you can see the browser work
npm test
```

## How it works

1. `src/portal.ts` is the fake portal. It has a login, a search page, one member with a blank field and one page that never loads.
2. `src/lookup.ts` drives the portal with Playwright and reads the member page.
3. `src/rules.ts` decides: verified, not covered or needs review. It has no browser code, so each rule is tested alone.
4. `src/run.ts` runs the whole schedule and writes the report.

## Decisions

- **It never guesses.** A blank or unreadable amount becomes "needs review", never $0. A wrong "verified" costs the office money.
- **Identity comes first.** If the name or date of birth does not match, nothing else on the page is trusted.
- **One bad page does not stop the run.** A timeout is recorded for that patient, and the next one continues.
- **Fields are read by label, not position**, so a reordered table still works.

## Limits

- The benefit rules are simplified. Real plans also have coverage percentages, networks, downgrades and history.
- Real portals add multi-factor login and terms that may restrict automation. This demo handles neither.
- There is no database. Results go to a JSON file.

Built with AI coding tools.
