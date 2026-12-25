import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { stampModule, stampPage } from "../scripts/stamp-assets.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the page asks for the style and the script of its own version", async () => {
  const html = stampPage(await read("index.html"), "abc");
  assert.ok(html.includes('href="styles.css?v=abc"') && html.includes('src="js/app.js?v=abc"'));
});

test("no module imports another one without the version", async () => {
  for (const file of await readdir(new URL("../js", import.meta.url))) {
    const code = stampModule(await read(`js/${file}`), "abc");
    assert.ok([...code.matchAll(/from "([^"]+)"/g)].every(([, path]) => path.endsWith("?v=abc")), file);
  }
});
