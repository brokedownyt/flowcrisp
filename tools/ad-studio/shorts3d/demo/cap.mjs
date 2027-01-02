// Walks the real app (local, filled by seed.mjs) on a phone screen and keeps one sharp still per state, with the boxes of what gets tapped.
// Run it in a folder where `playwright` resolves. Writes ./shots/*.png and ./shots/boxes.json
import { chromium } from "playwright"; import fs from "node:fs";
const B = "http://localhost:3900", out = "shots"; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 404, height: 876 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, timezoneId: "Asia/Kolkata", locale: "en-IN" });
await c.request.post(B + "/api/auth/login", { data: { email: "alex@demo.test", password: "demo-demo" } });
const p = await c.newPage(), box = {};
const rect = async (k, loc) => { const r = await loc.boundingBox(); box[k] = [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)); };
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
await p.goto(B + "/app?tab=social-dashboard"); await p.getByText("Channel Alert").waitFor(); await p.waitForTimeout(1200);
const sec = p.locator("section", { has: p.getByRole("heading", { name: "Channel Alert" }) }).last();
await rect("a_sec", sec); await rect("a_showall", p.getByRole("button", { name: "Show all" })); await rect("a_row", sec.locator("li").first()); await shot("a");
await p.getByRole("button", { name: "Show all" }).tap(); await p.waitForTimeout(400); await rect("b_sec", sec); await rect("b_row", sec.locator("li").first());
for (let i = 0; i < await sec.locator("li").count(); i++) await rect("b_row" + i, sec.locator("li").nth(i)); await shot("b");
await p.getByRole("button", { name: "Settings of Iron Rails" }).tap(); await p.waitForTimeout(400); await rect("c_row", sec.locator("li").first()); await shot("c");
await p.goto(B + "/app?tab=needs-you"); await p.getByText("Posts to approve").waitFor(); await p.waitForTimeout(900);
const ap = p.getByRole("button", { name: "Approve" }); await rect("d_approve", ap); await rect("d_card", ap.locator("xpath=ancestor::div[2]")); await shot("d");
await ap.tap(); for (const [i, w] of [[1, 60], [2, 250], [3, 900], [4, 1500]]) { await p.waitForTimeout(w); await shot("e" + i); }
console.log(await p.evaluate(() => document.body.innerText.slice(0, 700)));
await p.goto(B + "/app?tab=social-dashboard"); await p.getByText("Channel Alert").waitFor(); await p.waitForTimeout(1200); await rect("f_sec", sec); await shot("f");
await p.getByRole("button", { name: "Show all" }).tap().catch(() => {}); await p.waitForTimeout(400); await rect("g_sec", sec); await shot("g");
await p.goto(B + "/app?tab=calendar"); await p.waitForTimeout(1200); await shot("h");
fs.writeFileSync(out + "/boxes.json", JSON.stringify(box, null, 1)); await b.close();
