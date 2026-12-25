import { onLine } from "./catalog.js";
import { el, svg } from "./dom.js";
import { roundedPath } from "./path.js";

const HEIGHT = 420;
const ROW = 58;
const BUNDLE = 13;
const LABEL_SPACE = 118;
const TRAIN = 26;
const SPEED = 80;
const PAUSE = 600;

function geometry(lines, width) {
  const wide = width >= 760;
  const hub = wide ? width * 0.27 : 26;
  const middle = (lines.length - 1) / 2;
  const center = HEIGHT / 2 + 4;
  const end = wide ? width - LABEL_SPACE - 28 : width + 12;
  return lines.map((line, index) => {
    const joined = center + (index - middle) * BUNDLE;
    const outer = center + (index - middle) * ROW;
    const reach = Math.abs(outer - joined);
    const leave = hub + (wide ? 46 : 22);
    const start = hub - 46;
    const incoming = wide ? [[-12, outer], [start - reach, outer], [start, joined]] : [[-12, joined]];
    const outgoing = [[leave, joined], [leave + reach, outer]];
    return {
      ...line, wide, hub, center, joined, outer, end, first: leave + reach + 22,
      rail: roundedPath([...incoming, ...outgoing, [end, outer]]),
      ride: roundedPath([...(index || !wide ? incoming : [[hub, joined]]), ...outgoing, [end, outer]]),
      threat: roundedPath([...incoming, [hub - 28, joined]]),
    };
  });
}

function placeStops(row, projects, width) {
  const last = row.wide ? row.end - 10 : width - 16;
  const step = projects.length > 1 ? Math.min(92, (last - row.first) / (projects.length - 1)) : 0;
  return projects.map((project, index) => ({ project, x: row.first + index * step, room: step ? Math.min(14, step / 2) : 14, small: step > 0 && step < 18 }));
}

function drawHub({ hub: x, center }, total) {
  const half = ((total - 1) * BUNDLE) / 2 + 13;
  const pill = { x: x - 17, y: center - half, width: 34, height: 2 * half, rx: 17 };
  return svg("g", { class: "hub", "aria-hidden": "true" },
    svg("rect", { ...pill, class: "alarm" }),
    svg("rect", pill),
    svg("path", { d: `M${x} ${center - 13}l10 4v8c0 7-4 12-10 15-6-3-10-8-10-15v-8z`, class: "shield" }));
}

function ride(train, length, stops, end, moving, index) {
  const period = length + 3 * TRAIN;
  const at = (distance) => period + TRAIN / 2 - distance;
  const halts = stops.map((stop) => length - (end - stop.x));
  train.style.strokeDasharray = `${TRAIN} ${period - TRAIN}`;
  train.style.strokeDashoffset = at(halts[Math.min(index % 3, halts.length - 1)] ?? length / 2);
  if (!moving) return null;
  const frames = [{ time: 0, place: -TRAIN }];
  let time = 0;
  let place = -TRAIN;
  for (const halt of [...halts, length + TRAIN]) {
    time += ((halt - place) / SPEED) * 1000;
    frames.push({ time, place: halt });
    if (halt <= length) frames.push({ time: time += PAUSE, place: halt });
    place = halt;
  }
  return train.animate(frames.map((frame) => ({ strokeDashoffset: at(frame.place), offset: Math.min(1, frame.time / time), easing: "ease-in-out" })),
    { duration: time, iterations: Infinity, delay: -((index * 0.37) % 1) * time });
}

export function createMap(container, { texts, chooseLine, openProject }) {
  const tip = el("div", { class: "tip", "aria-hidden": "true" });
  let lines = [];
  let catalog = null;
  let drawnWidth = 0;
  let moving = false;
  let visible = true;
  let animations = [];

  const play = (animation) => {
    if (!animation) return;
    animations.push(animation);
    if (!visible) animation.pause();
  };

  function showTip(project, line, x, y) {
    tip.dataset.line = line;
    tip.replaceChildren(el("strong", {}, project.title), el("span", {}, project.stack.slice(0, 3).join(", ")));
    tip.classList.add("shown");
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = `${Math.max(half, Math.min(drawnWidth - half, x))}px`;
    tip.style.top = `${y - 14}px`;
  }

  function drawStop({ project, x, room, small }, row) {
    return svg("g", { class: "stop" },
      svg("circle", { cx: x, cy: row.outer, r: small ? 3.5 : 5.5 }),
      svg("circle", { cx: x, cy: row.outer, r: room, class: "touch", "data-project": project.id,
        onpointerenter: () => showTip(project, row.id, x, row.outer), onpointerleave: () => tip.classList.remove("shown"),
        onclick: (event) => { event.preventDefault(); event.stopPropagation(); tip.classList.remove("shown"); openProject(project.id, row.id); } }));
  }

  function drawLine(row, width) {
    const projects = onLine(catalog, row.id);
    const stops = placeStops(row, projects, width);
    const train = svg("path", { d: row.ride, class: "train" });
    const label = row.wide ? { x: width - LABEL_SPACE, y: row.outer + 5 } : { x: width - 8, y: row.outer - 14, class: "end" };
    const node = svg("a", { href: `#linha-${row.id}`, class: "route", "data-line": row.id, "aria-label": `${row.name}: ${texts.projects(projects.length)}`,
      onclick: (event) => { event.preventDefault(); chooseLine(row.id); } },
    svg("path", { d: row.rail, class: "hit" }), svg("path", { d: row.rail, class: "rail", pathLength: 1 }), train,
    stops.map((stop) => drawStop(stop, row)),
    row.wide && svg("rect", { x: width - LABEL_SPACE - 8, y: row.outer - 16, width: LABEL_SPACE + 8, height: 32, class: "touch" }),
    svg("text", { ...label, class: `name ${label.class ?? ""}` }, row.short));
    return { node, train, stops };
  }

  function draw() {
    if (!catalog || !container.clientWidth) return;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    const width = container.clientWidth;
    container.classList.toggle("settled", drawnWidth > 0);
    drawnWidth = width;
    tip.classList.remove("shown");
    const rows = geometry(lines, width);
    const drawn = rows.map((row) => drawLine(row, width));
    const [first] = rows;
    const packet = svg("path", { d: first.threat, class: "packet" });
    const burst = svg("path", { d: `M${first.hub - 36} ${first.joined - 7}l14 14m0-14l-14 14`, class: "burst" });
    const hub = drawHub(first, rows.length);
    container.replaceChildren(svg("svg", { viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, role: "group", "aria-label": texts.map },
      drawn.map((line) => line.node), svg("g", { class: "traffic", "aria-hidden": "true" }, first.wide && moving && packet), hub, svg("g", { class: "traffic", "aria-hidden": "true" }, first.wide && moving && burst)), tip);

    drawn.forEach(({ train, stops }, index) => play(ride(train, train.getTotalLength(), stops, rows[index].end, moving, index)));
    if (!moving || !first.wide) return;

    const length = packet.getTotalLength();
    const cycle = { duration: 9000, iterations: Infinity };
    const arrived = 68;
    packet.style.strokeDasharray = `14 ${length + 40}`;
    play(packet.animate([{ strokeDashoffset: length + 78 }, { strokeDashoffset: arrived, offset: 0.42, opacity: 1 }, { strokeDashoffset: arrived, offset: 0.44, opacity: 0 }, { strokeDashoffset: arrived, opacity: 0 }], cycle));
    play(burst.animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 0, transform: "scale(.3)", offset: 0.42, easing: "cubic-bezier(.2,1.6,.4,1)" }, { opacity: 1, transform: "scale(1)", offset: 0.45 }, { opacity: 1, transform: "scale(1)", offset: 0.53 }, { opacity: 0, transform: "scale(1)", offset: 0.58 }, { opacity: 0, transform: "scale(1)" }], cycle));
    play(hub.firstElementChild.animate([{ opacity: 0, transform: "scale(1)" }, { opacity: 0, transform: "scale(1)", offset: 0.42 }, { opacity: 1, transform: "scale(1.06)", offset: 0.45 }, { opacity: 0, transform: "scale(1.35,1.18)", offset: 0.6 }, { opacity: 0, transform: "scale(1)" }], cycle));
  }

  let waiting = 0;
  new ResizeObserver(() => {
    if (container.clientWidth === drawnWidth) return;
    clearTimeout(waiting);
    waiting = setTimeout(draw, 120);
  }).observe(container);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    animations.forEach((animation) => (visible ? animation.play() : animation.pause()));
  }).observe(container);

  return {
    show(nextLines, nextCatalog) { lines = nextLines; catalog = nextCatalog; draw(); },
    setMotion(on) { moving = on; draw(); },
  };
}
