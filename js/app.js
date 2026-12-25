import { buildCatalog, linesIn, mergeLive, onLine, plain, search, withTool } from "./catalog.js";
import { el } from "./dom.js";
import { createMap } from "./map.js";
import { createTerminal } from "./terminal.js";
import { TEXTS } from "./texts.js";

const OWNER = "KlebersonDuarte";
const LIVE_KEY = "live-repositories";
const LIVE_FOR = 10 * 60_000;
const root = document.documentElement;
const lang = root.lang === "en" ? "en" : "pt";
const texts = TEXTS[lang];
const lines = linesIn(lang);
const byId = (id) => document.getElementById(id);
const lineOf = (id) => lines.find((line) => line.id === id);
const formatDate = (value) => new Date(value).toLocaleDateString(texts.locale, { day: "numeric", month: "long", year: "numeric" });

const state = { catalog: [], line: "", query: "", tool: "", opened: new Set(), trip: "" };
const store = {
  get(area, key) { try { return area().getItem(key); } catch { return null; } },
  set(area, key, value) { try { area().setItem(key, value); } catch { return; } },
};
const local = () => localStorage;
const session = () => sessionStorage;
const smooth = () => (root.dataset.motion === "on" ? "smooth" : "auto");

const map = createMap(byId("map"), { texts, chooseLine: (line) => chooseLine(line, true), openProject: openDetails });
const arrivals = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add("arrived");
  arrivals.unobserve(entry.target);
}), { rootMargin: "0px 0px -12% 0px" });

function station(project, line, index) {
  const others = project.lines.filter((id) => id !== line);
  const node = el("li", { class: `station${others.length ? " interchange" : ""}` },
    el("button", { type: "button", onclick: () => openDetails(project.id, line) },
      el("strong", {}, project.title, project.isNew && el("em", {}, texts.isNew)),
      el("span", { class: "text", lang: project.translated ? null : "en" }, project.text || texts.noText),
      el("span", { class: "tools" }, project.stack.slice(0, 4).map((name) => el("span", { class: "tag" }, name))),
      others.map((id) => el("span", { class: "change", "data-line": id }, texts.alsoIn(lineOf(id).short))),
    ));
  node.style.setProperty("--order", index);
  return node;
}

const isFiltered = () => Boolean(state.line || state.query.trim() || state.tool);
const roomInRow = () => (matchMedia("(max-width: 38.75em)").matches ? 3 : Math.max(2, Math.floor(byId("lines").clientWidth / 248)));

function lineBlock(line, projects, still) {
  const room = roomInRow();
  const whole = isFiltered() || state.opened.has(line.id) || projects.length <= room + 1;
  const list = el("ol", {}, (whole ? projects : projects.slice(0, room)).map((project, index) => station(project, line.id, index)));
  const more = !whole && el("button", { type: "button", class: "more", onclick: () => {
    state.opened.add(line.id);
    list.append(...projects.slice(room).map((project, index) => station(project, line.id, index)));
    list.children[room].querySelector("button").focus({ preventScroll: true });
    more.remove();
  } }, texts.more(projects.length - room));
  const block = el("section", { class: `line${still ? " arrived still" : ""}`, id: `linha-${line.id}`, "data-line": line.id, "aria-labelledby": `titulo-${line.id}` },
    el("header", {}, el("h3", { id: `titulo-${line.id}` }, line.name), el("p", {}, texts.stations(projects.length))), list, more);
  if (!still) arrivals.observe(block);
  return block;
}

const matching = () => {
  const found = search(state.catalog, state.query, lang);
  return state.tool ? withTool(found, state.tool) : found;
};

function renderChips() {
  const found = matching();
  const options = [{ id: "", short: texts.all, total: found.length }, ...lines.map((line) => ({ ...line, total: onLine(found, line.id).length }))];
  byId("chips").replaceChildren(...options.filter((line) => !line.id || onLine(state.catalog, line.id).length).map((line) => el("button", {
    type: "button", "data-line": line.id || null, "data-choice": line.id, "aria-pressed": String(state.line === line.id), onclick: () => chooseLine(line.id),
  }, line.short, el("span", { class: "total" }, String(line.total)))));
}

function renderLines(still = false) {
  const found = matching();
  const blocks = lines.filter((line) => !state.line || line.id === state.line)
    .map((line) => [line, onLine(found, line.id)])
    .filter(([, projects]) => projects.length);
  const shown = new Set(blocks.flatMap(([, projects]) => projects.map((project) => project.id))).size;
  byId("count").textContent = texts.projects(shown);
  byId("chosen").hidden = !state.tool;
  byId("chosen").replaceChildren(state.tool, el("span", { "aria-hidden": "true" }, "×"));
  byId("chosen").setAttribute("aria-label", texts.removeFilter(state.tool));
  arrivals.disconnect();
  byId("lines").replaceChildren(...(blocks.length ? blocks.map(([line, projects]) => lineBlock(line, projects, still)) : [
    el("div", { class: "empty" }, el("p", {}, texts.nothing), el("button", { type: "button", class: "button", onclick: clearSearch }, texts.seeAll)),
  ]));
}

function render(still) {
  const focused = document.activeElement?.dataset?.choice;
  renderChips();
  renderLines(still);
  if (focused !== undefined) byId("chips").querySelector(`[data-choice="${focused}"]`)?.focus({ preventScroll: true });
}

function goTo(node) {
  node.scrollIntoView({ behavior: smooth(), block: "start" });
}

function chooseLine(line, jump = false) {
  state.line = line;
  if (jump) resetSearch();
  render();
  if (jump) goTo(byId("projetos"));
  else if (byId("lines").getBoundingClientRect().top < byId("chips").getBoundingClientRect().bottom) goTo(byId("lines"));
  const chip = byId("chips").querySelector('[aria-pressed="true"]');
  byId("chips").scrollTo({ left: chip.offsetLeft - byId("chips").offsetLeft - 40, behavior: smooth() });
}

function resetSearch() {
  state.query = "";
  state.tool = "";
  byId("query").value = "";
}

function clearSearch() {
  state.line = "";
  resetSearch();
  render();
  byId("query").focus();
}

function chooseTool(tool) {
  byId("details").close();
  state.line = "";
  resetSearch();
  state.tool = tool;
  render();
  goTo(byId("projetos"));
}

const toolNames = new Map([...document.querySelectorAll("#stack li")].map((item) => [item, item.textContent]));

function renderStack() {
  for (const [item, name] of toolNames) {
    const total = withTool(state.catalog, name).length;
    item.classList.toggle("tag", !total);
    item.replaceChildren(total ? el("button", { type: "button", class: "tag", "aria-label": texts.projectsWith(name, total), onclick: () => chooseTool(name) }, name, el("span", { class: "total" }, String(total))) : name);
  }
}

function shares(project) {
  if (!project.languages.length) return null;
  const bar = el("div", { class: "shares", "aria-hidden": "true" }, project.languages.map((language) => {
    const part = el("i");
    part.style.setProperty("--share", language.share);
    return part;
  }));
  return el("div", {}, el("h3", {}, texts.codeLanguages), bar, el("p", { class: "legend" }, project.languages.map((language) => `${language.name} ${language.share}%`).join(", ")));
}

function trip(project) {
  const stops = onLine(state.catalog, state.trip);
  const place = stops.findIndex((item) => item.id === project.id);
  if (stops.length < 2 || place < 0) return null;
  const step = (stop, label, side) => el("button", { type: "button", class: side, disabled: !stop, "aria-label": stop ? `${label}: ${stop.title}` : label, onclick: () => move(side) },
    el("small", {}, label), el("span", {}, stop?.title ?? ""));
  return el("nav", { class: "trip", "aria-label": lineOf(state.trip).name },
    step(stops[place - 1], texts.previous, "previous"),
    el("p", {}, `${place + 1}/${stops.length}`),
    step(stops[place + 1], texts.next, "next"));
}

function move(side) {
  const stops = onLine(state.catalog, state.trip);
  const next = stops[stops.findIndex((item) => item.id === byId("details").dataset.project) + (side === "next" ? 1 : -1)];
  if (!next) return;
  openDetails(next.id, state.trip);
  const dialog = byId("details");
  dialog.dataset.side = side;
  (dialog.querySelector(`.trip .${side}:not(:disabled)`) ?? dialog.querySelector(".trip button:not(:disabled)")).focus({ preventScroll: true });
}

function openDetails(id, line) {
  const project = state.catalog.find((item) => item.id === id);
  if (!project) return false;
  state.trip = project.lines.includes(line) ? line : project.lines[0];
  const dialog = byId("details");
  dialog.dataset.line = state.trip;
  dialog.dataset.project = project.id;
  delete dialog.dataset.side;
  const facts = [project.license && texts.license(project.license), project.pushedAt && texts.updated(formatDate(project.pushedAt))].filter(Boolean);
  dialog.replaceChildren(
    el("button", { type: "button", class: "close", "aria-label": texts.close, onclick: () => dialog.close() }, "×"),
    el("div", { class: "sheet" },
      el("p", { class: "where" }, project.lines.map((item) => el("span", { "data-line": item }, lineOf(item).name))),
      el("h2", { id: "details-title" }, project.title),
      el("p", { class: "lead", lang: project.translated ? null : "en" }, project.text || texts.noText),
      project.proof && el("div", { class: "proof" }, el("h3", {}, texts.proved), el("p", {}, project.proof)),
      project.stack.length > 0 && el("div", {}, el("h3", {}, texts.madeWith), el("ul", { class: "made" }, project.stack.map((name) => el("li", {}, el("button", { type: "button", class: "tag", onclick: () => chooseTool(name) }, name))))),
      shares(project),
      facts.length > 0 && el("p", { class: "facts" }, facts.join(". ") + "."),
      el("p", { class: "actions" },
        project.repo && el("a", { class: "button solid", href: project.repo, target: "_blank", rel: "noopener" }, texts.openGitHub),
        project.site && el("a", { class: "button", href: project.site, target: "_blank", rel: "noopener" }, texts.openSite))),
    trip(project) ?? "",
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
  store.set(local, "motion", "");
  let chosen = null;
  const apply = () => {
    const on = chosen ?? !system.matches;
    root.dataset.motion = on ? "on" : "off";
    map.setMotion(on);
    return on;
  };
  system.addEventListener("change", apply);
  apply();
  return () => {
    chosen = root.dataset.motion !== "on";
    return apply();
  };
}

function setupHeader() {
  const links = new Map([...document.querySelectorAll(".top nav a")].map((link) => [link.hash.slice(1), link]));
  const spy = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) links.get(target.id).setAttribute("aria-current", "true");
    else links.get(target.id).removeAttribute("aria-current");
  }), { rootMargin: "-45% 0px -54% 0px" });
  for (const id of links.keys()) spy.observe(byId(id));
  for (const link of document.querySelectorAll(".language a")) link.addEventListener("click", () => { link.hash = location.hash; });
}

function setupCopy() {
  const button = byId("copy");
  if (!navigator.clipboard) return;
  let waiting = 0;
  button.hidden = false;
  button.addEventListener("click", async () => {
    const done = await navigator.clipboard.writeText("klebersonduartesantos39@gmail.com").then(() => true, () => false);
    button.textContent = done ? texts.copied : texts.copyFailed;
    button.classList.toggle("solid", done);
    clearTimeout(waiting);
    waiting = setTimeout(() => { button.textContent = texts.copy; button.classList.remove("solid"); }, 2200);
  });
}

async function getJson(url, options) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), ...options });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

function readSaved() {
  try { return JSON.parse(store.get(session, LIVE_KEY) ?? "null"); } catch { return null; }
}

async function readLive() {
  const saved = readSaved();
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

const visibleParts = (catalog) => JSON.stringify(catalog.map(({ id, title, text, lines: areas, stack, isNew }) => [id, title, text, areas, stack, isNew]));

function show(repositories, curated) {
  const before = visibleParts(state.catalog);
  const isFirst = !state.catalog.length;
  state.catalog = buildCatalog(repositories, curated, { lang });
  if (visibleParts(state.catalog) === before) return;
  render(!isFirst);
  renderStack();
  map.show(lines, state.catalog);
}

async function start() {
  const toggleMotion = setupMotion();
  setupHeader();
  setupCopy();
  createTerminal({ lang, texts, lines, getCatalog: () => state.catalog, open: openDetails, toggleMotion });
  const dialog = byId("details");
  dialog.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") move("next");
    if (event.key === "ArrowLeft") move("previous");
  });
  byId("finder").addEventListener("submit", (event) => event.preventDefault());
  byId("query").addEventListener("input", (event) => {
    const before = plain(state.query).trim();
    state.query = event.target.value;
    if (plain(state.query).trim() !== before) render(true);
  });
  byId("chosen").addEventListener("click", () => { state.tool = ""; render(true); byId("query").focus(); });
  addEventListener("hashchange", openFromAddress);

  const curated = await getJson("/content/curated.json", { cache: "no-cache" }).catch(() => ({ hidden: [OWNER, `${OWNER}.github.io`], projects: {}, team: [] }));
  const saved = await getJson("/data/projects.json", { cache: "no-cache" }).catch(() => null);
  if (saved) {
    show(saved.projects, curated);
    byId("source").textContent = texts.readAt(formatDate(saved.generatedAt));
    openFromAddress();
  }
  try {
    show(mergeLive(saved?.projects ?? [], await readLive()), curated);
    byId("source").textContent = texts.readNow;
    if (!saved) openFromAddress();
  } catch {
    if (!saved) byId("lines").replaceChildren(el("p", { class: "empty" }, texts.unavailable, el("a", { href: `https://github.com/${OWNER}?tab=repositories` }, "github.com/KlebersonDuarte"), "."));
  }
}

start();
