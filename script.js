const PROJECTS = [
  { id: "NET-01", name: "pcap-analyzer", cat: "net", label: "netsec", stack: "python · scapy · jinja2",
    text: "Lê capturas .pcap/.pcapng e gera um relatório HTML do tráfego.",
    proof: "detecta port scan, ARP spoofing, túnel DNS e senha em texto claro · 17 testes" },
  { id: "NET-02", name: "net-scanner", cat: "net", label: "netsec", stack: "python · asyncio · typer · rich",
    text: "Descoberta de hosts e varredura de portas (open/closed/filtered) em sub-redes, com relatório JSON e CSV.",
    proof: "trava de escopo: só aceita faixas privadas · 25 testes" },
  { id: "NET-03", name: "secscan", cat: "net", label: "netsec", stack: "python · asyncio · httpx · cryptography",
    text: "Auditoria defensiva de hosts: portas abertas, headers de segurança HTTP e certificados TLS.",
    proof: "checa expiração, hostname e cadeia do certificado · 33 testes" },
  { id: "INF-01", name: "linux-hardening-lab", cat: "infra", label: "infra", stack: "ansible · linux · docker · github actions",
    text: "Servidor Linux endurecido por código: SSH, firewall, fail2ban, auditd, kernel e proxy Nginx.",
    proof: "9 roles; a segunda execução não altera nada (idempotência no CI)" },
  { id: "APP-01", name: "AuthenticationSystem", cat: "app", label: "appsec", stack: "react · node.js · express · mysql",
    repo: "https://github.com/KlebersonDuarte/AuthenticationSystem",
    text: "Autenticação completa: verificação de e-mail, reset de senha, JWT em cookie HttpOnly e rate limit.",
    proof: "tokens só como hash, sem enumeração de contas, sessões revogadas ao trocar a senha · 40 testes" },
  { id: "DEV-01", name: "financial-api", cat: "dev", label: "back-end", stack: "java 25 · spring boot 4 · postgresql",
    text: "Carteira financeira simulada com depósitos, saques e compra e venda de ativos.",
    proof: "SELECT … FOR UPDATE contra saque duplo + CHECK de saldo no banco · 33 testes" },
  { id: "DEV-02", name: "appointments-api", cat: "dev", label: "back-end", stack: "python · fastapi · postgresql",
    text: "API de agendamentos com horários de trabalho e cálculo de horários livres.",
    proof: "10 requisições simultâneas, só 1 vence (índice único parcial) · 42 testes" },
  { id: "DEV-03", name: "ShortURL", cat: "dev", label: "back-end", stack: "node.js · next.js · postgresql",
    repo: "https://github.com/KlebersonDuarte/ShortURL",
    text: "Encurtador de links com validação de URL e front-end em Next.js.",
    proof: "helmet, rate limit e CI que sobe a stack inteira em Docker" },
  { id: "DEV-04", name: "weather-currency-api", cat: "dev", label: "back-end", stack: "node.js · express · zod",
    text: "Agrega clima e câmbio de APIs públicas numa API só.",
    proof: "cache TTL, cache negativo e timeouts mapeados para 504 · 29 testes" },
  { id: "ML-01", name: "ia-do-zero", cat: "ml", label: "ml", stack: "python puro",
    text: "copobot-ai-lab, char-rnn e q-learning-jump: redes neurais e aprendizado por reforço.",
    proof: "backpropagation, BPTT e Q-learning escritos à mão, sem bibliotecas de ML" },
  { id: "DEV-05", name: "copobot-lang", cat: "dev", label: "linguagem", stack: "python",
    text: "Interpretador de uma linguagem com palavras-chave em português.",
    proof: "lexer, parser descendente recursivo, closures e REPL · 48 testes" },
  { id: "TM-01", name: "BioFrequência", cat: "team", label: "equipe", stack: "php · postgresql · next.js · react native · .net",
    repo: "https://github.com/BioFrequencia",
    text: "TCC: controle de atrasos e saídas com reconhecimento facial para escolas estaduais.",
    proof: "um dos dois principais desenvolvedores da API REST" },
  { id: "TM-02", name: "Accuracy", cat: "team", label: "equipe", stack: "java (android) · php · postgresql · jwt",
    repo: "https://github.com/Accurancy-tec",
    text: "TCC: simulador de investimentos com saldo fictício e cotações reais.",
    proof: "principal contribuidor do app Android e da API" },
];

const BOOT = [
  ["[    0.000] kd-sec boot", ""],
  ["[    0.104] mounting /home/kleberson", "ok"],
  ["[    0.231] loading modules: netsec appsec infra backend ml", "ok"],
  ["[    0.356] firewall policy: default deny inbound", "ok"],
  ["[    0.418] integrity check: tests passing", "ok"],
  ["[    0.502] session ready. welcome, guest.", ""],
];

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function bootLine([text, status]) {
  const dots = status ? " " + ".".repeat(Math.max(2, (innerWidth < 640 ? 0 : 58) - text.length)) + " " : "";
  return escapeHtml(text) + dots + (status ? `<span class="ok">[ ${status} ]</span>` : "");
}

async function runBoot() {
  const el = document.getElementById("boot");
  if (reducedMotion) { el.innerHTML = BOOT.map(bootLine).join("\n"); return; }
  for (const line of BOOT) {
    el.innerHTML += (el.innerHTML ? "\n" : "") + bootLine(line);
    await new Promise((r) => setTimeout(r, 160 + Math.random() * 160));
  }
}

function startUptime() {
  const el = document.getElementById("uptime");
  const start = Date.now();
  const pad = (n) => String(n).padStart(2, "0");
  setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    el.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }, 1000);
}

function projectItem(p) {
  const li = document.createElement("li");
  li.className = "op";
  const title = p.repo ? `<a href="${p.repo}" target="_blank" rel="noopener">${p.name} ↗</a>` : p.name;
  li.innerHTML = `
    <span class="id">${p.id}</span>
    <div>
      <h3>${title}</h3>
      <p>${p.text}</p>
      <p class="proof">${p.proof}</p>
      <div class="stack">${p.stack}</div>
    </div>
    <div class="tags">
      <span class="tag cat">${p.label}</span>
      <span class="tag ${p.repo ? "pub" : "priv"}">${p.repo ? "público" : "privado"}</span>
    </div>`;
  return li;
}

function renderProjects(filter) {
  const list = document.getElementById("projects");
  list.replaceChildren(...PROJECTS.filter((p) => filter === "all" || p.cat === filter).map(projectItem));
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filters button");
  buttons.forEach((button) => button.addEventListener("click", () => {
    buttons.forEach((b) => {
      b.classList.toggle("active", b === button);
      b.setAttribute("aria-pressed", String(b === button));
    });
    renderProjects(button.dataset.filter);
  }));
  renderProjects("all");
}

const COMMANDS = {
  help: () => "comandos disponíveis:\n  whoami      quem sou eu\n  ls          projetos\n  cat <nome>  detalhes de um projeto\n  skills      o que eu uso\n  contact     como falar comigo\n  history     comandos digitados\n  clear       limpa a tela",
  whoami: () => "kleberson duarte\nfoco: segurança defensiva, redes e back-end seguro\nlocal: são bernardo do campo/sp",
  ls: () => PROJECTS.map((p) => `${p.id.padEnd(8)}${p.name}`).join("\n"),
  cat: (arg) => {
    const p = PROJECTS.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase() || x.id.toLowerCase() === (arg || "").toLowerCase());
    if (!p) return { error: `cat: ${arg || "(vazio)"}: arquivo não encontrado. use ls` };
    return `${p.name} [${p.label}]\n${p.text}\n✓ ${p.proof}\nstack: ${p.stack}`;
  },
  skills: () => "netsec : tcp/ip, tls, scapy, wireshark, nmap\ninfra  : linux, ansible, docker, nginx, ci\nappsec : jwt, bcrypt, rate limit, owasp top 10\nback   : spring boot, fastapi, express, postgresql",
  contact: () => "email    klebersonduartesantos39@gmail.com\nlinkedin linkedin.com/in/klebersonduarte\ngithub   github.com/KlebersonDuarte",
  sudo: () => ({ error: "guest não está no arquivo sudoers. este incidente será registrado." }),
  "rm": () => ({ error: "rm: permissão negada (boa tentativa)" }),
  exit: () => "não há para onde fugir. digite help.",
};

function setupTerminal() {
  const out = document.getElementById("term-out");
  const form = document.getElementById("term-form");
  const input = document.getElementById("term-input");
  const history = [];
  let cursor = 0;

  const print = (text, cls) => {
    const line = document.createElement("div");
    if (cls) line.className = cls;
    line.textContent = text;
    out.append(line);
    out.scrollTop = out.scrollHeight;
  };

  print("kd-sec shell v1.0 · digite help", "dim");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    history.push(raw);
    cursor = history.length;
    print(`guest@kd:~$ ${raw}`, "cmd");
    const [name, ...args] = raw.split(/\s+/);
    const key = name.toLowerCase();
    if (key === "clear") { out.replaceChildren(); return; }
    if (key === "history") { print(history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n")); return; }
    const command = COMMANDS[key];
    if (!command) { print(`${name}: comando não encontrado`, "err"); return; }
    const result = command(args.join(" "));
    if (typeof result === "object") print(result.error, "err");
    else print(result);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" && cursor > 0) { cursor -= 1; input.value = history[cursor]; event.preventDefault(); }
    if (event.key === "ArrowDown") { cursor = Math.min(history.length, cursor + 1); input.value = history[cursor] ?? ""; event.preventDefault(); }
    if (event.key === "Tab") {
      event.preventDefault();
      const match = Object.keys(COMMANDS).concat("clear", "history").find((c) => c.startsWith(input.value));
      if (match) input.value = match;
    }
  });
  document.getElementById("term").addEventListener("click", () => input.focus());
}

async function showPageHash() {
  if (!crypto.subtle) return;
  const data = new TextEncoder().encode(document.documentElement.outerHTML);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  document.getElementById("hash").textContent = `${hex.slice(0, 16)}…`;
}

runBoot();
startUptime();
setupFilters();
setupTerminal();
showPageHash();
