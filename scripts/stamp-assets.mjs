import { readdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const stampPage = (html, version) => html.replace(/((?:href|src)=")(\/(?:styles\.css|js\/[\w-]+\.js))(")/g, `$1$2?v=${version}$3`);
export const stampModule = (code, version) => code.replace(/(from ")(\.\/[\w-]+\.js)(")/g, `$1$2?v=${version}$3`);

async function rewrite(path, stamp, version) {
  await writeFile(path, stamp(await readFile(path, "utf8"), version));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [, , folder, version] = process.argv;
  if (!folder || !/^\w+$/.test(version ?? "")) throw new Error("Usage: stamp-assets.mjs <folder> <version>");
  for (const page of ["index.html", "en/index.html"]) await rewrite(`${folder}/${page}`, stampPage, version);
  for (const file of await readdir(`${folder}/js`)) await rewrite(`${folder}/js/${file}`, stampModule, version);
}
