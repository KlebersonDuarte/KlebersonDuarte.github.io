import { TEXTS } from "./texts.js";

const LINE_ORDER = ["seguranca", "ia", "backend", "fullstack", "nuvem", "sistemas", "escola"];
export const linesIn = (lang) => LINE_ORDER.map((id) => ({ id, name: TEXTS[lang].lines[id][0], short: TEXTS[lang].lines[id][1] }));

const DAY = 86_400_000;
const NEW_FOR_DAYS = 45;
const HIDDEN_TOPIC = "hide-from-portfolio";
const LINE_IDS = new Set(LINE_ORDER);

const WORDS = [
  ["escola", ["school", "escola", "etec", "homework", "tutorial", "curso", "aula"]],
  ["seguranca", ["security", "seguranca", "cybersecurity", "pentest", "firewall", "hardening", "encryption", "cryptography", "vulnerability", "malware", "siem", "network", "pcap", "authentication"]],
  ["ia", ["ai", "ia", "machine-learning", "ml", "llm", "rag", "neural", "nlp", "agent", "agents", "deep-learning", "computer-vision", "vision", "dataset", "data-science", "langgraph", "pytorch", "ollama"]],
  ["nuvem", ["cloud", "azure", "aws", "gcp", "google-cloud", "kubernetes", "k8s", "terraform", "bicep", "ansible", "devops", "infrastructure", "observability", "serverless"]],
  ["fullstack", ["fullstack", "full-stack", "mobile", "android", "ios", "flutter", "react", "react-native", "angular", "nextjs", "next.js", "vue", "frontend", "front-end", "website", "pwa", "offline"]],
  ["backend", ["api", "rest", "backend", "back-end", "microservice", "microservices", "kafka", "spring", "nestjs", "fastapi", "database", "queue"]],
  ["sistemas", ["cli", "tool", "game", "engine", "simulation", "simulator", "interpreter", "compiler", "desktop", "robot"]],
];

const LANGUAGE_LINES = {
  Dart: "fullstack", Kotlin: "fullstack", Swift: "fullstack", TypeScript: "fullstack", JavaScript: "fullstack", HTML: "fullstack", CSS: "fullstack",
  Java: "backend", "C#": "backend", Go: "backend", PHP: "backend", Elixir: "backend", Ruby: "backend",
  "Jupyter Notebook": "ia", HCL: "nuvem", Bicep: "nuvem", Jinja: "nuvem",
};

export const plain = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function classify(repo) {
  const topics = (repo.topics ?? []).map(plain);
  const tokens = new Set(plain(`${repo.name} ${repo.description ?? ""}`).split(/[^a-z0-9+#.-]+/).flatMap((word) => [word.replace(/\.$/, ""), ...word.split(/[-.]/)]));
  for (const matches of [(word) => topics.includes(word), (word) => tokens.has(word)]) {
    const found = WORDS.map(([line, words]) => [line, words.filter(matches).length])
      .filter(([, hits]) => hits)
      .sort((a, b) => b[1] - a[1])
      .map(([line]) => line);
    if (found.length) return found.slice(0, 2);
  }
  return [LANGUAGE_LINES[repo.language] ?? "sistemas"];
}

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function firstParagraph(markdown, limit = 200) {
  const paragraph = String(markdown ?? "")
    .replace(/```[\s\S]*?```/g, "")
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]*>/g, "").replace(/[*`]/g, "").replace(/\s+/g, " ").trim())
    .find((block) => /^\p{L}/u.test(block) && block.split(" ").length > 3);
  if (!paragraph || paragraph.length <= limit) return paragraph ?? "";
  const cut = paragraph.slice(0, limit);
  const sentence = cut.lastIndexOf(". ");
  return sentence > 40 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export function fromApi(repo) {
  return {
    name: repo.name,
    description: repo.description ?? "",
    url: repo.html_url,
    homepage: repo.homepage ?? "",
    language: repo.language ?? "",
    languages: [],
    topics: repo.topics ?? [],
    license: repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : "",
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
  };
}

export const isListed = (repo) => !repo.private && !repo.fork && !repo.archived && !repo.disabled;

export function mergeLive(snapshot, live) {
  if (!Array.isArray(live) || !live.length) return snapshot;
  const known = new Map(snapshot.map((repo) => [repo.name.toLowerCase(), repo]));
  return live.filter(isListed).map((repo) => {
    const fresh = fromApi(repo);
    const old = known.get(fresh.name.toLowerCase());
    return { ...fresh, description: fresh.description || (old?.description ?? ""), languages: old?.languages ?? [] };
  });
}

export function buildCatalog(repos, curated, { lang = "pt", now = Date.now() } = {}) {
  const words = (note) => (lang === "en" ? { ...note, text: undefined, proof: "", ...note?.en } : note);
  const notes = new Map(Object.entries(curated.projects).map(([name, note], order) => [name.toLowerCase(), { ...note, order }]));
  const hidden = new Set(curated.hidden.map((name) => name.toLowerCase()));

  const automatic = repos
    .filter((repo) => !hidden.has(repo.name.toLowerCase()) && !(repo.topics ?? []).includes(HIDDEN_TOPIC))
    .map((repo) => {
      const note = words(notes.get(repo.name.toLowerCase()));
      const age = now - Date.parse(repo.createdAt);
      const lines = (note?.lines ?? classify(repo)).filter((line) => LINE_IDS.has(line));
      return {
        id: repo.name.toLowerCase(),
        title: note?.title ?? repo.name,
        text: note?.text ?? repo.description,
        translated: Boolean(note?.text) || lang === "en",
        proof: note?.proof ?? "",
        stack: note?.stack ?? [...new Set([repo.language, ...repo.languages.map((item) => item.name)])].filter(Boolean).slice(0, 5),
        lines: lines.length ? lines : ["sistemas"],
        languages: repo.languages,
        license: repo.license,
        pushedAt: repo.pushedAt,
        repo: safeUrl(repo.url),
        site: safeUrl(repo.homepage),
        isNew: !notes.has(repo.name.toLowerCase()) && age >= 0 && age < NEW_FOR_DAYS * DAY,
        order: note?.order ?? Number.MAX_SAFE_INTEGER,
      };
    });

  const manual = curated.team.map((item, order) => ({
    languages: [], license: "", pushedAt: "", proof: "", site: "", isNew: false, translated: true, ...words(item),
    id: item.title.toLowerCase(), repo: safeUrl(item.url), order: item.order ?? order,
  }));

  return [...automatic, ...manual].sort(
    (a, b) => b.isNew - a.isNew || a.order - b.order || String(b.pushedAt).localeCompare(String(a.pushedAt)),
  );
}

export const onLine = (catalog, line) => catalog.filter((project) => project.lines.includes(line));

const sameTool = (left, right) => plain(left) === plain(right);
export const withTool = (catalog, tool) => catalog.filter((project) => [...project.stack, ...project.languages.map((item) => item.name)].some((name) => sameTool(name, tool)));

export function search(catalog, query, lang = "pt") {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return catalog;
  return catalog.filter((project) => {
    const lines = project.lines.map((id) => TEXTS[lang].lines[id][0]);
    const text = plain([project.title, project.id, project.text, project.proof, ...project.stack, ...lines].join(" "));
    return words.every((word) => text.includes(word));
  });
}
