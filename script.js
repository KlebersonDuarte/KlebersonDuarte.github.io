const PROJECTS = [
  { name: "financial-api", emoji: "💰", tags: ["backend"], stack: ["Java 21", "Spring Boot", "PostgreSQL", "Flyway"],
    text: "Carteira financeira simulada: depósitos, saques e compra e venda de ativos com preço médio.",
    proof: "Dois saques no mesmo segundo e o saldo continua certo (bloqueio de linha + CHECK no banco). 33 testes." },
  { name: "appointments-api", emoji: "📅", tags: ["backend"], stack: ["Python", "FastAPI", "SQLAlchemy", "PostgreSQL"],
    text: "API de agendamentos com horários de trabalho e cálculo de horários livres.",
    proof: "10 pedidos simultâneos para o mesmo horário e só 1 passa, no serviço e no banco. 42 testes." },
  { name: "AuthenticationSystem", emoji: "🔐", tags: ["backend", "security"], stack: ["React", "Node.js", "Express", "MySQL"],
    repo: "https://github.com/KlebersonDuarte/AuthenticationSystem",
    text: "Login completo com verificação de e-mail, redefinição de senha e JWT em cookie HttpOnly.",
    proof: "Tokens guardados só como hash e todas as sessões derrubadas quando a senha muda. 40 testes." },
  { name: "ShortURL", emoji: "🔗", tags: ["backend"], stack: ["Node.js", "Next.js", "PostgreSQL", "Docker"],
    text: "Encurtador de links com front-end em Next.js e histórico local.",
    proof: "Rate limit, headers de segurança e CI que sobe a stack inteira em Docker." },
  { name: "weather-currency-api", emoji: "🌦️", tags: ["backend"], stack: ["Node.js", "Express", "zod"],
    text: "Agrega clima e câmbio de APIs públicas numa API só.",
    proof: "Cache com TTL, cache negativo para cidade inexistente e timeouts tratados. 29 testes." },
  { name: "linux-hardening-lab", emoji: "🐧", tags: ["security"], stack: ["Ansible", "Linux", "Docker", "GitHub Actions"],
    text: "Servidor Linux endurecido por código: SSH, firewall, fail2ban, auditd e kernel.",
    proof: "Rodo duas vezes e a segunda não muda nada: idempotência testada no CI." },
  { name: "secscan", emoji: "🔎", tags: ["security"], stack: ["Python", "asyncio", "httpx", "cryptography"],
    text: "Auditoria defensiva de hosts: portas, headers HTTP e certificados TLS.",
    proof: "Varredura com concorrência limitada e checagem de expiração e cadeia TLS. 33 testes." },
  { name: "net-scanner", emoji: "📡", tags: ["security"], stack: ["Python", "asyncio", "Typer", "Rich"],
    text: "Descoberta de hosts e portas em sub-redes, com relatórios JSON e CSV.",
    proof: "Trava de escopo que só deixa varrer faixas privadas. 25 testes." },
  { name: "pcap-analyzer", emoji: "🕵️", tags: ["security"], stack: ["Python", "scapy", "Jinja2"],
    text: "Lê capturas de rede e gera um relatório HTML.",
    proof: "Detecta varredura de portas, ARP spoofing, túnel DNS e senha em texto claro. 17 testes." },
  { name: "IA do zero", emoji: "🧠", tags: ["ai"], stack: ["Python puro"],
    text: "copobot-ai-lab, char-rnn e q-learning-jump: redes neurais, RNN e aprendizado por reforço.",
    proof: "Backpropagation, BPTT e Q-learning escritos à mão, sem nenhuma biblioteca de ML." },
  { name: "copobot-lang", emoji: "🧩", tags: ["other"], stack: ["Python"],
    text: "Uma linguagem de programação com palavras-chave em português.",
    proof: "Lexer, parser descendente recursivo, closures e REPL. 48 testes." },
  { name: "mini-engine", emoji: "🎮", tags: ["other"], stack: ["C++17", "raylib", "pybind11", "CMake"],
    text: "Protótipo de engine 2D com scripts em Python embutidos.",
    proof: "Python chamando código C++ dentro do loop do jogo." },
  { name: "diskscope", emoji: "💾", tags: ["other"], stack: ["Python", "PySide6"],
    text: "Analisador de disco que acha arquivos duplicados.",
    proof: "Três estágios (tamanho, hash parcial, BLAKE2b) e limpeza segura pela Lixeira. 20 testes." },
  { name: "BioFrequência", emoji: "🏫", tags: ["team"], stack: ["PHP", "PostgreSQL", "Next.js", "React Native", ".NET"],
    repo: "https://github.com/BioFrequencia",
    text: "TCC em equipe: controle de atrasos e saídas com reconhecimento facial para escolas estaduais.",
    proof: "Um dos dois principais desenvolvedores da API REST que atende web, app e desktop." },
  { name: "Accuracy", emoji: "📈", tags: ["team"], stack: ["Java (Android)", "Retrofit", "Firebase", "PHP"],
    repo: "https://github.com/Accurancy-tec",
    text: "TCC em equipe: simulador de investimentos com saldo fictício e cotações reais.",
    proof: "Principal contribuidor do app Android e da API com JWT e testes PHPUnit." },
];

const PHRASES = [
  "construo APIs que não deixam o saldo ficar negativo",
  "caço pacotes estranhos passando pela rede",
  "escrevo redes neurais do zero, só com matemática",
  "configuro servidores Linux por código, não por clique",
];

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function startRotator() {
  const el = document.getElementById("phrase");
  if (reducedMotion) return;
  let index = 0;
  setInterval(() => {
    index = (index + 1) % PHRASES.length;
    let shown = 0;
    const target = PHRASES[index];
    const typer = setInterval(() => {
      shown += 1;
      el.textContent = target.slice(0, shown);
      if (shown >= target.length) clearInterval(typer);
    }, 28);
  }, 4000);
}

function projectCard(p) {
  const card = document.createElement("article");
  card.className = "project";
  card.innerHTML = `
    <header><h3><span class="emoji" aria-hidden="true">${p.emoji}</span> ${p.name}</h3>
    ${p.repo ? "" : '<span class="badge">privado</span>'}</header>
    <p>${p.text}</p>
    <p class="proof">${p.proof}</p>
    <ul>${p.stack.map((s) => `<li>${s}</li>`).join("")}</ul>
    ${p.repo ? `<a class="link" href="${p.repo}" target="_blank" rel="noopener">ver no GitHub →</a>` : ""}`;
  return card;
}

function renderProjects(filter) {
  const list = document.getElementById("projects");
  list.replaceChildren(...PROJECTS.filter((p) => filter === "all" || p.tags.includes(filter)).map(projectCard));
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filters button");
  buttons.forEach((button) => button.addEventListener("click", () => {
    buttons.forEach((b) => b.classList.toggle("active", b === button));
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    renderProjects(button.dataset.filter);
  }));
  renderProjects("all");
}

const COMMANDS = {
  help: () => "comandos: whoami, skills, projetos, contato, copobot, sudo, clear",
  whoami: () => "kleberson duarte · são bernardo do campo/sp\ncurioso por sistemas, segurança e IA.",
  skills: () => "back-end  : java/spring, python/fastapi, node, php\nseguranca : redes, tls, scapy, hardening linux\nia        : redes neurais, rnn, q-learning (do zero)\ninfra     : docker, github actions, ansible, linux",
  projetos: () => PROJECTS.map((p) => `${p.emoji} ${p.name}`).join("\n"),
  contato: () => "e-mail  : klebersonduartesantos39@gmail.com\nlinkedin: linkedin.com/in/klebersonduarte\ngithub  : github.com/KlebersonDuarte",
  copobot: () => "  [o_o]  oi! eu sou o copobot.\n  /|_|\\  apareço no nome de alguns projetos.\n   / \\",
  sudo: () => ({ error: "permissão negada: boa tentativa 😄 (este incidente será registrado no auditd)" }),
  ls: () => "sobre/  projetos/  terminal/  contato/",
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

  print("bem-vindo! digite help para ver os comandos.");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    history.push(raw);
    cursor = history.length;
    print(`$ ${raw}`, "cmd");
    const name = raw.split(/\s+/)[0].toLowerCase();
    if (name === "clear") { out.replaceChildren(); return; }
    const command = COMMANDS[name];
    if (!command) { print(`comando não encontrado: ${name}. tente help`, "err"); return; }
    const result = command();
    if (typeof result === "object") print(result.error, "err");
    else print(result);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" && cursor > 0) { cursor -= 1; input.value = history[cursor]; event.preventDefault(); }
    if (event.key === "ArrowDown") { cursor = Math.min(history.length, cursor + 1); input.value = history[cursor] ?? ""; event.preventDefault(); }
  });
  document.getElementById("term").addEventListener("click", () => input.focus());
}

startRotator();
setupFilters();
setupTerminal();
