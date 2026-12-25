const RADIUS = 22;
const show = (value) => Number(value.toFixed(2));

export function roundedPath(points, radius = RADIUS) {
  const corners = points.filter(([x, y], index) => !index || Math.hypot(x - points[index - 1][0], y - points[index - 1][1]) > 0.5);
  const toward = (from, to, distance) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const share = Math.min(distance, length / 2) / length;
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share].map(show);
  };
  const steps = corners.slice(1, -1).map((corner, index) => `L${toward(corner, corners[index], radius)}Q${corner.map(show)} ${toward(corner, corners[index + 2], radius)}`);
  return `M${corners[0].map(show)}${steps.join("")}L${corners.at(-1).map(show)}`;
}
