// The public website (v6.8.39): one stylesheet, nothing loaded from other
// sites, no dead links, and every address people may have saved still works.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), "utf8");
const PAGES = ["index.html", "about.html", "features.html", "contact.html", "forums.html", "blog-proof-of-personhood.html"];
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

test("public pages load their intended stylesheet, and scripts, styles, fonts and pictures from this site only", () => {
  for (const p of PAGES) {
    const html = read(p);
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1].split("?")[0]);
    assert.deepEqual(sheets, [p === "index.html" ? "css/style.css" : "css/site.css"], p);
    for (const [, u] of html.matchAll(/<(?:script|img|iframe|source)[^>]*\ssrc="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(u), p + " " + u);
  }
  const css = read("css/site.css");
  assert.ok(!/@import|url\(["']?(https?:)?\/\//.test(css));
  assert.ok(existsSync(new URL("fonts/atkinson-next.woff2", ROOT)) && existsSync(new URL("fonts/OFL.txt", ROOT)));
  assert.ok(existsSync(new URL("js/vendor/qrcode.LICENSE.txt", ROOT)));
});

test("every link inside the site goes to a page and a section that exist", () => {
  for (const p of PAGES) {
    for (const [, u] of read(p).matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(u)) continue;
      const [path, hash] = u.split("#");
      const file = path.split("?")[0] || p;
      assert.ok(existsSync(new URL(file, ROOT)), `${p} -> ${u}`);
      if (hash) assert.ok(ids(read(file)).has(hash), `${p} -> ${u}: no such section`);
    }
  }
});

test("section addresses from before the redesign still work", () => {
  const want = {
    "about.html": ["a1", "a2", "a3", "a3-1", "a3-2", "a3-3", "a3-4", "a4", "a5", "a6", "a7", "a8"],
    "features.html": ["f1", "f1-1", "f1-2", "f1-3", "f2", ...Array.from({ length: 9 }, (_, i) => "f3-" + (i + 1)), "f3", "f4", "f5"],
    "blog-proof-of-personhood.html": ["s1", "s2", "s2-1", "s2-2", "s2-3", "s3", "s4", "s4-1", "s4-2", "s5", "s6", "s7"]
  };
  for (const [p, list] of Object.entries(want)) {
    const have = ids(read(p));
    for (const id of list) assert.ok(have.has(id), p + "#" + id);
  }
});

test("each page has one h1, a main area, a skip link and unique ids (I5)", () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, p);
    assert.match(html, /<html lang="en">/);
    if (p === "index.html") {
      assert.match(read("js/nav.js"), /Skip to main content/);
    } else {
      assert.match(html, /class="skip-link" href="#main-content"/);
    }
    assert.match(html, /<main id="main-content"/);
    assert.ok(!/role="menu"/.test(html), p + ": a list of links is not an application menu");
    const all = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(all.length, new Set(all).size, p + ": repeated id");
  }
  assert.ok(!/role="menu"/.test(read("js/nav.js")));
});

test("landing page keeps the original minimal QR layout", () => {
  const html = read("index.html");
  assert.match(html, /class="qr-box home-qr" id="myQr"/);
  assert.match(html, /How does this work\?/);
  assert.match(html, /<button class="btn focus-reveal" id="qrFullscreenBtn"/, "full screen has a keyboard way in, hidden until focused");
  assert.ok(!/class="[^"]*\bhero\b/.test(html));
  assert.ok(!html.includes("Meet in real life. Get a signed record."));
});

// Every #hex colour in a file that is not black, white or grey.
const coloured = (text) => [...text.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(([hex]) => hex.toLowerCase()).filter((hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1);
  return !(h.slice(0, 2) === h.slice(2, 4) && h.slice(2, 4) === h.slice(4, 6));
});

test("public pages, their illustrations and the shared menu are monochrome", () => {
  for (const p of ["css/site.css", ...PAGES, "js/nav.js", "img/step1-hello.svg", "img/step2-accept.svg", "img/step3-receipt.svg"]) {
    assert.deepEqual(coloured(read(p)), [], p);
  }
});

test("shared app styles are monochrome apart from result and warning colours", () => {
  // Red: stop, or an error. Pale green and red: a check passed or failed. No blue.
  const allowed = { "css/app.css": ["#c81e1e", "#c00"], "css/style.css": ["#eaffea", "#c8f2c8", "#ffecec", "#ffd0d0"] };
  for (const [p, ok] of Object.entries(allowed)) assert.deepEqual(coloured(read(p)).filter((c) => !ok.includes(c)), [], p);
});

test("app pages use no blue", () => {
  for (const p of ["scan", "accept", "check", "receipt", "account", "settings", "login", "org-login"]) {
    const blue = coloured(read(p + ".html")).filter((c) => {
      const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1);
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      return b > r + 10 && b > g + 10;
    });
    assert.deepEqual(blue, [], p);
  }
});

test("each app page has one h1, and its menu is not announced as an application menu (I5)", () => {
  for (const p of ["scan", "accept", "check", "receipt", "account", "settings", "login", "org-login"]) {
    const html = read(p + ".html");
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, p);
    assert.ok(!/role="menu"/.test(html), p);
  }
});
