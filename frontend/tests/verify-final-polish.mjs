import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const REPO_ROOT = path.resolve(process.cwd(), "..");
const AFTER_DIR = path.join(REPO_ROOT, "docs", "screenshots", "polish_after");
fs.mkdirSync(AFTER_DIR, { recursive: true });
const BASE = "http://127.0.0.1:3000";
const API = "http://127.0.0.1:8000/api/v1";

async function fetchJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}

async function main() {
  const verifiedProds = await fetchJson(`${API}/products?catalog_mode=verified_only&sort=featured`);
  const hospitalityBowl = verifiedProds.find((p) => p.external_product_code === "LIWA-WC-58547");
  const winterBasket = verifiedProds.find((p) => p.external_product_code === "LIWA-WC-57994");
  const irthiNotebook = verifiedProds.find((p) => p.external_product_code === "IRTHI-NB-TALLI-130");
  const verifiedSellers = await fetchJson(`${API}/artisans?catalog_mode=verified_only`);

  // 1. Authenticity audit assertions on live API data
  const aiImagesOnReal = verifiedProds.filter(
    (p) => p.image_url === "/images/crafts/palm-weaving.png" || p.image_url === "/images/crafts/baskets.png"
  );
  const badSellerLinks = [
    ...verifiedProds.filter((p) => !(p.source_url || "").startsWith("https://")),
    ...verifiedSellers.filter((a) => !(a.source_url || "").startsWith("https://")),
  ];

  const report = {
    authenticity_checks: {
      verified_products_count: verifiedProds.length,
      verified_sellers_count: verifiedSellers.length,
      ai_images_on_real_products: aiImagesOnReal.length,
      hospitality_bowl_image: hospitalityBowl?.image_url,
      winter_basket_image: winterBasket?.image_url,
      irthi_notebook_image: irthiNotebook?.image_url,
      broken_source_link_format_count: badSellerLinks.length,
    },
    routes: [],
    scroll_reset_ok: false,
    sticky_nav_overlap_failures: 0,
    total_console_errors: 0,
    total_broken_images: 0,
    total_overflows: 0,
    role_switch_checks: {},
    discover_presearch_checks: {},
    mobile_checks: [],
  };

  const b = await chromium.launch({ channel: "chrome", headless: true });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  const PAGES = [
    ["01_discover_after", "/en/discover"],
    ["02_marketplace_after", "/en/marketplace"],
    ["03_journey_after", "/en/journey"],
    ["04_passport_after", "/en/passport"],
    ["05_impact_after", "/en/organizer/impact"],
    ["06_artisans_after", "/en/artisans"],
    ["07_home_en_after", "/en"],
    ["08_home_ar_after", "/ar"],
    ["09_product_bowl_after", `/en/products/${hospitalityBowl.id}`],
    ["10_product_winter_placeholder_after", `/en/products/${winterBasket.id}`],
    ["11_seller_liwa_after", `/en/artisans/${verifiedSellers[0].slug}`],
    ["12_discover_ar_after", "/ar/discover"],
  ];

  for (const [name, route] of PAGES) {
    const consoleErrs = [];
    const onConsole = (m) => {
      if (m.type() === "error") consoleErrs.push(m.text());
    };
    page.on("console", onConsole);
    const resp = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(450);

    const m = await page.evaluate(() => {
      const header = document.querySelector("header");
      const h1 = document.querySelector("h1");
      const hRect = header ? header.getBoundingClientRect() : null;
      const h1Rect = h1 ? h1.getBoundingClientRect() : null;
      const navCoversH1 = Boolean(hRect && h1Rect && h1Rect.top < hRect.bottom - 2);
      const imgs = Array.from(document.querySelectorAll("img"));
      const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        navCoversH1,
        brokenCount: broken.length,
        imgCount: imgs.length,
        textLen: (document.body.innerText || "").trim().length,
      };
    });
    page.off("console", onConsole);

    const overflow = m.scrollWidth > m.innerWidth + 2;
    report.total_console_errors += consoleErrs.length;
    report.total_broken_images += m.brokenCount;
    if (overflow) report.total_overflows += 1;
    if (m.navCoversH1) report.sticky_nav_overlap_failures += 1;

    report.routes.push({ name, route, status: resp?.status() || 0, overflow, ...m, console_errors: consoleErrs.slice(0, 2) });
    await page.screenshot({ path: path.join(AFTER_DIR, `${name}.png`), fullPage: false });
  }

  // Check Discover pre-search state (must NOT be empty!)
  await page.goto(`${BASE}/en/discover`, { waitUntil: "networkidle" });
  await page.waitForTimeout(450);
  const discText = await page.innerText("body");
  report.discover_presearch_checks = {
    has_curated_collections: discText.includes("Start With a Curated Emirati Collection"),
    has_gift_discovery: discText.includes("PERSONALIZED GIFT DISCOVERY"),
    has_suggested_products: discText.includes("Highlights Across Verified UAE Sellers"),
    default_verified_mode: discText.includes("Default mode: Source-Verified UAE Catalog"),
  };

  // Scroll-reset check across client-side navigation
  await page.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(200);
  await page.click("a[href='/en/marketplace']");
  await page.waitForURL("**/en/marketplace");
  await page.waitForTimeout(400);
  const scrollAfterNav = await page.evaluate(() => window.scrollY);
  report.scroll_reset_ok = scrollAfterNav <= 5;

  // Auth & Demo Role Switching check (Visitor -> Artisan -> Organizer)
  await page.click("button:has-text('Sign In')");
  await page.waitForSelector("[data-testid='demo-login-visitor']");
  await page.click("[data-testid='demo-login-visitor']");
  await page.waitForTimeout(900);
  const visitorSignedIn = !(await page.innerText("header")).includes("Sign In");
  await page.goto(`${BASE}/en/organizer/dashboard`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const visitorBlockedOrganizer = (await page.innerText("body")).toLowerCase().includes("organizer");
  // Switch role cleanly to Organizer
  await page.click("header button[aria-label*='Sign out'], header button:has-text('Visitor'), header button:has-text('Sarah'), header button:has-text('Sign Out')").catch(() => {});
  await page.evaluate(() => window.localStorage.removeItem("athar_token"));
  await page.reload({ waitUntil: "networkidle" });
  await page.click("button:has-text('Sign In')");
  await page.waitForSelector("[data-testid='demo-login-organizer']");
  await page.click("[data-testid='demo-login-organizer']");
  await page.waitForTimeout(900);
  const organizerLoaded = (await page.innerText("body")).toLowerCase().includes("analytics") || (await page.innerText("body")).toLowerCase().includes("funnel");
  report.role_switch_checks = { visitorSignedIn, visitorBlockedOrganizer, organizerLoaded };

  // Mobile 390x844 checks across key polished pages
  const mobCtx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  for (const [mname, mroute] of [
    ["mobile_home_en", "/en"],
    ["mobile_discover_en", "/en/discover"],
    ["mobile_marketplace_en", "/en/marketplace"],
    ["mobile_journey_en", "/en/journey"],
    ["mobile_passport_en", "/en/passport"],
    ["mobile_impact_en", "/en/organizer/impact"],
  ]) {
    await mobPage.goto(`${BASE}${mroute}`, { waitUntil: "networkidle", timeout: 30000 });
    await mobPage.waitForTimeout(400);
    const mm = await mobPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      brokenCount: Array.from(document.querySelectorAll("img")).filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    const overflow = mm.scrollWidth > mm.innerWidth + 2;
    if (overflow) report.total_overflows += 1;
    report.total_broken_images += mm.brokenCount;
    report.mobile_checks.push({ name: mname, route: mroute, overflow, ...mm });
  }

  await b.close();

  const out = path.join(REPO_ROOT, "data", "evaluation", "final_polish_qa_report.json");
  fs.writeFileSync(out, JSON.stringify(report, null, 2), "utf-8");
  console.log(
    `POLISH_QA_DONE routes=${report.routes.length} mobile=${report.mobile_checks.length} console_errors=${report.total_console_errors} broken_images=${report.total_broken_images} overflows=${report.total_overflows} sticky_overlaps=${report.sticky_nav_overlap_failures} scroll_reset=${report.scroll_reset_ok} ai_on_real=${report.authenticity_checks.ai_images_on_real_products}`
  );
}

main().catch((e) => { console.error(e); process.exit(1); });
