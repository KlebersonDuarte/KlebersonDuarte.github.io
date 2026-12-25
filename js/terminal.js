import { onLine, plain, search } from "./catalog.js";
import { el } from "./dom.js";
import { TEXTS } from "./texts.js";

const SHORTCUTS = { ls: "projects", cat: "open", grep: "search", cls: "clear", man: "help" };

export function createTerminal({ lang, texts, lines, getCatalog, open, toggleMotion }) {
  const say = texts.terminal;
  const output = document.getElementById("output");
  const form = document.getElementById("prompt");
  const input = document.getElementById("command");
  const history = [];
  let position = 0;

  const print = (text, kind) => {
    output.append(el("div", { class: kind }, text));
    while (output.childElementCount > 200) output.firstElementChild.remove();
    output.scrollTop = output.scrollHeight;
  };

  const list = (projects) => projects.map((project) => `${project.title}\n  ${project.text || texts.noText}`).join("\n");
  const findProject = (name) => {
    const wanted = plain(name);
    return getCatalog().find((item) => [item.id, plain(item.title)].includes(wanted)) ?? getCatalog().find((item) => plain(item.title).startsWith(wanted));
  };

  const commands = {
    help: () => Object.entries(say.help).map(([key, text]) => `${say.names[key].padEnd(10)}${text}`).join("\n"),
    who: () => say.who,
    lines: () => lines.map((line) => `${line.short.padEnd(13)}${line.name} (${onLine(getCatalog(), line.id).length})`).join("\n"),
    projects(argument) {
      if (!argument) return `${getCatalog().map((project) => project.title).join(", ")}\n\n${say.oneLine}`;
      const line = lines.find((item) => [item.id, item.short, item.name].some((name) => plain(name).startsWith(plain(argument))));
      return line ? list(onLine(getCatalog(), line.id)) : { error: say.unknownLine(argument) };
    },
    search(argument) {
      if (!argument) return { error: say.searchWhat };
      const found = search(getCatalog(), argument, lang);
      return found.length ? list(found) : { error: say.notFound(argument) };
    },
    open(argument) {
      if (!argument) return { error: say.openWhat };
      const project = findProject(argument);
      if (!project) return { error: say.unknownProject(argument) };
      open(project.id);
      return say.opening(project.title);
    },
    contact: () => "klebersonduartesantos39@gmail.com\nlinkedin.com/in/klebersonduarte\ngithub.com/KlebersonDuarte",
    motion: () => (toggleMotion() ? say.motionOn : say.motionOff),
    sudo: () => ({ error: say.sudo }),
    rm: () => ({ error: say.rm }),
  };

  const known = new Map([...Object.values(TEXTS).flatMap((language) => Object.entries(language.terminal.names).map(([key, name]) => [name, key])), ...Object.entries(SHORTCUTS), ["sudo", "sudo"], ["rm", "rm"]]);
  const keyOf = (typed) => known.get(plain(typed));

  const run = (raw) => {
    const [first, ...rest] = raw.split(/\s+/);
    const key = keyOf(first);
    if (key === "clear") return output.replaceChildren();
    const answer = key ? commands[key](rest.join(" ")) : { error: say.unknown(first) };
    return typeof answer === "string" ? print(answer) : print(answer.error, "error");
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    history.push(raw);
    position = history.length;
    print(`${say.visitor}:~$ ${raw}`, "typed");
    run(raw);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      position = Math.min(history.length, Math.max(0, position + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[position] ?? "";
    }
    if (event.key === "Tab" && !event.shiftKey && input.value.trim()) {
      const [name, ...rest] = input.value.split(" ");
      const match = rest.length
        ? keyOf(name) === "open" && rest.join("") && findProject(rest.join(" "))?.title
        : Object.values(say.names).find((item) => item.startsWith(plain(name)));
      if (!match) return;
      event.preventDefault();
      input.value = rest.length ? `${name} ${match}` : `${match} `;
    }
  });

  document.getElementById("screen").addEventListener("click", () => {
    if (!String(getSelection())) input.focus({ preventScroll: true });
  });

  print(say.start, "quiet");
}
