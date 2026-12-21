import { analyzeStress, principalStress, stressOnPlane } from "./stress.js";
import { analyzeRosette } from "./rosette.js";
import { drawStressMohr } from "./mohrSvg.js";
import { drawStressElement } from "./elementSvg.js";

const $ = id => document.getElementById(id);
const value = id => Number($(id).value);

function format(value, decimals = 2) {
  return Number.isFinite(value) ? value.toFixed(decimals) : "—";
}

function card(label, value) {
  return `<div class="card"><strong>${label}</strong><span>${value}</span></div>`;
}

function radiansToDegrees(value) {
  return value * 180 / Math.PI;
}

function updateStress() {
  try {
    $("stress-error").textContent = "";
    const sx = value("sx");
    const sy = value("sy");
    const txy = value("txy");
    const angle = value("stress-angle");
    $("stress-angle-output").textContent = `${angle}°`;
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
    drawStressMohr($("mohr-stress"), result);
    drawStressElement($("stress-element"), result.sxPrime, result.syPrime, result.txyPrime, result.theta);
  } catch (error) {
    $("stress-error").textContent = error.message;
  }
}

function updateRosette() {
  try {
    $("rosette-error").textContent = "";
    const type = document.querySelector('input[name="rosette-type"]:checked').value;
    const result = analyzeRosette(type, value("ea"), value("eb"), value("ec"), value("youngs"), value("poisson"));
    $("rosette-results").innerHTML = [
      card("εx", `${format(result.ex)} µε`), card("εy", `${format(result.ey)} µε`),
      card("γxy", `${format(result.gamma)} µε`), card("εavg", `${format(result.avg)} µε`),
      card("Rε", `${format(result.radius)} µε`), card("ε1", `${format(result.epsilon1)} µε`),
      card("ε2", `${format(result.epsilon2)} µε`), card("θp1", `${format(radiansToDegrees(result.thetaP1))}°`),
      card("σ1", `${format(result.sigma1)} MPa`), card("σ2", `${format(result.sigma2)} MPa`)
    ].join("");
  } catch (error) {
    $("rosette-error").textContent = error.message;
  }
}

document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(item => item.classList.remove("active"));
  document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
  tab.classList.add("active");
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

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(error => console.error("Service worker registration failed:", error));
}

updateStress();
updateRosette();
