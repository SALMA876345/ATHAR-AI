import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const REPO_ROOT = path.resolve(process.cwd(), "..");
const SHOT_DIR = path.join(REPO_ROOT, "docs", "screenshots", "real_marketplace");
const COMP_SHOT_DIR = path.join(REPO_ROOT, "competition_submission", "screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(COMP_SHOT_DIR, { recursive: true });

const BASE = "http://127.0.0.1:3000";
const API = "http://127.0.0.1:8000/api/v1";

async function fetchJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}

async function run() {
  const health = await fetchJson(`${API}/health`);
  const summary = await fetchJson(`${API}/catalog/summary`);
  const verifiedProds = await fetchJson(`${API}/products?catalog_mode=verified_only&sort=featured`);
  const pricedProd = verifiedProds.find((p) => p.price_aed !== null);
  const porProd = verifiedProds.find((p) => p.price_aed === null);
  const verifiedSellers = await fetchJson(`${API}/artisans?catalog_mode=verified_only`);
  const verifiedSeller = verifiedSellers[0];

  const routes = [
    ["home_en", "/en"],
    ["marketplace_en", "/en/marketplace"],
    ["discover_en", "/en/discover"],
    ["product_verified_priced_en", `/en/products/${pricedProd.id}`],
    ["product_verified_por_en", `/en/products/${porProd.id}`],
    ["artisans_en", "/en/artisans"],
    ["seller_verified_en", `/en/artisans/${verifiedSeller.slug}`],
    ["journey_en", "/en/journey"],
    ["passport_en", "/en/passport"],
    ["memory_en", "/en/memory"],
    ["favorites_en", "/en/favorites"],
    ["inquiries_en", "/en/inquiries"],
    ["onboarding_en", "/en/artisan/onboarding"],
    ["artisan_dashboard_en", "/en/artisan/dashboard"],
    ["artisan_products_en", "/en/artisan/products"],
    ["organizer_dashboard_en", "/en/organizer/dashboard"],
    ["impact_simulator_en", "/en/organizer/impact"],
    ["feedback_en", "/en/feedback"],
    ["home_ar", "/ar"],
    ["marketplace_ar", "/ar/marketplace"],
    ["discover_ar", "/ar/discover"],
    ["product_verified_ar", `/ar/products/${pricedProd.id}`],
    ["artisans_ar", "/ar/artisans"],
  ];

  const report = {
    backend_health: health,
    catalog_summary: summary,
    routes_checked: [],
    interactive_checks: {},
    total_console_errors: 0,
    total_broken_images: 0,
    total_overflow_failures: 0,
  };

  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  for (const [name, routePath] of routes) {
    const consoleErrs = [];
    const pageErrs = [];
    const onConsole = (m) => {
      if (m.type() === "error") consoleErrs.push(m.text());
    };
    const onPageErr = (e) => pageErrs.push(String(e));
    page.on("console", onConsole);
    page.on("pageerror", onPageErr);

    const resp = await page.goto(`${BASE}${routePath}`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(450);

    const metrics = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        imgCount: imgs.length,
        brokenImgs: broken,
        dir: document.documentElement.getAttribute("dir") || "ltr",
        textLen: (document.body.innerText || "").trim().length,
      };
    });

    page.off("console", onConsole);
    page.off("pageerror", onPageErr);

    const overflow = metrics.scrollWidth > metrics.innerWidth + 2;
    report.total_console_errors += consoleErrs.length + pageErrs.length;
    report.total_broken_images += metrics.brokenImgs.length;
    if (overflow) report.total_overflow_failures += 1;

    report.routes_checked.push({
      name,
      path: routePath,
      status: resp ? resp.status() : 0,
      overflow,
      img_count: metrics.imgCount,
      broken_images: metrics.brokenImgs,
      dir: metrics.dir,
      text_len: metrics.textLen,
      console_errors: consoleErrs.slice(0, 3),
      page_errors: pageErrs.slice(0, 3),
    });

    if (
      [
        "home_en",
        "home_ar",
        "marketplace_en",
        "marketplace_ar",
        "product_verified_priced_en",
        "product_verified_por_en",
        "artisans_en",
        "seller_verified_en",
      ].includes(name)
    ) {
      await page.screenshot({ path: path.join(SHOT_DIR, `${name}_desktop.png`), fullPage: false });
      if (["home_en", "home_ar", "marketplace_en", "product_verified_priced_en"].includes(name)) {
        await page.screenshot({ path: path.join(COMP_SHOT_DIR, `${name}_real_catalog.png`), fullPage: false });
      }
    }
  }

  // Interactive Arabic Gulf Discovery with Arabic-Indic numerals (٢٠٠ -> 200)
  await page.goto(`${BASE}/ar/discover`, { waitUntil: "networkidle" });
  await page.waitForTimeout(350);
  await page.fill("input[placeholder*='مثال']", "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1400);
  const arBody = await page.innerText("body");
  report.interactive_checks.arabic_gulf_discovery_200 = {
    budget_chip_200: arBody.includes("200 AED"),
    has_explain_ai: arBody.includes("تفاصيل AI"),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "discover_ar_gulf_200_desktop.png"), fullPage: false });
  await page.screenshot({ path: path.join(COMP_SHOT_DIR, "discover_ar_real_catalog.png"), fullPage: false });

  // Mobile 390x844 checks
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  const mobileChecks = [];
  for (const [mname, mpath] of [
    ["home_en_mobile", "/en"],
    ["marketplace_en_mobile", "/en/marketplace"],
    ["marketplace_ar_mobile", "/ar/marketplace"],
    ["product_verified_mobile", `/en/products/${pricedProd.id}`],
  ]) {
    await mobPage.goto(`${BASE}${mpath}`, { waitUntil: "networkidle", timeout: 30000 });
    await mobPage.waitForTimeout(400);
    const mm = await mobPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      brokenImgs: Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    const ov = mm.scrollWidth > mm.innerWidth + 2;
    if (ov) report.total_overflow_failures += 1;
    report.total_broken_images += mm.brokenImgs;
    mobileChecks.push({ name: mname, overflow: ov, ...mm });
    await mobPage.screenshot({ path: path.join(SHOT_DIR, `${mname}.png`), fullPage: false });
  }
  report.interactive_checks.mobile_checks = mobileChecks;

  await browser.close();

  const outFile = path.join(REPO_ROOT, "data", "evaluation", "live_browser_qa_real_catalog.json");
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2), "utf-8");
  console.log(
    `LIVE_QA_DONE routes=${report.routes_checked.length} console_errors=${report.total_console_errors} broken_images=${report.total_broken_images} overflows=${report.total_overflow_failures} ar_discovery=${JSON.stringify(report.interactive_checks.arabic_gulf_discovery_200)}`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
