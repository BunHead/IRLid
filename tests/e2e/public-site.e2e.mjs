// End-to-end: the public website (v6.8.39) in a real browser. Every public
// page is checked for text contrast (WCAG AA), text size and sideways
// scrolling. The landing page's code is read back like a phone camera would.
// Served as https://irlid.co.uk, with every other address blocked.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { cleanup } from "./cleanup.mjs";
import { chromium, e2eSkip, ROOT } from "./harness.mjs";

const CONTRAST = readFileSync(new URL("./lib/contrast.js", import.meta.url), "utf8");
const JSQR = readFileSync(join(ROOT, "js/vendor/jsqr.min.js"), "utf8");
const PAGES = ["index.html", "about.html", "features.html", "contact.html", "forums.html", "blog-proof-of-personhood.html"];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const SITE = "https://irlid.co.uk/";

async function open(browser, options = {}) {
  const ctx = await browser.newContext({ geolocation: { latitude: 52.9, longitude: -1.4 }, permissions: ["geolocation"], ...options });
  const outside = [];
  await ctx.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.host !== "irlid.co.uk") { outside.push(u.href); return route.abort(); }
    const f = join(ROOT, u.pathname === "/" ? "index.html" : u.pathname);
    if (!existsSync(f)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: readFileSync(f), contentType: TYPES[extname(f)] || "application/octet-stream" });
  });
  return { ctx, outside };
}
// Read a canvas the way a camera would.
const scan = (page, sel) => page.evaluate((s) => {
  const c = document.querySelector(s + " canvas");
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  const r = jsQR(d.data, c.width, c.height);
  return r && r.data;
}, sel);

test("public pages: readable text, nothing tiny, no sideways scroll, no errors", { skip: e2eSkip, timeout: 120000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    await Promise.all([[1440, 900], [390, 844], [320, 640]].map(async ([width, height]) => {
      const { ctx } = await open(browser, { viewport: { width, height } });
      await ctx.addInitScript(CONTRAST);
      for (const p of PAGES) {
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await page.goto(SITE + p);
        await page.evaluate(() => { document.getElementById("aboutDropdown").open = true; const o = document.getElementById("qrOld"); if (o) o.hidden = false; });
        const r = await page.evaluate(() => window.__contrastReport());
        assert.ok(r.checked > (p === "index.html" ? 5 : 15), p + ": measured " + r.checked);
        assert.deepEqual(r.fails.map((f) => `${f.text} ${f.ratio}:1`), [], `${p} ${width}px`);
        const small = await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 15.9).map((e) => e.textContent.slice(0, 40)));
        assert.deepEqual(small, [], `${p} ${width}px: text under 16px`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${p} ${width}px scrolls sideways`);
        assert.deepEqual(errors, [], p);
        await page.close();
      }
    }));
  } finally { await res.closeAll(); }
});

test("landing page: makes a valid signed code by itself, with no other site", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx, outside } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(SITE);
    await page.waitForSelector("#myQr canvas");
    await page.addScriptTag({ content: JSQR });
    assert.deepEqual(outside, [], "the code is made without any other site");

    const first = await scan(page, "#myQr");
    assert.match(first, /^https:\/\/irlid\.co\.uk\/accept\.html#HZ=/);
    const check = await page.evaluate(async (url) => {
      const hello = await irlidDecompressFromB64url(url.split("#HZ=")[1]);
      return { ok: (await verifyHelloOfferAsync(hello)).ok, saved: canonical(irlidDecodeB64urlJson(localStorage.getItem("irlid_last_hello_b64"))) === canonical(hello) };
    }, first);
    assert.deepEqual(check, { ok: true, saved: true }, "signed, and the Scan page will find the same code");

    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to main content");
    const help = page.getByRole("link", { name: "How does this work?" });
    await help.click();
    await page.waitForURL("**/about.html#a2");
  } finally { await res.closeAll(); }
});

test("landing page: a big, sharp code that survives zooming, and full screen from the keyboard", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(SITE);
    await page.waitForSelector("#myQr canvas");
    await page.addScriptTag({ content: JSQR });
    const code = () => page.evaluate(() => { const c = document.querySelector("#myQr canvas"); return { px: c.width, css: c.getBoundingClientRect().width }; });
    const before = await code();
    assert.equal(before.px, Math.floor(before.css * 3), "drawn at the screen's own resolution, not squashed");
    assert.ok(before.css >= 390 * 0.8, "fills the phone: " + before.css);

    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 3 });
    await page.waitForFunction(() => visualViewport.scale > 2.9);
    await page.waitForTimeout(400); // longer than the 150 ms redraw delay
    assert.deepEqual(await code(), before, "pinch zoom does not redraw the code smaller");
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });

    const button = page.locator("#qrFullscreenBtn");
    assert.ok((await button.boundingBox()).width <= 1, "out of sight until focused");
    await page.locator(".site-nav a").last().focus();
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "qrFullscreenBtn");
    assert.ok((await button.boundingBox()).height >= 44, "shown when focused");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#qrFullscreenHolder canvas");
    assert.equal(await scan(page, "#qrFullscreenHolder"), await scan(page, "#myQr"), "the same code");
    await page.keyboard.press("Tab");
    assert.ok(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("dialog")), "focus never lands behind it");
    await page.locator("#qrFullscreen button").focus();
    await page.keyboard.press("Enter");
    await page.waitForSelector("#qrFullscreen", { state: "hidden" });
    assert.equal(await page.evaluate(() => document.activeElement.id), "qrFullscreenBtn", "focus goes back");
  } finally { await res.closeAll(); }
});

test("menus: Escape gives focus back, tabbing out closes, and the current page is marked", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx } = await open(browser, { viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    for (const p of ["index.html", "about.html", "check.html"]) {
      await page.goto(SITE + p);
      const menu = page.locator("#aboutDropdown");
      const isOpen = () => menu.evaluate((d) => d.open);
      await menu.locator("summary").focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      assert.ok(await isOpen(), p);
      await page.keyboard.press("Escape");
      assert.ok(!(await isOpen()), p);
      assert.equal(await page.evaluate(() => document.activeElement.tagName), "SUMMARY", p);
      await page.keyboard.press("Enter");
      for (let i = 0; i < 6; i++) await page.keyboard.press("Tab"); // five links, then Login
      assert.equal(await page.evaluate(() => document.activeElement.textContent), "Login", p);
      assert.ok(!(await isOpen()), p + ": closed after tabbing out");
      assert.deepEqual(await page.locator(".site-nav [aria-current=page]").evaluateAll((a) => a.map((x) => x.getAttribute("href"))), [p], p);
    }
  } finally { await res.closeAll(); }
});

test("receipts: a keyboard can open one from the list, and the Check box shows focus", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx } = await open(browser, { viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(SITE + "contact.html");
    await page.evaluate(() => localStorage.setItem("irlid_org_receipts", JSON.stringify([{ receipt_id: "r1", org_name: "Test Venue", created_at: 1766900000 }])));
    await page.goto(SITE + "receipt.html");
    const row = page.getByRole("button", { name: "Test Venue" });
    await row.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/receipt.html?org_receipt=r1");

    await page.goto(SITE + "check.html");
    await page.keyboard.press("Tab");
    await page.locator(".check-input-wrap input").focus();
    assert.equal(await page.locator(".check-input-wrap input").evaluate((e) => getComputedStyle(e).outlineStyle), "solid");
  } finally { await res.closeAll(); }
});

test("landing page: no location shows the original error message", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx } = await open(browser, { permissions: [] });
    const page = await ctx.newPage();
    await page.goto(SITE);
    await page.waitForSelector("#qrError", { state: "visible" });
    const text = (await page.locator("#qrError").innerText()).trim();
    assert.match(text, /^Location/);
    assert.ok(!/\bat \S+:\d+/.test(text), "no stack trace");
    assert.ok(!(await page.locator("#myQr").isVisible()), "no empty space where the code would be");
  } finally { await res.closeAll(); }
});
