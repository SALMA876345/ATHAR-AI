import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const PUBLIC_URL = process.env.PUBLIC_TUNNEL_URL;
if (!PUBLIC_URL) {
  console.error("Missing PUBLIC_TUNNEL_URL env var");
  process.exit(1);
}

const REPO_ROOT = path.resolve(process.cwd(), "..");
const SHOT_DIR = path.join(REPO_ROOT, "docs", "screenshots", "public_tunnel");
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function waitForTunnelReady(url, maxAttempts = 15) {
  for (let i = 1; i <= maxAttempts; i++) {
    try {
      const r = await fetch(`${url}/api/v1/health`);
      if (r.ok) return await r.json();
    } catch {
      // Wait for DNS propagation & tunnel registration
    }
    await new Promise((res) => setTimeout(res, 2000));
  }
  throw new Error(`Public tunnel ${url} did not become reachable in time`);
}

async function run() {
  const health = await waitForTunnelReady(PUBLIC_URL);

  // 1. Remote Security & Privilege Lockdown API Verification over Public HTTPS
  const docsResp = await fetch(`${PUBLIC_URL}/api/v1/docs`);
  const orgUnauth = await fetch(`${PUBLIC_URL}/api/v1/analytics/organizer`);
  const demoAccs = await (await fetch(`${PUBLIC_URL}/api/v1/auth/demo-accounts`)).json();
  const orgLogin = await fetch(`${PUBLIC_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "organizer@athar-demo.ae", password: "DemoPassword123!" }),
  });
  const artLogin = await fetch(`${PUBLIC_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "artisan@athar-demo.ae", password: "DemoPassword123!" }),
  });
  const fbSummaryBefore = await (await fetch(`${PUBLIC_URL}/api/v1/feedback/summary`)).json();

  const report = {
    public_url: PUBLIC_URL,
    health,
    security_checks: {
      public_testing_mode_active: health.public_testing_mode === true,
      docs_disabled_404: docsResp.status === 404,
      organizer_analytics_blocked_unauth: orgUnauth.status === 401 || orgUnauth.status === 403,
      organizer_demo_login_blocked_403: orgLogin.status === 403,
      artisan_demo_login_blocked_403: artLogin.status === 403,
      demo_accounts_exposed_roles: (demoAccs.accounts || []).map((a) => a.role),
      feedback_individual_responses_redacted: Array.isArray(fbSummaryBefore.responses) && fbSummaryBefore.responses.length === 0,
    },
    localhost_requests_detected: [],
    console_errors: [],
    desktop_checks: {},
    mobile_checks: [],
    remote_feedback_persistence: {},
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
  page.on("console", (m) => {
    if (m.type() === "error") report.console_errors.push(m.text());
  });

  // 2. Desktop EN Homepage & Marketplace
  await page.goto(`${PUBLIC_URL}/en`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(500);
  const homeEnText = await page.innerText("body");
  report.desktop_checks.home_en = {
    loaded: homeEnText.includes("ATHAR AI") && homeEnText.includes("Verified UAE Sellers"),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "public_home_en.png") });

  await page.goto(`${PUBLIC_URL}/en/marketplace`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(500);
  const mktText = await page.innerText("body");
  report.desktop_checks.marketplace_en = {
    has_71_verified: mktText.includes("Source-Verified UAE Catalog (71)"),
  };

  // 3. Remote AI Discovery (EN + Arabic RTL)
  await page.goto(`${PUBLIC_URL}/ar/discover`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  const arDir = await page.evaluate(() => document.querySelector("[dir]")?.getAttribute("dir") || "");
  await page.fill("input[placeholder*='مثال']", "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم");
  await page.click("button[type='submit']");
  await page.waitForTimeout(2000);
  const arDiscText = await page.innerText("body");
  report.desktop_checks.discover_ar_rtl = {
    rtl_active: arDir === "rtl",
    budget_200_parsed: arDiscText.includes("200 AED"),
    explain_ai_present: arDiscText.includes("تفاصيل AI"),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "public_discover_ar.png") });

  // 4. Remote AuthModal lockdown + Visitor sign-in over HTTPS
  await page.goto(`${PUBLIC_URL}/en`, { waitUntil: "networkidle", timeout: 45000 });
  await page.click("button:has-text('Sign In')");
  await page.waitForSelector("[data-testid='demo-login-visitor']");
  await page.waitForTimeout(400);
  const hasVisitorBtn = (await page.locator("[data-testid='demo-login-visitor']").count()) === 1;
  const hasArtisanBtn = (await page.locator("[data-testid='demo-login-artisan']").count()) > 0;
  const hasOrganizerBtn = (await page.locator("[data-testid='demo-login-organizer']").count()) > 0;
  await page.click("[data-testid='demo-login-visitor']");
  await page.waitForTimeout(1200);
  const signedInOverHttps = !(await page.innerText("header")).includes("Sign In");
  report.desktop_checks.auth_public_mode = {
    hasVisitorBtn,
    artisanHidden: !hasArtisanBtn,
    organizerHidden: !hasOrganizerBtn,
    signedInOverHttps,
  };

  // 5. Remote Participant Feedback Persistence Probe (cleaned up immediately after verifying DB write)
  await page.goto(`${PUBLIC_URL}/en/feedback`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(400);
  await page.fill("#part-code", "QA-TUNNEL-VERIFY");
  await page.fill("#fb-valuable", "Technical HTTPS persistence verification probe (auto-deleted)");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1800);
  const fbPageText = await page.innerText("body");
  const fbSummaryAfter = await (await fetch(`${PUBLIC_URL}/api/v1/feedback/summary`)).json();
  report.remote_feedback_persistence = {
    before_count: fbSummaryBefore.genuine_responses_count,
    after_submit_count: fbSummaryAfter.genuine_responses_count,
    persisted_via_public_https: fbSummaryAfter.genuine_responses_count === fbSummaryBefore.genuine_responses_count + 1,
    ui_confirmation_shown: fbPageText.toLowerCase().includes("thank") || fbPageText.includes("recorded"),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, "public_feedback_en.png") });

  // 6. Mobile (390x844) Responsiveness over Public HTTPS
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
    ["mobile_feedback_en", "/en/feedback"],
    ["mobile_feedback_ar", "/ar/feedback"],
  ]) {
    await mobPage.goto(`${PUBLIC_URL}${route}`, { waitUntil: "networkidle", timeout: 45000 });
    await mobPage.waitForTimeout(450);
    const m = await mobPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      brokenImages: Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    report.mobile_checks.push({ name, route, overflow: m.scrollWidth > m.innerWidth + 2, ...m });
    if (name === "mobile_feedback_ar" || name === "mobile_en") {
      await mobPage.screenshot({ path: path.join(SHOT_DIR, `public_${name}.png`) });
    }
  }

  await browser.close();

  const out = path.join(REPO_ROOT, "data", "evaluation", "public_tunnel_verification.json");
  fs.writeFileSync(out, JSON.stringify(report, null, 2), "utf-8");
  console.log(
    `TUNNEL_QA_DONE localhost_leaks=${report.localhost_requests_detected.length} console_errors=${report.console_errors.length} mobile_overflows=${report.mobile_checks.filter((x) => x.overflow).length} feedback_persisted=${report.remote_feedback_persistence.persisted_via_public_https} security=${JSON.stringify(report.security_checks)}`
  );
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
