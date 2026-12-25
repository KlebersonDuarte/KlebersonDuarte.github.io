import { mkdir, writeFile } from "node:fs/promises";
import { firstParagraph } from "../js/catalog.js";

const OWNER = "KlebersonDuarte";
const QUERY = `query($login:String!,$cursor:String){user(login:$login){repositories(first:100,after:$cursor,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
pageInfo{hasNextPage endCursor} nodes{name description url homepageUrl isPrivate isArchived createdAt pushedAt licenseInfo{spdxId} primaryLanguage{name} readme:object(expression:"HEAD:README.md"){... on Blob{text}}
repositoryTopics(first:20){nodes{topic{name}}} languages(first:6,orderBy:{field:SIZE,direction:DESC}){totalSize edges{size node{name}}}}}}}`;

async function readPage(token, cursor) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "portfolio-build" },
    body: JSON.stringify({ query: QUERY, variables: { login: OWNER, cursor } }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json();
  if (!response.ok || body.errors) throw new Error(`GitHub answered ${response.status}: ${JSON.stringify(body.errors ?? body)}`);
  return body.data.user.repositories;
}

const toProject = (repo) => ({
  name: repo.name,
  description: repo.description || firstParagraph(repo.readme?.text),
  url: repo.url,
  homepage: repo.homepageUrl ?? "",
  language: repo.primaryLanguage?.name ?? "",
  languages: repo.languages.edges
    .map(({ size, node }) => ({ name: node.name, share: Math.round((100 * size) / repo.languages.totalSize) }))
    .filter((item) => item.share > 0),
  topics: repo.repositoryTopics.nodes.map((node) => node.topic.name),
  license: repo.licenseInfo?.spdxId && repo.licenseInfo.spdxId !== "NOASSERTION" ? repo.licenseInfo.spdxId : "",
  createdAt: repo.createdAt,
  pushedAt: repo.pushedAt,
});

const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("Set GITHUB_TOKEN to read the public repositories");

const repositories = [];
let cursor = null;
do {
  const page = await readPage(token, cursor);
  repositories.push(...page.nodes.filter((repo) => !repo.isPrivate && !repo.isArchived));
  cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (cursor);
if (!repositories.length) throw new Error("GitHub returned no public repositories, keeping the published site");

await mkdir("data", { recursive: true });
await writeFile("data/projects.json", `${JSON.stringify({ generatedAt: new Date().toISOString(), projects: repositories.map(toProject) }, null, 1)}\n`);
console.log(`${repositories.length} public repositories saved`);
