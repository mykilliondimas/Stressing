export function drawStressElement(svg, sx, sy, txy, theta) {
  svg.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  const el = (name, attrs, text) => { const node = document.createElementNS(ns, name); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value)); if (text !== undefined) node.textContent = text; svg.appendChild(node); return node; };
  const group = el("g", { transform: `rotate(${(-theta * 180 / Math.PI).toFixed(3)} 210 210)` });
  const rect = el("rect", { x: 110, y: 110, width: 200, height: 200, fill: "#f7faf7", stroke: "#12372a", "stroke-width": 4 });
  group.appendChild(rect);
  const textAttrs = { "font-family": "Segoe UI, Arial", "font-size": 16, fill: "#12372a", "text-anchor": "middle" };
  group.appendChild(el("text", { x: 210, y: 95, ...textAttrs }, `θ = ${(theta * 180 / Math.PI).toFixed(1)}°`));
  group.appendChild(el("text", { x: 210, y: 330, ...textAttrs }, `σx′ = ${sx.toFixed(2)} MPa`));
  group.appendChild(el("text", { x: 210, y: 355, ...textAttrs }, `τx′y′ = ${txy.toFixed(2)} MPa`));
  group.appendChild(el("text", { x: 210, y: 85, ...textAttrs }, `σy′ = ${sy.toFixed(2)} MPa`));
  group.appendChild(el("text", { x: 210, y: 205, ...textAttrs }, "+x′ / +y′"));
}
