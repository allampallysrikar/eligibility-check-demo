import { createServer, type Server } from "node:http";
import { pathToFileURL } from "node:url";

/**
 * A FAKE insurance portal. Every person, ID and amount is invented.
 * It misbehaves on purpose, because real portals do: M1007 has a blank field
 * and M1008 never finishes loading.
 */
type Row = { name: string; dob: string; status: string; max: string; deductible: string; cleanings: string; waiting: string };
const members: Record<string, Row> = {
  M1001: { name: "Lopez, Maria", dob: "04/12/1988", status: "Active", max: "$1,250.00", deductible: "$0.00", cleanings: "1", waiting: "" },
  M1002: { name: "Chen, David", dob: "09/30/1975", status: "Terminated", max: "$0.00", deductible: "$50.00", cleanings: "0", waiting: "" },
  M1003: { name: "Brooks, Alicia", dob: "01/22/1992", status: "Active", max: "$180.00", deductible: "$0.00", cleanings: "2", waiting: "" },
  M1004: { name: "Khan, Omar", dob: "07/07/1980", status: "Active", max: "$1,500.00", deductible: "$0.00", cleanings: "2", waiting: "06/01/2027" },
  M1005: { name: "Nguyen, Linh", dob: "11/03/1969", status: "Active", max: "$2,000.00", deductible: "$0.00", cleanings: "2", waiting: "" },
  M1007: { name: "Evans, Grace", dob: "02/14/2001", status: "Active", max: "", deductible: "$0.00", cleanings: "1", waiting: "" },
  M1008: { name: "Park, Jin", dob: "05/19/1995", status: "Active", max: "$900.00", deductible: "$0.00", cleanings: "1", waiting: "" },
};

const page = (title: string, body: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
<style>body{font:16px system-ui;max-width:640px;margin:40px auto;padding:0 16px;color:#1b2733}header{background:#12395b;color:#fff;padding:14px 18px;margin-bottom:24px}
label{display:block;margin:12px 0 4px}input{padding:8px;width:260px}button{margin-top:16px;padding:9px 18px}td,th{text-align:left;padding:8px 20px 8px 0;border-bottom:1px solid #d5dde5}small{color:#5a6b7b}</style>
<header>Example Dental Plan: Provider Portal</header>${body}<p><small>Fake site for a demo. All data is invented.</small></p></html>`;

export function startPortal(port = 0): Promise<{ url: string; server: Server }> {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const loggedIn = (req.headers.cookie ?? "").includes("session=demo");
    const html = (code: number, body: string, headers = {}) => { res.writeHead(code, { "content-type": "text/html; charset=utf-8", ...headers }); res.end(body); };

    if (url.pathname === "/login" && req.method === "POST") {
      let data = "";
      req.on("data", (d) => (data += d)).on("end", () => {
        const f = new URLSearchParams(data);
        if (f.get("user") === "demo" && f.get("pass") === "demo") html(303, "", { location: "/search", "set-cookie": "session=demo; HttpOnly" });
        else html(401, page("Sign in", "<h1>Wrong user name or password</h1>"));
      });
      return;
    }
    if (!loggedIn) return html(200, page("Sign in", `<h1>Sign in</h1><form method="post" action="/login"><label for="u">User name</label><input id="u" name="user"><label for="p">Password</label><input id="p" name="pass" type="password"><br><button>Sign in</button></form>`));
    if (url.pathname === "/member") {
      const id = url.searchParams.get("id") ?? "";
      const m = members[id];
      if (id === "M1008") return; // hangs forever, on purpose
      if (!m) return html(200, page("No results", "<h1>No member found</h1>"));
      const row = (k: string, v: string) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`;
      return html(200, page("Eligibility", `<h1>Eligibility</h1><table>${row("Member", m.name)}${row("Date of birth", m.dob)}${row("Status", m.status)}${row("Annual maximum remaining", m.max)}${row("Deductible remaining", m.deductible)}${row("Cleanings left this year", m.cleanings)}${row("Major work waiting period ends", m.waiting)}</table>`));
    }
    html(200, page("Search", `<h1>Find a member</h1><form action="/member"><label for="m">Member ID</label><input id="m" name="id"><br><button>Search</button></form>`));
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => {
    const a = server.address();
    ok({ url: `http://127.0.0.1:${typeof a === "object" && a ? a.port : port}`, server });
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await startPortal(4000);
  console.log(`Fake portal: ${url}  (user: demo, password: demo)`);
}
