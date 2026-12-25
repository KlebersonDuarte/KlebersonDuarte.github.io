import { LINES, onLine, search } from "./catalog.js";
import { el } from "./dom.js";

const HELP = `quem              quem é Kleberson
linhas            áreas do mapa
projetos [linha]  lista os projetos
buscar <texto>    procura em tudo
abrir <projeto>   mostra os detalhes
contato           como falar comigo
limpar            apaga a tela`;

const ALIASES = { help: "ajuda", whoami: "quem", ls: "projetos", cat: "abrir", open: "abrir", grep: "buscar", contact: "contato", clear: "limpar", cls: "limpar" };

export function createTerminal({ getCatalog, open }) {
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

  const list = (projects) => projects.map((project) => `${project.title}\n  ${project.text || "Ainda sem descrição."}`).join("\n");
  const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

  const commands = {
    ajuda: () => HELP,
    quem: () => "Kleberson Duarte, desenvolvedor de São Bernardo do Campo.\nSegurança, inteligência artificial, back-end, full-stack e nuvem.",
    linhas: () => LINES.map((line) => `${line.id.padEnd(11)}${line.name} (${onLine(getCatalog(), line.id).length})`).join("\n"),
    projetos(argument) {
      if (!argument) return `${getCatalog().map((project) => project.title).join(", ")}\n\nVeja uma área só: projetos seguranca`;
      const line = LINES.find((item) => plain(item.id).startsWith(plain(argument)));
      return line ? list(onLine(getCatalog(), line.id)) : { error: `Não conheço a linha "${argument}". Digite linhas para ver todas.` };
    },
    buscar(argument) {
      if (!argument) return { error: "Escreva o que procurar. Exemplo: buscar kafka" };
      const found = search(getCatalog(), argument);
      return found.length ? list(found) : { error: `Nada encontrado para "${argument}".` };
    },
    abrir(argument) {
      if (!argument) return { error: "Escreva o nome do projeto. Exemplo: abrir docmind" };
      const wanted = plain(argument);
      const project = getCatalog().find((item) => [item.id, plain(item.title)].includes(wanted)) ?? getCatalog().find((item) => plain(item.title).startsWith(wanted));
      if (!project) return { error: `Não achei "${argument}". Digite projetos para ver a lista.` };
      open(project.id);
      return `Abrindo ${project.title}.`;
    },
    contato: () => "klebersonduartesantos39@gmail.com\nlinkedin.com/in/klebersonduarte\ngithub.com/KlebersonDuarte",
    sudo: () => ({ error: "Visitante não tem permissão de administrador. Boa tentativa." }),
    rm: () => ({ error: "Permissão negada. O backup agradece." }),
  };

  const run = (raw) => {
    const [first, ...rest] = raw.split(/\s+/);
    const name = ALIASES[first.toLowerCase()] ?? first.toLowerCase();
    if (name === "limpar") return output.replaceChildren();
    const command = Object.hasOwn(commands, name) ? commands[name] : null;
    const answer = command ? command(rest.join(" ")) : { error: `Não conheço "${first}". Digite ajuda.` };
    return typeof answer === "string" ? print(answer) : print(answer.error, "error");
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    history.push(raw);
    position = history.length;
    print(`visitante:~$ ${raw}`, "typed");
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
      const typed = plain(rest.join(" "));
      const match = rest.length
        ? (ALIASES[name] ?? name) === "abrir" && getCatalog().find((project) => plain(project.title).startsWith(typed))?.title
        : [...Object.keys(commands), "limpar"].find((item) => item.startsWith(name.toLowerCase()));
      if (!match) return;
      event.preventDefault();
      input.value = rest.length ? `${name} ${match}` : `${match} `;
    }
  });

  document.getElementById("screen").addEventListener("click", () => {
    if (!String(getSelection())) input.focus({ preventScroll: true });
  });

  print("Digite ajuda para ver os comandos.", "quiet");
}
