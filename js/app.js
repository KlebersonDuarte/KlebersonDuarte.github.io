import { buildCatalog, LINES, mergeLive, onLine, search } from "./catalog.js";
import { el } from "./dom.js";
import { createMap } from "./map.js";
import { createTerminal } from "./terminal.js";

const OWNER = "KlebersonDuarte";
const LIVE_KEY = "live-repositories";
const LIVE_FOR = 10 * 60_000;
const root = document.documentElement;
const byId = (id) => document.getElementById(id);
const lineOf = (id) => LINES.find((line) => line.id === id);
const formatDate = (value) => new Date(value).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

const state = { catalog: [], line: "", query: "" };
const store = {
  get(area, key) { try { return area().getItem(key); } catch { return null; } },
  set(area, key, value) { try { area().setItem(key, value); } catch { return; } },
};
const local = () => localStorage;
const session = () => sessionStorage;

const map = createMap(byId("map"), (line) => chooseLine(line, true));
const arrivals = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add("arrived");
  arrivals.unobserve(entry.target);
}), { rootMargin: "0px 0px -12% 0px" });

function station(project, line, index) {
  const others = project.lines.filter((id) => id !== line);
  const node = el("li", { class: `station${others.length ? " interchange" : ""}` },
    el("button", { type: "button", onclick: () => openDetails(project.id) },
      el("strong", {}, project.title, project.isNew && el("em", {}, "Novo")),
      el("span", { class: "text", lang: project.translated ? null : "en" }, project.text || "Projeto recém-criado, ainda sem descrição."),
      el("span", { class: "tools" }, project.stack.slice(0, 4).join(", ")),
      others.map((id) => el("span", { class: "change", "data-line": id }, `Também em ${lineOf(id).short}`)),
    ));
  node.style.setProperty("--order", index);
  return node;
}

function lineBlock(line, projects) {
  const block = el("section", { class: "line", id: `linha-${line.id}`, "data-line": line.id, "aria-labelledby": `titulo-${line.id}` },
    el("header", {}, el("h3", { id: `titulo-${line.id}` }, line.name), el("p", {}, projects.length === 1 ? "1 estação" : `${projects.length} estações`)),
    el("ol", {}, projects.map((project, index) => station(project, line.id, index))));
  arrivals.observe(block);
  return block;
}

function renderChips() {
  const options = [{ id: "", short: "Todas" }, ...LINES.filter((line) => onLine(state.catalog, line.id).length)];
  byId("chips").replaceChildren(...options.map((line) => el("button", {
    type: "button", "data-line": line.id || null, "aria-pressed": String(state.line === line.id), onclick: () => chooseLine(line.id),
  }, line.short)));
}

function renderLines() {
  const found = search(state.catalog, state.query);
  const blocks = LINES.filter((line) => !state.line || line.id === state.line)
    .map((line) => [line, onLine(found, line.id)])
    .filter(([, projects]) => projects.length);
  const shown = new Set(blocks.flatMap(([, projects]) => projects.map((project) => project.id))).size;
  byId("count").textContent = shown === 1 ? "1 projeto" : `${shown} projetos`;
  byId("lines").replaceChildren(...(blocks.length ? blocks.map(([line, projects]) => lineBlock(line, projects)) : [
    el("div", { class: "empty" }, el("p", {}, "Nenhum projeto combina com essa busca."), el("button", { type: "button", class: "button", onclick: clearSearch }, "Ver todos os projetos")),
  ]));
}

function render() {
  renderChips();
  renderLines();
}

function withTransition(change) {
  if (root.dataset.motion === "on" && document.startViewTransition) document.startViewTransition(change);
  else change();
}

function chooseLine(line, jump = false) {
  state.line = line;
  if (jump) {
    state.query = "";
    byId("query").value = "";
    render();
    byId("projetos").scrollIntoView({ behavior: root.dataset.motion === "on" ? "smooth" : "auto" });
  } else withTransition(render);
}

function clearSearch() {
  state.line = "";
  state.query = "";
  byId("query").value = "";
  render();
  byId("query").focus();
}

function shares(project) {
  if (!project.languages.length) return null;
  const bar = el("div", { class: "shares", "aria-hidden": "true" }, project.languages.map((language) => {
    const part = el("i");
    part.style.setProperty("--share", language.share);
    return part;
  }));
  return el("div", {}, el("h3", {}, "Linguagens no código"), bar, el("p", { class: "legend" }, project.languages.map((language) => `${language.name} ${language.share}%`).join(", ")));
}

function openDetails(id) {
  const project = state.catalog.find((item) => item.id === id);
  if (!project) return false;
  const dialog = byId("details");
  dialog.dataset.line = project.lines[0];
  const facts = [project.license && `Licença ${project.license}`, project.pushedAt && `Atualizado em ${formatDate(project.pushedAt)}`].filter(Boolean);
  dialog.replaceChildren(
    el("button", { type: "button", class: "close", "aria-label": "Fechar", onclick: () => dialog.close() }, "×"),
    el("p", { class: "where" }, project.lines.map((line) => el("span", { "data-line": line }, lineOf(line).name))),
    el("h2", { id: "details-title" }, project.title),
    el("p", { class: "lead", lang: project.translated ? null : "en" }, project.text || "Projeto recém-criado, ainda sem descrição."),
    project.proof && el("div", { class: "proof" }, el("h3", {}, "O que já foi comprovado"), el("p", {}, project.proof)),
    project.stack.length && el("div", {}, el("h3", {}, "Feito com"), el("ul", { class: "made" }, project.stack.map((name) => el("li", {}, name)))),
    shares(project) ?? "",
    facts.length ? el("p", { class: "facts" }, facts.join(". ") + ".") : "",
    el("p", { class: "actions" },
      project.repo && el("a", { class: "button solid", href: project.repo, target: "_blank", rel: "noopener" }, "Abrir no GitHub"),
      project.site && el("a", { class: "button", href: project.site, target: "_blank", rel: "noopener" }, "Abrir o site")),
  );
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  history.replaceState(null, "", `#projeto/${encodeURIComponent(project.id)}`);
  return true;
}

function openFromAddress() {
  const [, id] = location.hash.match(/^#projeto\/(.+)$/) ?? [];
  if (!id) return;
  try { openDetails(decodeURIComponent(id).toLowerCase()); } catch { return; }
}

function setupMotion() {
  const system = matchMedia("(prefers-reduced-motion: reduce)");
  const button = byId("motion");
  const apply = () => {
    const saved = store.get(local, "motion");
    const on = saved ? saved === "on" : !system.matches;
    root.dataset.motion = on ? "on" : "off";
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? "Pausar animação" : "Ligar animação";
    map.setMotion(on);
  };
  button.hidden = false;
  button.addEventListener("click", () => {
    store.set(local, "motion", root.dataset.motion === "on" ? "off" : "on");
    apply();
  });
  system.addEventListener("change", apply);
  apply();
}

async function getJson(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), ...options });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

async function readLive() {
  const saved = JSON.parse(store.get(session, LIVE_KEY) ?? "null");
  if (saved && Math.abs(Date.now() - saved.at) < LIVE_FOR) return saved.repositories;
  const repositories = [];
  for (let page = 1; page <= 5; page += 1) {
    const answer = await getJson(`https://api.github.com/users/${OWNER}/repos?type=owner&sort=created&per_page=100&page=${page}`, { referrerPolicy: "no-referrer" });
    repositories.push(...answer);
    if (answer.length < 100) break;
  }
  store.set(session, LIVE_KEY, JSON.stringify({ at: Date.now(), repositories }));
  return repositories;
}

function show(repositories, curated) {
  const next = buildCatalog(repositories, curated);
  if (JSON.stringify(next) === JSON.stringify(state.catalog)) return;
  state.catalog = next;
  render();
  map.show(next);
}

async function start() {
  setupMotion();
  createTerminal({ getCatalog: () => state.catalog, open: openDetails });
  byId("details").addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  byId("details").addEventListener("click", (event) => { if (event.target === event.currentTarget) event.currentTarget.close(); });
  byId("finder").addEventListener("submit", (event) => event.preventDefault());
  byId("query").addEventListener("input", (event) => { state.query = event.target.value; renderLines(); });
  addEventListener("hashchange", openFromAddress);

  const curated = await getJson("content/curated.json", { cache: "no-cache" }).catch(() => ({ hidden: [OWNER, `${OWNER}.github.io`], projects: {}, team: [] }));
  const saved = await getJson("data/projects.json", { cache: "no-cache" }).catch(() => null);
  if (saved) {
    show(saved.projects, curated);
    byId("source").textContent = `Os projetos vêm direto do GitHub. Última leitura em ${formatDate(saved.generatedAt)}.`;
    openFromAddress();
  }
  try {
    show(mergeLive(saved?.projects ?? [], await readLive()), curated);
    byId("source").textContent = "Os projetos vêm direto do GitHub e foram conferidos agora.";
    if (!saved) openFromAddress();
  } catch {
    if (!saved) byId("lines").replaceChildren(el("p", { class: "empty" }, "Não consegui ler os projetos agora. Eles também estão em ", el("a", { href: `https://github.com/${OWNER}?tab=repositories` }, "github.com/KlebersonDuarte"), "."));
  }
}

start();
