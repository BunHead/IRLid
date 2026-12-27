// UI refresh (v6.8.38): the app look must stay off the public website (which
// has its own, css/site.css, since v6.8.39: tests/public-site.test.mjs), load in the right order on the app pages, and
// never fetch anything from another site (free to use, works offline: C1).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ROOT = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), "utf8");
const APP_PAGES = ["scan", "accept", "check", "receipt", "account", "settings", "login", "org-login"].map((p) => p + ".html");

test("the public pages do not load the app stylesheets", () => {
  for (const p of ["index.html", "about.html", "features.html", "contact.html", "forums.html", "blog-proof-of-personhood.html"]) {
    assert.ok(!/css\/(app|org-ui)\.css/.test(read(p)), p);
  }
  assert.ok(!/@import/.test(read("css/style.css")), "css/style.css pulls nothing in");
});

test("app pages load css/app.css after css/style.css and after their own <style>", () => {
  for (const p of APP_PAGES) {
    const head = read(p).split("</head>")[0];
    const app = head.indexOf('href="css/app.css"');
    assert.ok(app > head.indexOf('href="css/style.css"') && app > head.lastIndexOf("</style>"), p);
  }
  const org = read("Org.html").split("</head>")[0];
  assert.ok(org.indexOf('href="css/org-ui.css"') > org.indexOf('href="css/org.css"'));
});

test("the refresh stylesheets load nothing from anywhere else", () => {
  for (const f of ["css/app.css", "css/org-ui.css"]) assert.ok(!/@import|url\(/.test(read(f)), f);
});

test("settings chips are real buttons that say which one is chosen (I5)", () => {
  const html = read("settings.html");
  assert.equal((html.match(/<button type="button" class="chip-pick/g) || []).length, 16);
  assert.ok(!/<div class="chip-pick/.test(html));
  assert.match(html, /setAttribute\("aria-pressed", "true"\)/);
});
