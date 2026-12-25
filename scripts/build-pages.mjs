import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const escape = (text) => text.replace(/&(?!\w+;)/g, "&amp;");

export function renderPage(template, content, lang) {
  const stack = content.stack.map(([line, name, tools]) =>
    `        <div data-line="${line}"><dt>${name[lang]}</dt><dd><ul>${tools.map((tool) => `<li class="tag">${tool}</li>`).join("")}</ul></dd></div>`).join("\n");
  const values = { ...content[lang], stack, ptCurrent: lang === "pt" ? ' aria-current="page"' : "", enCurrent: lang === "en" ? ' aria-current="page"' : "" };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (values[key] === undefined) throw new Error(`Missing text "${key}" in ${lang}`);
    return escape(values[key]);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const folder = process.argv[2] ?? ".";
  const template = await readFile("pages/template.html", "utf8");
  const content = JSON.parse(await readFile("content/pages.json", "utf8"));
  await mkdir(`${folder}/en`, { recursive: true });
  await writeFile(`${folder}/index.html`, renderPage(template, content, "pt"));
  await writeFile(`${folder}/en/index.html`, renderPage(template, content, "en"));
}
