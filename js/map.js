import { LINES, onLine } from "./catalog.js";
import { svg } from "./dom.js";

const HEIGHT = 420;
const ROW = 58;
const BUNDLE = 13;
const LABEL_SPACE = 118;

function geometry(width) {
  const wide = width >= 760;
  const hub = wide ? width * 0.27 : 26;
  const middle = (LINES.length - 1) / 2;
  return LINES.map((line, index) => {
    const center = HEIGHT / 2 + 4;
    const joined = center + (index - middle) * BUNDLE;
    const outer = center + (index - middle) * ROW;
    const reach = Math.abs(outer - joined);
    const leave = hub + (wide ? 46 : 18);
    const start = hub - 46;
    const incoming = wide ? `M-12 ${outer}H${Math.max(-12, start - reach)}L${start} ${joined}` : `M-12 ${joined}`;
    const out = `${incoming}H${leave}L${leave + reach} ${outer}H`;
    return { ...line, hub, center, joined, outer, first: leave + reach, path: `${out}${width + 12}`, ride: `${out}${wide ? width - LABEL_SPACE - 28 : width + 12}` };
  });
}

function drawLine(row, catalog, width, choose) {
  const total = onLine(catalog, row.id).length;
  const from = row.first + 16;
  const to = width - (width >= 760 ? LABEL_SPACE + 34 : 16);
  const step = total > 1 ? Math.min(92, (to - from) / (total - 1)) : 0;
  const stops = Array.from({ length: total }, (_, index) => svg("circle", { cx: from + index * step, cy: row.outer, r: step && step < 14 ? 3.5 : 5.5, class: "stop" }));
  const label = width >= 760
    ? svg("text", { x: width - LABEL_SPACE, y: row.outer + 5, class: "name" }, row.short)
    : svg("text", { x: width - 8, y: row.outer - 11, class: "name end" }, row.short);
  const link = svg("a", { href: `#linha-${row.id}`, class: "route", "data-line": row.id, "aria-label": `${row.name}: ${total} ${total === 1 ? "projeto" : "projetos"}` },
    svg("path", { d: row.path, class: "hit" }),
    svg("path", { d: row.path, class: "rail", pathLength: 1 }),
    stops,
    width >= 760 && svg("rect", { x: width - LABEL_SPACE - 10, y: row.outer - 13, width: LABEL_SPACE + 30, height: 26, class: "plate" }),
    label,
  );
  link.addEventListener("click", (event) => {
    event.preventDefault();
    choose(row.id);
  });
  return link;
}

function hub(rows) {
  const { hub: x, center } = rows[0];
  const half = ((rows.length - 1) * BUNDLE) / 2 + 13;
  return svg("g", { class: "hub", "aria-hidden": "true" },
    svg("rect", { x: x - 17, y: center - half, width: 34, height: 2 * half, rx: 17 }),
    svg("path", { d: `M${x} ${center - 13}l10 4v8c0 7-4 12-10 15-6-3-10-8-10-15v-8z`, class: "shield" }),
  );
}

export function createMap(container, choose) {
  let animations = [];
  let current = null;
  let drawnWidth = 0;
  let moving = false;

  const stop = () => {
    animations.forEach((animation) => animation.cancel());
    animations = [];
  };

  const run = (node, path, frames, options) => {
    node.style.offsetPath = `path("${path}")`;
    animations.push(node.animate(frames, { iterations: Infinity, ...options }));
  };

  function draw() {
    if (!current || !container.clientWidth) return;
    stop();
    const width = container.clientWidth;
    drawnWidth = width;
    const rows = geometry(width);
    const trains = rows.map((row) => svg("rect", { x: -13, y: -4, width: 26, height: 8, rx: 4, class: "train", "data-line": row.id }));
    const threat = width >= 760 && svg("g", { class: "threat" }, svg("path", { d: "M-5-5L5 5M5-5L-5 5" }));
    container.replaceChildren(svg("svg", { viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, role: "group", "aria-label": "Mapa das áreas" },
      rows.map((row) => drawLine(row, current, width, choose)), svg("g", { class: "traffic", "aria-hidden": "true" }, trains, threat), hub(rows)));
    if (!moving) return;

    rows.forEach((row, index) => run(trains[index], row.ride,
      [{ offsetDistance: "0%", opacity: 0 }, { offsetDistance: "4%", opacity: 1, offset: 0.06 }, { offsetDistance: "96%", opacity: 1, offset: 0.94 }, { offsetDistance: "100%", opacity: 0 }],
      { duration: 9000 + ((index * 1700) % 5200), delay: -index * 2300, easing: "linear" }));

    if (threat) {
      const [security] = rows;
      const entry = `M-12 ${security.outer}H${Math.max(-12, security.hub - 46 - Math.abs(security.outer - security.joined))}L${security.hub - 46} ${security.joined}H${security.hub - 26}`;
      run(threat, entry,
        [{ offsetDistance: "0%", opacity: 0, offsetRotate: "0deg" }, { offsetDistance: "8%", opacity: 1, offset: 0.05, offsetRotate: "0deg" }, { offsetDistance: "100%", opacity: 1, offset: 0.4, transform: "scale(1)", offsetRotate: "0deg" },
          { offsetDistance: "100%", opacity: 1, offset: 0.45, transform: "scale(1.9)", offsetRotate: "0deg" }, { offsetDistance: "96%", opacity: 0, offset: 0.55, transform: "scale(.4)", offsetRotate: "0deg" }, { offsetDistance: "96%", opacity: 0, offsetRotate: "0deg" }],
        { duration: 8000 });
    }
  }

  let waiting = 0;
  new ResizeObserver(() => {
    if (container.clientWidth === drawnWidth) return;
    clearTimeout(waiting);
    waiting = setTimeout(draw, 120);
  }).observe(container);

  new IntersectionObserver(([entry]) => {
    animations.forEach((animation) => (entry.isIntersecting ? animation.play() : animation.pause()));
  }).observe(container);

  return {
    show(catalog) { current = catalog; draw(); },
    setMotion(on) { moving = on; draw(); },
  };
}
