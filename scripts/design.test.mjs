import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const values = (css, prefix) => Object.fromEntries([...css.matchAll(new RegExp(`--${prefix}([a-z0-9-]+):\\s*([^;]+);`, "g"))].map((m) => [m[1], m[2].trim()]));
const tokens = values(read("app/tokens.css"), "nw-");

test("Tailwind and the shared tokens hold the same brand colours", () => {
  const theme = values(read("app/globals.css").split("@theme")[1], "color-");
  for (const name of ["violet", "mint", "sky", "pink", "sun", "paper", "paper-2", "paper-3", "ink", "ink-2", "ink-3", "line", "line-2", "deep", "deep-2"]) assert.equal(theme[name], tokens[name], name);
});

test("brand colours are the ones of the logo file", () => {
  const logo = read("public/brand/star.svg").toLowerCase();
  for (const name of ["violet", "mint", "sky", "pink", "sun"]) assert.ok(logo.includes(tokens[name]), name);
});

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test("text and controls stay readable (WCAG 2.2 AA)", () => {
  for (const [a, b, min] of [["ink", "paper", 4.5], ["ink-2", "paper-2", 4.5], ["ink-3", "paper", 4.5], ["ink-3", "paper-2", 4.5], ["ink", "sun", 4.5], ["danger", "danger-fill", 4.5], ["ok", "ok-fill", 4.5], ["chosen", "card", 4.5], ["edge", "card", 3]]) {
    const c = contrast(tokens[a], tokens[b]);
    assert.ok(c >= min, `${a} on ${b}: ${c.toFixed(2)}`);
  }
});

test("no price is written into the booking or the campaign pages", () => {
  for (const dir of ["components/service", "components/landing", "components/landing/campaign"]) {
    for (const f of readdirSync(new URL(`../${dir}`, import.meta.url)).filter((n) => /\.tsx?$/.test(n))) {
      assert.doesNotMatch(read(`${dir}/${f}`), /\b\d{2,4}(?:[.,]\d{2})?\s*(?:€|EUR\b)/, `${dir}/${f}`);
    }
  }
});

test("every booking text exists in three languages", () => {
  const rows = [...read("lib/service-text.ts").matchAll(/\b(\w+): (\[(?:"(?:[^"\\]|\\.)*"(?:, )?)+\])/g)];
  assert.ok(rows.length > 200);
  for (const [, key, list] of rows) {
    const texts = JSON.parse(list);
    assert.equal(texts.length, 3, key);
    for (const t of texts) assert.ok(typeof t === "string" && (t.trim() || key === "legalEnd"), key); // only German needs a verb at the end
  }
});
