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
        assert.ok(r.checked > 15, p + ": measured " + r.checked);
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

test("landing page: makes a valid signed code by itself, with no other site; full screen and New code work", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx, outside } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.clock.install();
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

    // Full screen, from the keyboard, and back.
    await page.focus("#qrFullBtn");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#qrFullscreenHolder canvas");
    assert.equal(await scan(page, "#qrFullscreenHolder"), first, "full screen shows the same code");
    assert.equal(await page.evaluate(() => document.activeElement.id), "qrExitBtn");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#qrFullscreenOverlay", { state: "hidden" });
    assert.equal(await page.evaluate(() => document.activeElement.id), "qrFullBtn", "focus goes back");

    // After 90 seconds it says so, and does not swap the code by itself.
    assert.ok(await page.isHidden("#qrOld"));
    await page.clock.fastForward(95000);
    await page.waitForSelector("#qrOld", { state: "visible" });
    assert.equal(await scan(page, "#myQr"), first, "never replaced by itself");
    await page.click("#qrNewBtn");
    await page.waitForSelector("#myQr canvas");
    assert.notEqual(await scan(page, "#myQr"), first);
    assert.ok(await page.isHidden("#qrOld"));
  } finally { await res.closeAll(); }
});

test("landing page: no location gives plain instructions, and New code tries again", { skip: e2eSkip, timeout: 60000 }, async (t) => {
  const res = cleanup(t);
  try {
    const browser = res.browser(await chromium.launch());
    const { ctx } = await open(browser, { permissions: [] });
    const page = await ctx.newPage();
    await page.goto(SITE);
    await page.waitForSelector("#qrError", { state: "visible" });
    assert.match(await page.textContent("#qrError"), /Location permission denied/);
    assert.ok(await page.isHidden("#qrWait"), "does not claim a code is on its way");
    await ctx.grantPermissions(["geolocation"]);
    await page.click("#qrNewBtn");
    await page.waitForSelector("#myQr canvas");
    assert.ok(await page.isHidden("#qrError"));
  } finally { await res.closeAll(); }
});
