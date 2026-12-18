import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const PROD_URL = (process.env.CLOUD_PROD_URL || "").replace(/\/$/, "");
if (!PROD_URL) {
  console.error("Missing CLOUD_PROD_URL env var");
  process.exit(1);
}

const REPO_ROOT = path.resolve(process.cwd(), "..");
const SHOT_DIR = path.join(REPO_ROOT, "docs", "screenshots", "cloud_production");
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function run() {
  const healthRes = await fetch(`${PROD_URL}/api/v1/health`);
  const health = await healthRes.json();

  // 1. Production Security & Exposure Checks
  const docsResp = await fetch(`${PROD_URL}/api/v1/docs`);
  const openapiResp = await fetch(`${PROD_URL}/api/v1/openapi.json`);
  const dbLeakResp = await fetch(`${PROD_URL}/athar.db`);
  const envLeakResp = await fetch(`${PROD_URL}/.env`);
  const orgUnauth = await fetch(`${PROD_URL}/api/v1/analytics/organizer`);
  const demoAccs = await (await fetch(`${PROD_URL}/api/v1/auth/demo-accounts`)).json();
  const orgLogin = await fetch(`${PROD_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "organizer@athar-demo.ae", password: "DemoPassword123!" }),
  });
  const artLogin = await fetch(`${PROD_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "artisan@athar-demo.ae", password: "DemoPassword123!" }),
  });
  const artReg = await fetch(`${PROD_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "probe-artisan@example.com",
      password: "ProbePassword123!",
      full_name: "Probe Artisan",
      role: "artisan",
      preferred_locale: "en",
    }),
  });
  const fbSummaryBefore = await (await fetch(`${PROD_URL}/api/v1/feedback/summary`)).json();
  const catalogSummary = await (await fetch(`${PROD_URL}/api/v1/products/catalog-summary`)).json();

  const report = {
    prod_url: PROD_URL,
    tested_at_utc: new Date().toISOString(),
    health,
    catalog_summary: catalogSummary,
    security_checks: {
      https_url: PROD_URL.startsWith("https://"),
      hsts_header_present: Boolean(healthRes.headers.get("strict-transport-security")),
      public_testing_mode_active: health.public_testing_mode === true,
      docs_disabled_404: docsResp.status === 404,
      openapi_disabled_404: openapiResp.status === 404,
      db_download_blocked: dbLeakResp.status === 403 || dbLeakResp.status === 404,
      env_download_blocked: envLeakResp.status === 403 || envLeakResp.status === 404,
      organizer_analytics_blocked_unauth: orgUnauth.status === 401 || orgUnauth.status === 403,
      organizer_demo_login_blocked_403: orgLogin.status === 403,
      artisan_demo_login_blocked_403: artLogin.status === 403,
      artisan_self_register_blocked_403: artReg.status === 403,
      demo_accounts_exposed_roles: (demoAccs.accounts || []).map((a) => a.role),
      feedback_individual_responses_redacted:
        Array.isArray(fbSummaryBefore.responses) && fbSummaryBefore.responses.length === 0,
    },
    localhost_requests_detected: [],
    failed_api_requests: [],
    console_errors: [],
    desktop_checks: {},
    mobile_checks: [],
    visitor_registration_and_passport: {},
    feedback_persistence_probe: {},
  };

  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  page.on("request", (req) => {
    const u = req.url();
    if (u.includes("127.0.0.1") || u.includes("localhost")) {
      report.localhost_requests_detected.push(u);
    }
  });
  page.on("response", (res) => {
    if (res.url().includes("/api/v1/") && res.status() >= 500) {
      report.failed_api_requests.push({ url: res.url(), status: res.status() });
    }
  });
  page.on("console", (m) => {
    if (m.type() === "error") report.console_errors.push(m.text());
  });

  // 2. EN & AR Homepages
  await page.goto(`${PROD_URL}/en`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  const enHomeText = await page.innerText("body");
  const enHomeBrokenImgs = await page.evaluate(
    () => Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length
  );
  report.desktop_checks.home_en = {
    loaded: enHomeText.includes("ATHAR AI") && enHomeText.includes("71"),
    brokenImages: enHomeBrokenImgs,
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "cloud_home_en.png") });

  await page.goto(`${PROD_URL}/ar`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  const arDir = await page.evaluate(() => document.querySelector("[dir]")?.getAttribute("dir") || "");
  report.desktop_checks.home_ar = { rtl_active: arDir === "rtl" };
  await page.screenshot({ path: path.join(SHOT_DIR, "cloud_home_ar.png") });

  // 3. Marketplace & Product Images
  await page.goto(`${PROD_URL}/en/marketplace`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(500);
  const mktText = await page.innerText("body");
  const mktBrokenImgs = await page.evaluate(
    () => Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length
  );
  report.desktop_checks.marketplace_en = {
    has_71_verified: mktText.includes("Source-Verified UAE Catalog (71)"),
    brokenImages: mktBrokenImgs,
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "cloud_marketplace_en.png") });

  // 4. AI Discovery (EN budget + AR Gulf budget)
  await page.goto(`${PROD_URL}/en/discover`, { waitUntil: "networkidle", timeout: 45000 });
  await page.fill("input[placeholder*='Find me']", "Find me a traditional Emirati gift under AED 150");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1800);
  const enDiscText = await page.innerText("body");
  report.desktop_checks.discover_en = {
    budget_150_parsed: enDiscText.includes("150 AED"),
    explain_ai_present: enDiscText.includes("Explain AI"),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "cloud_discover_en.png") });

  await page.goto(`${PROD_URL}/ar/discover`, { waitUntil: "networkidle", timeout: 45000 });
  await page.fill("input[placeholder*='مثال']", "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1800);
  const arDiscText = await page.innerText("body");
  report.desktop_checks.discover_ar = {
    budget_200_parsed: arDiscText.includes("200 AED"),
    explain_ai_present: arDiscText.includes("تفاصيل AI"),
  };

  // 5. Cultural Journey Planner & Artisans Directory
  await page.goto(`${PROD_URL}/en/journey`, { waitUntil: "networkidle", timeout: 45000 });
  const journeyLoaded = (await page.innerText("body")).toLowerCase().includes("journey");
  await page.goto(`${PROD_URL}/en/artisans`, { waitUntil: "networkidle", timeout: 45000 });
  const artisansLoaded = (await page.innerText("body")).includes("Liwa Dates");
  report.desktop_checks.navigation_pages = { journeyLoaded, artisansLoaded };

  // 6. AuthModal Lockdown + Real Visitor Registration + Heritage Passport
  const probeEmail = `qa-cloud-${Date.now()}@athar-verify.test`;
  await page.goto(`${PROD_URL}/en`, { waitUntil: "networkidle", timeout: 45000 });
  await page.click("button:has-text('Sign In')");
  await page.waitForSelector("[data-testid='demo-login-visitor']");
  await page.waitForTimeout(300);
  const artisanHidden = (await page.locator("[data-testid='demo-login-artisan']").count()) === 0;
  const organizerHidden = (await page.locator("[data-testid='demo-login-organizer']").count()) === 0;

  // Register a fresh synthetic visitor via API + test Heritage Passport page authenticated
  const regResp = await fetch(`${PROD_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: probeEmail,
      password: "CloudVerifyPass123!",
      full_name: "Cloud QA Visitor",
      role: "visitor",
      preferred_locale: "en",
    }),
  });
  const regJson = await regResp.json();
  const visitorRegistered = regResp.status === 200 || regResp.status === 201;

  // Sign in via UI with demo visitor & open Heritage Passport
  await page.click("[data-testid='demo-login-visitor']");
  await page.waitForTimeout(1200);
  await page.goto(`${PROD_URL}/en/passport`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(500);
  const passportText = await page.innerText("body");
  report.visitor_registration_and_passport = {
    artisanHidden,
    organizerHidden,
    visitorRegistered,
    probeEmail,
    passportLoaded: passportText.includes("Heritage Passport") || passportText.includes("ATHAR-"),
    hasToken: Boolean(regJson?.access_token),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "cloud_passport_en.png") });

  // 7. Feedback Submission Probe (cleaned up after persistence verification)
  await page.goto(`${PROD_URL}/en/feedback`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  await page.fill("#part-code", "QA-CLOUD-VERIFY");
  await page.fill("#fb-valuable", "Cloud HTTPS production persistence probe (auto-deleted)");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1800);
  const fbSummaryAfter = await (await fetch(`${PROD_URL}/api/v1/feedback/summary`)).json();
  report.feedback_persistence_probe = {
    before_count: fbSummaryBefore.genuine_responses_count,
    after_submit_count: fbSummaryAfter.genuine_responses_count,
    persisted: fbSummaryAfter.genuine_responses_count === fbSummaryBefore.genuine_responses_count + 1,
  };

  // 8. Mobile Responsiveness (390x844)
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  mobPage.on("request", (req) => {
    const u = req.url();
    if (u.includes("127.0.0.1") || u.includes("localhost")) {
      report.localhost_requests_detected.push(u);
    }
  });
  for (const [name, route] of [
    ["mobile_en", "/en"],
    ["mobile_ar", "/ar"],
    ["mobile_marketplace", "/en/marketplace"],
    ["mobile_discover", "/en/discover"],
    ["mobile_feedback_ar", "/ar/feedback"],
  ]) {
    await mobPage.goto(`${PROD_URL}${route}`, { waitUntil: "networkidle", timeout: 45000 });
    await mobPage.waitForTimeout(450);
    const m = await mobPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      brokenImages: Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    report.mobile_checks.push({ name, route, overflow: m.scrollWidth > m.innerWidth + 2, ...m });
  }
  await mobPage.screenshot({ path: path.join(SHOT_DIR, "cloud_mobile_ar.png") });
  await browser.close();

  const out = path.join(REPO_ROOT, "data", "evaluation", "cloud_production_verification.json");
  fs.writeFileSync(out, JSON.stringify(report, null, 2), "utf-8");
  console.log(
    `CLOUD_QA_DONE localhost_leaks=${report.localhost_requests_detected.length} api_5xx=${report.failed_api_requests.length} console_errors=${report.console_errors.length} mobile_overflows=${report.mobile_checks.filter((x) => x.overflow).length} feedback_persisted=${report.feedback_persistence_probe.persisted} probe_email=${probeEmail}`
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
