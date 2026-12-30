import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildCatalog, classify, firstParagraph, linesIn, mergeLive, onLine, safeUrl, search, withTool } from "../js/catalog.js";

const NOW = Date.parse("2027-01-10T12:00:00Z");
const curated = { hidden: ["me"], projects: { Known: { title: "Conhecido", lines: ["ia"], text: "Texto", stack: ["Go"] } }, team: [] };
const repo = (name, extra = {}) => ({ name, description: "", url: `https://github.com/x/${name}`, homepage: "", language: "", languages: [], topics: [], license: "", createdAt: "2027-01-05T00:00:00Z", pushedAt: "2027-01-06T00:00:00Z", ...extra });
const live = (name, extra = {}) => ({ name, html_url: `https://github.com/x/${name}`, private: false, fork: false, created_at: "2027-01-05T00:00:00Z", pushed_at: "2027-01-06T00:00:00Z", ...extra });

test("a new public project shows up first without any manual work", () => {
  const catalog = buildCatalog([repo("known"), repo("fresh", { description: "Kafka event API" })], curated, { now: NOW });
  assert.deepEqual(catalog.map((item) => item.id), ["fresh", "known"]);
  assert.equal(catalog[0].isNew, true);
  assert.deepEqual(catalog[0].lines, ["backend"]);
});

test("private, forked and archived repositories never enter the list", () => {
  const answer = [live("a"), live("b", { private: true }), live("c", { fork: true }), live("d", { archived: true })];
  assert.deepEqual(mergeLive([], answer).map((item) => item.name), ["a"]);
});

test("a repository that stopped being public leaves the list", () => {
  assert.deepEqual(mergeLive([repo("gone"), repo("stays")], [live("stays")]).map((item) => item.name), ["stays"]);
});

test("an empty or broken live answer keeps the saved list", () => {
  const snapshot = [repo("a")];
  for (const answer of [[], null, undefined, { message: "rate limit" }]) assert.equal(mergeLive(snapshot, answer), snapshot);
});

test("live data keeps the saved language shares", () => {
  const languages = [{ name: "Go", share: 100 }];
  assert.deepEqual(mergeLive([repo("A", { languages })], [live("a")])[0].languages, languages);
});

test("topics win over the description and the language", () => {
  assert.deepEqual(classify(repo("x", { topics: ["terraform"], description: "Android game", language: "Dart" })), ["nuvem"]);
  assert.deepEqual(classify(repo("x", { description: "Android app" })), ["fullstack"]);
  assert.deepEqual(classify(repo("x", { language: "C#" })), ["backend"]);
  assert.deepEqual(classify(repo("x", { language: "Zig" })), ["sistemas"]);
  assert.deepEqual(classify(repo("x", { description: null, topics: undefined })), ["sistemas"]);
});

test("short words only match whole words", () => {
  assert.deepEqual(classify(repo("email-rapido", { language: "PHP" })), ["backend"]);
});

test("hidden repositories and the hide topic are respected", () => {
  assert.equal(buildCatalog([repo("ME"), repo("b", { topics: ["hide-from-portfolio"] })], curated, { now: NOW }).length, 0);
});

test("a wrong clock does not mark every project as new", () => {
  assert.equal(buildCatalog([repo("a")], curated, { now: Date.parse("2020-01-01") })[0].isNew, false);
});

test("only https links are used", () => {
  for (const value of ["javascript:alert(1)", "http://x.com", "", null, "x"]) assert.equal(safeUrl(value), "");
  assert.equal(safeUrl("https://x.com/a"), "https://x.com/a");
});

test("search ignores accents and matches every word", () => {
  const catalog = buildCatalog([repo("known"), repo("other", { description: "Segurança em Python" })], curated, { now: NOW });
  assert.deepEqual(search(catalog, "seguranca PYTHON").map((item) => item.id), ["other"]);
  assert.equal(search(catalog, "  ").length, 2);
  assert.equal(search(catalog, "zzz").length, 0);
});

test("a project without description uses the start of its README", () => {
  const readme = "# Name\n\n![badge](https://x/y.svg)\n\n<div>\n\nA **security** gate for [CI](https://x). It fails the build on real problems.\n\nMore text here.";
  assert.equal(firstParagraph(readme), "A security gate for CI. It fails the build on real problems.");
  assert.equal(firstParagraph("# Only a title"), "");
  assert.equal(firstParagraph(undefined), "");
  assert.ok(firstParagraph("word ".repeat(200)).length <= 201);
});

test("the written content only uses existing lines and safe links", async () => {
  const content = JSON.parse(await readFile(new URL("../content/curated.json", import.meta.url), "utf8"));
  const ids = new Set(linesIn("pt").map((line) => line.id));
  for (const [name, item] of [...Object.entries(content.projects), ...content.team.map((item) => [item.title, item])]) {
    assert.ok(item.text && item.stack.length, name);
    assert.ok(item.en?.text && Boolean(item.en.proof) === Boolean(item.proof), `${name} in English`);
    assert.ok(item.lines.length && item.lines.every((line) => ids.has(line)), name);
  }
  assert.ok(content.team.every((item) => safeUrl(item.url)));
  const catalog = buildCatalog(Object.keys(content.projects).map((name) => repo(name)), content, { now: NOW });
  for (const line of linesIn("pt")) assert.ok(onLine(catalog, line.id).length, line.id);
});

test("the English list never shows Portuguese text", () => {
  const notes = { hidden: [], team: [], projects: { a: { ...curated.projects.Known, proof: "Prova", en: { text: "Text", proof: "Proof" } }, b: { ...curated.projects.Known, proof: "Prova" } } };
  const [a, b] = buildCatalog([repo("a"), repo("b", { description: "From GitHub" })], notes, { lang: "en", now: NOW });
  assert.deepEqual([a.text, a.proof, b.text, b.proof], ["Text", "Proof", "From GitHub", ""]);
});

test("a technology matches the whole name only", () => {
  const catalog = buildCatalog([repo("a", { language: "Java" }), repo("b", { language: "JavaScript" })], curated, { now: NOW });
  assert.deepEqual(withTool(catalog, "java").map((item) => item.id), ["a"]);
});

test("every technology on the page leads to a project", async () => {
  const [content, pages] = await Promise.all(["content/curated.json", "content/pages.json"].map(async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"))));
  const withoutProject = ["RabbitMQ", "Google Cloud", "Kubernetes", "Kali Linux", "Nmap", "Wireshark"];
  const catalog = buildCatalog(Object.keys(content.projects).map((name) => repo(name)), content, { now: NOW });
  const missing = pages.stack.flatMap(([, , tools]) => tools).filter((tool) => !withTool(catalog, tool).length);
  assert.deepEqual(missing.sort(), withoutProject.sort());
});

test("no project repeats a technology or spells it differently from the page", async () => {
  const [content, pages] = await Promise.all(["content/curated.json", "content/pages.json"].map(async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"))));
  const squash = (name) => name.toLowerCase().replace(/[^a-z0-9+#]/g, "");
  const official = new Map(pages.stack.flatMap(([, , tools]) => tools).map((tool) => [squash(tool), tool]));
  for (const [name, { stack }] of [...Object.entries(content.projects), ...content.team.map((item) => [item.title, item])]) {
    assert.equal(new Set(stack.map(squash)).size, stack.length, name);
    for (const tool of stack) assert.equal(official.get(squash(tool)) ?? tool, tool, name);
  }
});
