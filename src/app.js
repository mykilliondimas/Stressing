import { analyzeStress } from "./stress.js";
import { analyzeRosette } from "./rosette.js";
import { drawStressMohr } from "./mohrSvg.js";
import { drawStressElement } from "./elementSvg.js";
import { drawRosette } from "./rosetteSvg.js";

const $ = id => document.getElementById(id);
const value = id => {
  const input = $(id);
  if (input.value.trim() === "") {
    throw new Error(`${input.closest("label").firstChild.textContent.trim()} is required.`);
  }
  return Number(input.value);
};

function format(value, decimals = 2) {
  return Number.isFinite(value) ? value.toFixed(decimals) : "—";
}

function card(label, value) {
  return `<div class="card"><strong>${label}</strong><span>${value}</span></div>`;
}

function radiansToDegrees(value) {
  return value * 180 / Math.PI;
}

function renderBreakdown(id, steps) {
  $(id).innerHTML = steps.map(([title, calculation]) =>
    `<li><strong>${title}</strong><code>${calculation}</code></li>`
  ).join("");
}

function updateStress() {
  try {
    $("stress-error").textContent = "";
    const sx = value("sx");
    const sy = value("sy");
    const txy = value("txy");
    const angle = value("stress-angle");
    $("stress-angle-output").textContent = `${angle}° CCW`;
    const result = analyzeStress(sx, sy, txy, angle);
    $("stress-results").innerHTML = [
      card("σavg", `${format(result.avg)} MPa`),
      card("σ1", `${format(result.sigma1)} MPa`),
      card("σ2", `${format(result.sigma2)} MPa`),
      card("τmax (in-plane)", `${format(result.tauMax)} MPa`),
      card("θp1", `${format(radiansToDegrees(result.thetaP1))}° CCW`),
      card("θp2", `${format(radiansToDegrees(result.thetaP2))}° CCW`),
      card(`σx′ at ${angle}°`, `${format(result.sxPrime)} MPa`),
      card(`σy′ at ${angle}°`, `${format(result.syPrime)} MPa`),
      card(`τx′y′ at ${angle}°`, `${format(result.txyPrime)} MPa`),
      card("Invariant check", format(result.invariantError, 8))
    ].join("");
    const difference = (sx - sy) / 2;
    const cos2Theta = Math.cos(2 * result.theta);
    const sin2Theta = Math.sin(2 * result.theta);
    renderBreakdown("stress-breakdown", [
      ["1. Average normal stress", `σavg = (σx + σy) / 2 = (${format(sx)} + ${format(sy)}) / 2 = ${format(result.avg)} MPa`],
      ["2. Mohr-circle radius", `R = √[((σx − σy) / 2)² + τxy²] = √[(${format(difference)})² + (${format(txy)})²] = ${format(result.radius)} MPa`],
      ["3. Principal stresses", `σ1 = σavg + R = ${format(result.avg)} + ${format(result.radius)} = ${format(result.sigma1)} MPa;  σ2 = σavg − R = ${format(result.avg)} − ${format(result.radius)} = ${format(result.sigma2)} MPa`],
      ["4. Principal-plane directions", `θp1 = ½ atan2(2τxy, σx − σy) = ½ atan2(${format(2 * txy)}, ${format(sx - sy)}) = ${format(radiansToDegrees(result.thetaP1))}°;  θp2 = θp1 + 90° = ${format(radiansToDegrees(result.thetaP2))}°`],
      ["5. Double the plane angle for the Mohr circle", `2θ = 2(${format(angle)}°) = ${format(2 * angle)}°; cos(2θ) = ${format(cos2Theta, 4)}; sin(2θ) = ${format(sin2Theta, 4)}.`],
      ["6. Calculate transformed normal stress σx′", `σx′ = σavg + [(σx − σy)/2]cos(2θ) + τxy sin(2θ) = ${format(result.avg)} + (${format(difference)})(${format(cos2Theta, 4)}) + (${format(txy)})(${format(sin2Theta, 4)}) = ${format(result.sxPrime)} MPa`],
      ["7. Calculate transformed normal stress σy′", `σy′ = σavg − [(σx − σy)/2]cos(2θ) − τxy sin(2θ) = ${format(result.avg)} − (${format(difference)})(${format(cos2Theta, 4)}) − (${format(txy)})(${format(sin2Theta, 4)}) = ${format(result.syPrime)} MPa`],
      ["8. Calculate transformed shear stress τx′y′", `τx′y′ = −[(σx − σy)/2]sin(2θ) + τxy cos(2θ) = −(${format(difference)})(${format(sin2Theta, 4)}) + (${format(txy)})(${format(cos2Theta, 4)}) = ${format(result.txyPrime)} MPa`],
      ["9. Check the normal-stress invariant", `σx′ + σy′ = ${format(result.sxPrime)} + ${format(result.syPrime)} = ${format(result.sxPrime + result.syPrime)} MPa; original σx + σy = ${format(sx + sy)} MPa; difference = ${format(result.invariantError, 8)} MPa`]
    ]);
    drawStressMohr($("mohr-stress"), result);
    drawStressElement($("stress-element"), result.sxPrime, result.syPrime, result.txyPrime, result.theta);
  } catch (error) {
    $("stress-error").textContent = error.message;
    $("stress-results").replaceChildren();
    $("stress-breakdown").replaceChildren();
    $("mohr-stress").replaceChildren();
    $("stress-element").replaceChildren();
  }
}

function updateRosette() {
  try {
    $("rosette-error").textContent = "";
    const type = document.querySelector('input[name="rosette-type"]:checked').value;
    const readings = { a: value("ea"), b: value("eb"), c: value("ec") };
    const result = analyzeRosette(type, readings.a, readings.b, readings.c, value("youngs"), value("poisson"));
    $("rosette-results").innerHTML = [
      card("εx", `${format(result.ex)} µε`), card("εy", `${format(result.ey)} µε`),
      card("γxy", `${format(result.gamma)} µε`), card("εavg", `${format(result.avg)} µε`),
      card("Rε", `${format(result.radius)} µε`), card("ε1", `${format(result.epsilon1)} µε`),
      card("ε2", `${format(result.epsilon2)} µε`), card("θp1", `${format(radiansToDegrees(result.thetaP1))}°`),
      card("σ1", `${format(result.sigma1)} MPa`), card("σ2", `${format(result.sigma2)} MPa`)
    ].join("");
    const strainEquations = type === "rectangular"
      ? [
          `εx = εa = ${format(value("ea"))} µε`,
          `εy = εc = ${format(value("ec"))} µε`,
          `γxy = 2εb − εa − εc = 2(${format(value("eb"))}) − ${format(value("ea"))} − (${format(value("ec"))}) = ${format(result.gamma)} µε`
        ]
      : [
          `εx = εa = ${format(value("ea"))} µε`,
          `εy = [2(εb + εc) − εa] / 3 = [2(${format(value("eb"))} + (${format(value("ec"))})) − ${format(value("ea"))}] / 3 = ${format(result.ey)} µε`,
          `γxy = 2(εb − εc) / √3 = 2(${format(value("eb"))} − (${format(value("ec"))})) / √3 = ${format(result.gamma)} µε`
        ];
    const modulus = value("youngs");
    const poisson = value("poisson");
    renderBreakdown("rosette-breakdown", [
      ["1. Convert rosette readings to Cartesian strain", strainEquations.join(";  ")],
      ["2. Find average strain and Mohr-circle radius", `εavg = (εx + εy) / 2 = (${format(result.ex)} + (${format(result.ey)})) / 2 = ${format(result.avg)} µε;  Rε = √[((εx − εy) / 2)² + (γxy / 2)²] = √[((${format(result.ex)} − (${format(result.ey)})) / 2)² + (${format(result.gamma)} / 2)²] = ${format(result.radius)} µε`],
      ["3. Find principal strains and direction", `ε1 = εavg + Rε = ${format(result.avg)} + ${format(result.radius)} = ${format(result.epsilon1)} µε;  ε2 = εavg − Rε = ${format(result.avg)} − ${format(result.radius)} = ${format(result.epsilon2)} µε;  θp1 = ½ atan2(γxy, εx − εy) = ½ atan2(${format(result.gamma)}, ${format(result.ex - result.ey)}) = ${format(radiansToDegrees(result.thetaP1))}°`],
      ["4. Convert principal strains to plane-stress values", `E / (1 − ν²) = ${format(modulus)} / (1 − ${format(poisson)}²) = ${format(modulus / (1 - poisson * poisson), 4)} GPa.  σ1 = [E / (1 − ν²)](ε1 + νε2) × 10⁻³ = ${format(modulus / (1 - poisson * poisson), 4)}[${format(result.epsilon1)} + (${format(poisson)})(${format(result.epsilon2)})] × 10⁻³ = ${format(result.sigma1)} MPa.  σ2 = [E / (1 − ν²)](ε2 + νε1) × 10⁻³ = ${format(modulus / (1 - poisson * poisson), 4)}[${format(result.epsilon2)} + (${format(poisson)})(${format(result.epsilon1)})] × 10⁻³ = ${format(result.sigma2)} MPa`],
      ["Unit conversion", `E is entered in GPa and strain in µε; multiply their product by 10⁻³ to obtain stress in MPa.`]
    ]);
    drawRosette($("rosette-diagram"), type, readings);
  } catch (error) {
    $("rosette-error").textContent = error.message;
    $("rosette-results").replaceChildren();
    $("rosette-breakdown").replaceChildren();
    $("rosette-diagram").replaceChildren();
  }
}

document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(item => {
    item.classList.remove("active");
    item.setAttribute("aria-selected", "false");
  });
  document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
  tab.classList.add("active");
  tab.setAttribute("aria-selected", "true");
  $(tab.dataset.tab).classList.add("active");
}));

["sx", "sy", "txy", "stress-angle"].forEach(id => $(id).addEventListener("input", updateStress));
["ea", "eb", "ec", "youngs", "poisson"].forEach(id => $(id).addEventListener("input", updateRosette));
document.querySelectorAll('input[name="rosette-type"]').forEach(input => input.addEventListener("change", updateRosette));

const stressPresets = {
  S1: [80, 20, 40, 45],
  S2: [-60, 20, -30, 135],
  S3: [50, 50, 0, 30]
};

document.querySelectorAll("[data-preset]").forEach(button => button.addEventListener("click", () => {
  const [sx, sy, txy, angle] = stressPresets[button.dataset.preset];
  $("sx").value = sx; $("sy").value = sy; $("txy").value = txy; $("stress-angle").value = angle;
  updateStress();
}));

const rosettePresets = {
  R1: ["rectangular", 400, 500, -200, 200, 0.25],
  D1: ["delta", 300, 300, -300, 200, 0.25]
};

document.querySelectorAll("[data-rosette-preset]").forEach(button => button.addEventListener("click", () => {
  const [type, ea, eb, ec, e, nu] = rosettePresets[button.dataset.rosettePreset];
  document.querySelector(`input[name="rosette-type"][value="${type}"]`).checked = true;
  $("ea").value = ea; $("eb").value = eb; $("ec").value = ec; $("youngs").value = e; $("poisson").value = nu;
  updateRosette();
}));

$("reset-stress").addEventListener("click", () => {
  $("sx").value = 80; $("sy").value = 20; $("txy").value = 40; $("stress-angle").value = 45;
  updateStress();
});

$("reset-rosette").addEventListener("click", () => {
  document.querySelector('input[name="rosette-type"][value="rectangular"]').checked = true;
  $("ea").value = 400; $("eb").value = 500; $("ec").value = -200; $("youngs").value = 200; $("poisson").value = 0.25;
  updateRosette();
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").then(() => {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    }
  }).catch(error => console.error("Service worker registration failed:", error));
}

updateStress();
updateRosette();
