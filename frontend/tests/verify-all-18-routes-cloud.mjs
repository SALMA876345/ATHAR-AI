import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const PROD_URL = (process.env.CLOUD_PROD_URL || "https://athar-ai-one.vercel.app").replace(/\/$/, "");
const REPO_ROOT = path.resolve(process.cwd(), "..");

async function fetchJson(url, opts) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json
  }
  return { status: res.status, headers: res.headers, json, text };
}

async function run() {
  const tStart = Date.now();

  // 1. Verify Health + Catalog Summary + All 71 Source-Verified Products & Every Image
  const health = await fetchJson(`${PROD_URL}/api/v1/health`);
  const summary = await fetchJson(`${PROD_URL}/api/v1/catalog/summary`);
  const verifiedProdsRes = await fetchJson(`${PROD_URL}/api/v1/products?catalog_mode=verified_only`);
  const verifiedProducts = Array.isArray(verifiedProdsRes.json) ? verifiedProdsRes.json : [];
  const verifiedArtisansRes = await fetchJson(`${PROD_URL}/api/v1/artisans?catalog_mode=verified_only`);
  const verifiedArtisans = Array.isArray(verifiedArtisansRes.json) ? verifiedArtisansRes.json : [];

  const distinctImages = Array.from(
    new Set(
      verifiedProducts
        .map((p) => p.image_url)
        .filter((u) => typeof u === "string" && u.trim().length > 0 && !u.startsWith("placeholder://"))
    )
  );
  const imageAudit = [];
  for (const imgPath of distinctImages) {
    const fullUrl = imgPath.startsWith("http") ? imgPath : `${PROD_URL}${imgPath.startsWith("/") ? "" : "/"}${imgPath}`;
    const r = await fetch(fullUrl);
    const ct = r.headers.get("content-type") || "";
    const buf = await r.arrayBuffer();
    imageAudit.push({
      image_url: imgPath,
      status: r.status,
      content_type: ct,
      bytes: buf.byteLength,
      ok: r.status === 200 && ct.startsWith("image/") && buf.byteLength > 0,
    });
  }

  const sampleProductId = verifiedProducts[0]?.id || 1;
  const sampleArtisanSlug = verifiedArtisans[0]?.slug || "liwa-dates";

  // 2. AI Search + Strict Budget Filtering Verification (EN <= 150 AED, AR <= 200 AED)
  const discEn = await fetchJson(`${PROD_URL}/api/v1/discovery/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "Find me a traditional Emirati gift under AED 150",
      locale: "en",
      catalog_mode: "verified_only",
      top_k: 6,
    }),
  });
  const enRecs = discEn.json?.recommendations || [];
  const enBudgetViolations = enRecs.filter(
    (r) => r.product.price_aed === null || r.product.price_aed === undefined || r.product.price_aed > 150
  ).length;

  const discAr = await fetchJson(`${PROD_URL}/api/v1/discovery/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم",
      locale: "ar",
      catalog_mode: "verified_only",
      top_k: 6,
    }),
  });
  const arRecs = discAr.json?.recommendations || [];
  const arBudgetViolations = arRecs.filter(
    (r) => r.product.price_aed === null || r.product.price_aed === undefined || r.product.price_aed > 200
  ).length;

  // 3. Real Visitor Registration + Real Login + Heritage Passport Stamp + Duplicate Prevention
  const probeEmail = `qa-final-${Date.now()}@athar-verify.test`;
  const probePass = "FinalVerifyPass123!";
  const regRes = await fetchJson(`${PROD_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: probeEmail,
      password: probePass,
      full_name: "Final QA Visitor",
      role: "visitor",
      preferred_locale: "en",
    }),
  });
  const loginRes = await fetchJson(`${PROD_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: probeEmail, password: probePass }),
  });
  const visitorToken = loginRes.json?.access_token || "";
  const passportBefore = await fetchJson(`${PROD_URL}/api/v1/passport/me`, {
    headers: { Authorization: `Bearer ${visitorToken}` },
  });
  const stamp1 = await fetchJson(`${PROD_URL}/api/v1/passport/collect`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${visitorToken}` },
    body: JSON.stringify({ code: "LIWA-CLAY03" }),
  });
  const stamp2Dup = await fetchJson(`${PROD_URL}/api/v1/passport/collect`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${visitorToken}` },
    body: JSON.stringify({ code: "LIWA-CLAY03" }),
  });

  // 4. Security Lockdown Verification
  const docsResp = await fetch(`${PROD_URL}/api/v1/docs`);
  const openapiResp = await fetch(`${PROD_URL}/api/v1/openapi.json`);
  const orgUnauth = await fetch(`${PROD_URL}/api/v1/analytics/organizer`);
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
      email: `qa-art-${Date.now()}@athar-verify.test`,
      password: "ProbePassword123!",
      full_name: "Blocked Artisan",
      role: "artisan",
      preferred_locale: "en",
    }),
  });
  const demoAccs = await fetchJson(`${PROD_URL}/api/v1/auth/demo-accounts`);
  const fbBefore = await fetchJson(`${PROD_URL}/api/v1/feedback/summary`);

  // 5. Real Chrome Playwright Verification across ALL 18 routes (EN + AR)
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  const localhostRequests = [];
  const api5xx = [];
  const pageErrors = [];
  const consoleErrors = [];

  page.on("request", (req) => {
    const u = req.url();
    if (u.includes("127.0.0.1") || u.includes("localhost")) localhostRequests.push(u);
  });
  page.on("response", (res) => {
    if (res.url().includes("/api/v1/") && res.status() >= 500) {
      api5xx.push({ url: res.url(), status: res.status() });
    }
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // Root redirect check
  const rootResp = await page.goto(`${PROD_URL}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
  const rootFinalUrl = page.url();

  // Seed visitor auth token in localStorage so authenticated visitor pages render full data cleanly
  await page.evaluate((tok) => window.localStorage.setItem("athar_token", tok), visitorToken);

  const routeSuffixes = [
    "",
    "/discover",
    "/marketplace",
    `/products/${sampleProductId}`,
    "/artisans",
    `/artisans/${sampleArtisanSlug}`,
    "/journey",
    "/passport",
    "/memory",
    "/favorites",
    "/inquiries",
    "/artisan/onboarding",
    "/artisan/dashboard",
    "/artisan/products",
    "/organizer/dashboard",
    "/organizer/impact",
    "/feedback",
  ];

  const routeResults = [];
  for (const locale of ["en", "ar"]) {
    for (const suffix of routeSuffixes) {
      const routePath = `/${locale}${suffix}`;
      const resp = await page.goto(`${PROD_URL}${routePath}`, { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForTimeout(250);
      const metrics = await page.evaluate(() => {
        const dirEl = document.querySelector("[dir]");
        const imgs = Array.from(document.querySelectorAll("img"));
        const brokenImages = imgs.filter((i) => !i.complete || i.naturalWidth === 0).length;
        return {
          dir: dirEl ? dirEl.getAttribute("dir") : "",
          textLen: (document.body.innerText || "").trim().length,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          totalImages: imgs.length,
          brokenImages,
        };
      });
      const expectedDir = locale === "ar" ? "rtl" : "ltr";
      const ok =
        (resp?.status() || 500) < 400 &&
        metrics.dir === expectedDir &&
        metrics.textLen > 50 &&
        metrics.brokenImages === 0 &&
        metrics.scrollWidth <= metrics.innerWidth + 2;
      routeResults.push({
        route: routePath,
        status: resp?.status() || 0,
        ok,
        ...metrics,
      });
    }
  }

  // 6. Real Browser Feedback Submission via /en/feedback
  await page.goto(`${PROD_URL}/en/feedback`, { waitUntil: "networkidle", timeout: 45000 });
  await page.fill("#part-code", "QA-FINAL-VERIFY");
  await page.fill("#fb-valuable", "Final production E2E persistence verification probe (auto-deleted)");
  await page.click("button[type='submit']");
  await page.waitForTimeout(1800);
  const fbAfter = await fetchJson(`${PROD_URL}/api/v1/feedback/summary`);

  // 7. Mobile Responsiveness (390x844 across 6 EN/AR routes)
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  mobPage.on("request", (req) => {
    const u = req.url();
    if (u.includes("127.0.0.1") || u.includes("localhost")) localhostRequests.push(u);
  });
  const mobileResults = [];
  for (const rPath of ["/en", "/ar", "/en/marketplace", "/ar/discover", "/en/passport", "/ar/feedback"]) {
    await mobPage.goto(`${PROD_URL}${rPath}`, { waitUntil: "networkidle", timeout: 45000 });
    await mobPage.waitForTimeout(300);
    const m = await mobPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      brokenImages: Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    mobileResults.push({
      route: rPath,
      ok: m.scrollWidth <= m.innerWidth + 2 && m.brokenImages === 0,
      ...m,
    });
  }

  await browser.close();

  const report = {
    prod_url: PROD_URL,
    tested_at_utc: new Date().toISOString(),
    duration_sec: Number(((Date.now() - tStart) / 1000).toFixed(2)),
    health: health.json,
    catalog_summary: summary.json,
    verified_products_check: {
      count: verifiedProducts.length,
      verified_businesses_count: verifiedArtisans.length,
      distinct_images_checked: imageAudit.length,
      all_images_http_200: imageAudit.every((x) => x.ok),
      failed_images: imageAudit.filter((x) => !x.ok),
    },
    ai_discovery_check: {
      en_status: discEn.status,
      en_count: enRecs.length,
      en_max_budget_parsed: discEn.json?.extracted_constraints?.max_budget_aed,
      en_budget_violations: enBudgetViolations,
      ar_status: discAr.status,
      ar_count: arRecs.length,
      ar_max_budget_parsed: discAr.json?.extracted_constraints?.max_budget_aed,
      ar_budget_violations: arBudgetViolations,
    },
    auth_and_passport_check: {
      probe_email: probeEmail,
      register_status: regRes.status,
      login_status: loginRes.status,
      passport_code: passportBefore.json?.passport_code || null,
      first_stamp_status: stamp1.status,
      first_stamp_already_collected: stamp1.json?.already_collected,
      duplicate_stamp_prevented: stamp2Dup.json?.already_collected === true,
    },
    security_checks: {
      https_url: PROD_URL.startsWith("https://"),
      hsts_present: Boolean(health.headers.get("strict-transport-security")),
      public_testing_mode: health.json?.public_testing_mode === true,
      docs_404: docsResp.status === 404,
      openapi_404: openapiResp.status === 404,
      organizer_analytics_blocked: orgUnauth.status === 401 || orgUnauth.status === 403,
      organizer_demo_login_blocked_403: orgLogin.status === 403,
      artisan_demo_login_blocked_403: artLogin.status === 403,
      artisan_self_register_blocked_403: artReg.status === 403,
      demo_accounts_exposed_roles: (demoAccs.json?.accounts || []).map((a) => a.role),
      feedback_individual_responses_redacted:
        Array.isArray(fbBefore.json?.responses) && fbBefore.json.responses.length === 0,
    },
    root_redirect: {
      status: rootResp?.status() || 0,
      final_url: rootFinalUrl,
      ok: rootFinalUrl.endsWith("/en"),
    },
    routes_summary: {
      total_checked: routeResults.length,
      passed: routeResults.filter((r) => r.ok).length,
      failed: routeResults.filter((r) => !r.ok),
    },
    routes: routeResults,
    mobile_summary: {
      total_checked: mobileResults.length,
      passed: mobileResults.filter((m) => m.ok).length,
      failed: mobileResults.filter((m) => !m.ok),
    },
    feedback_submission_check: {
      before_count: fbBefore.json?.genuine_responses_count,
      after_count: fbAfter.json?.genuine_responses_count,
      persisted: fbAfter.json?.genuine_responses_count === (fbBefore.json?.genuine_responses_count ?? 0) + 1,
    },
    runtime_hygiene: {
      localhost_requests: localhostRequests,
      api_5xx: api5xx,
      page_errors: pageErrors,
      console_errors: consoleErrors,
    },
  };

  const outPath = path.join(REPO_ROOT, "data", "evaluation", "final_cloud_18route_verification.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf-8");

  console.log(
    `FINAL_CLOUD_18ROUTE_DONE routes=${report.routes_summary.passed}/${report.routes_summary.total_checked} ` +
      `root_ok=${report.root_redirect.ok} verified_products=${report.verified_products_check.count} ` +
      `images_ok=${report.verified_products_check.all_images_http_200}(${report.verified_products_check.distinct_images_checked}) ` +
      `en_budget_viol=${enBudgetViolations} ar_budget_viol=${arBudgetViolations} ` +
      `dup_stamp_blocked=${report.auth_and_passport_check.duplicate_stamp_prevented} ` +
      `fb_persisted=${report.feedback_submission_check.persisted} ` +
      `mobile=${report.mobile_summary.passed}/${report.mobile_summary.total_checked} ` +
      `localhost_leaks=${localhostRequests.length} api_5xx=${api5xx.length} page_errs=${pageErrors.length} console_errs=${consoleErrors.length}`
  );
  if (report.routes_summary.failed.length > 0) {
    console.log("FAILED_ROUTES:", JSON.stringify(report.routes_summary.failed));
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
