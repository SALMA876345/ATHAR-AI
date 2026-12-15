import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const OUT = path.resolve(process.cwd(), "..", "docs", "screenshots", "polish_before");
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:3000";

const PAGES = [
  ["01_discover_before", "/en/discover"],
  ["02_marketplace_before", "/en/marketplace"],
  ["03_journey_before", "/en/journey"],
  ["04_passport_before", "/en/passport"],
  ["05_impact_before", "/en/organizer/impact"],
  ["06_artisans_before", "/en/artisans"],
];

async function main() {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  for (const [name, route] of PAGES) {
    await p.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 30000 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
  }
  await b.close();
  console.log("BEFORE_SHOTS_DONE", PAGES.length);
}
main().catch((e) => { console.error(e); process.exit(1); });
