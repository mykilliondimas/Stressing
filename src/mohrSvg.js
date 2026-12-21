export function drawStressMohr(svg, result) {
  svg.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  const el = (name, attrs, text) => { const node = document.createElementNS(ns, name); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value)); if (text !== undefined) node.textContent = text; svg.appendChild(node); return node; };
  const cx = 300, cy = 210;
  let min = Math.min(result.sigma2, result.avg - result.radius, result.avg) - result.radius * 0.25 - 10;
  let max = Math.max(result.sigma1, result.avg + result.radius, result.avg) + result.radius * 0.25 + 10;
  if (max === min) { min -= 1; max += 1; }
  const scale = 230 / (max - min);
  const x = sigma => cx + (sigma - (min + max) / 2) * scale;
  const y = tau => cy + tau * scale;

  el("line", { x1: 55, y1: cy, x2: 545, y2: cy, stroke: "#333", "stroke-width": 2 });
  el("line", { x1: cx, y1: 30, x2: cx, y2: 390, stroke: "#333", "stroke-width": 1 });
  el("line", { x1: cx, y1: 390, x2: cx, y2: 30, stroke: "#333", "stroke-width": 2 });
  el("circle", { cx: x(result.avg), cy: cy, r: result.radius * scale, fill: "none", stroke: "#22577a", "stroke-width": 4 });
  el("circle", { cx: x(result.avg), cy, r: 5, fill: "#22577a" });
  el("circle", { cx: x(result.sigma1), cy, r: 6, fill: "#b33a3a" });
  el("circle", { cx: x(result.sigma2), cy, r: 6, fill: "#b33a3a" });
  el("line", { x1: x(result.avg), y1: cy, x2: x(result.sxPrime), y2: y(result.txyPrime), stroke: "#d4a72c", "stroke-width": 3 });
  el("circle", { cx: x(result.sxPrime), cy: y(result.txyPrime), r: 7, fill: "#d4a72c", stroke: "#12372a", "stroke-width": 2 });
  el("text", { x: x(result.sxPrime) + 8, y: y(result.txyPrime) - 8, fill: "#12372a" }, `θ-plane (${result.sxPrime.toFixed(2)}, ${result.txyPrime.toFixed(2)})`);
  el("text", { x: 535, y: cy - 12, "text-anchor": "end", fill: "#333" }, "σ (MPa)");
  el("text", { x: cx + 10, y: 45, fill: "#333" }, "-τ upward");
  el("text", { x: cx + 10, y: 365, fill: "#333" }, "+τ downward");
  el("text", { x: x(result.sigma1), y: cy - 18, "text-anchor": "middle", fill: "#b33a3a" }, `σ1 ${result.sigma1.toFixed(2)}`);
  el("text", { x: x(result.sigma2), y: cy + 28, "text-anchor": "middle", fill: "#b33a3a" }, `σ2 ${result.sigma2.toFixed(2)}`);
  el("text", { x: cx + 8, y: cy - 8, fill: "#22577a" }, `C=${result.avg.toFixed(2)}, R=${result.radius.toFixed(2)}`);
}
