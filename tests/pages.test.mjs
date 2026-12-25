import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { roundedPath } from "../js/path.js";
import { TEXTS } from "../js/texts.js";
import { renderPage } from "../scripts/build-pages.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const shape = (value) => (value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, shape(value[key])])) : typeof value);

test("both languages have the same texts", async () => {
  const pages = JSON.parse(await read("content/pages.json"));
  assert.deepEqual(shape(TEXTS.en), shape(TEXTS.pt));
  assert.deepEqual(shape(pages.en), shape(pages.pt));
});

test("each page declares its language and marks it in the switch", async () => {
  const [template, content] = [await read("pages/template.html"), JSON.parse(await read("content/pages.json"))];
  for (const [lang, code] of [["pt", "pt-BR"], ["en", "en"]]) {
    const html = renderPage(template, content, lang);
    assert.ok(html.includes(`<html lang="${code}">`) && !html.includes("{{"));
    assert.equal(html.match(/hreflang="([\w-]+)"[^>]*aria-current="page"/)[1], code);
  }
});

test("a missing text stops the publication", async () => {
  assert.throws(() => renderPage("{{unknown}}", { stack: [], pt: {} }, "pt"), /unknown/);
});

test("commands do not collide between languages", () => {
  const owner = new Map();
  for (const { terminal } of Object.values(TEXTS)) for (const [key, name] of Object.entries(terminal.names)) {
    assert.ok(!owner.has(name) || owner.get(name) === key, name);
    owner.set(name, key);
  }
});

test("rails turn with curves and survive repeated points", () => {
  assert.equal(roundedPath([[0, 0], [100, 0], [100, 100]], 20), "M0,0L80,0Q100,0 100,20L100,100");
  assert.equal(roundedPath([[0, 5], [50, 5], [50, 5], [90, 5]]).includes("NaN"), false);
});
