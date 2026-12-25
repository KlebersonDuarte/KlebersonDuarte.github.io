import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { renderPage } from "../scripts/build-pages.mjs";
import { stampModule, stampPage } from "../scripts/stamp-assets.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the page asks for the style and the script of its own version", async () => {
  for (const lang of ["pt", "en"]) {
    const html = stampPage(renderPage(await read("pages/template.html"), JSON.parse(await read("content/pages.json")), lang), "abc");
    assert.ok(html.includes('href="/styles.css?v=abc"') && html.includes('src="/js/app.js?v=abc"'), lang);
  }
});

test("no module imports another one without the version", async () => {
  for (const file of await readdir(new URL("../js", import.meta.url))) {
    const code = stampModule(await read(`js/${file}`), "abc");
    assert.ok([...code.matchAll(/from "([^"]+)"/g)].every(([, path]) => path.endsWith("?v=abc")), file);
  }
});
