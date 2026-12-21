export function analyzeRosette(type, ea, eb, ec, E, nu) {
  if (![ea, eb, ec, E, nu].every(Number.isFinite)) {
    throw new Error("All rosette inputs must be finite numbers.");
  }
  if (E <= 0) throw new Error("Young's modulus E must be greater than zero.");
  if (nu <= -1 || nu >= 0.5) throw new Error("Poisson's ratio ν must satisfy -1 < ν < 0.5.");

  let ex, ey, gamma;
  if (type === "rectangular") {
    ex = ea;
    ey = ec;
    gamma = 2 * eb - ea - ec;
  } else if (type === "delta") {
    ex = ea;
    ey = (2 * (eb + ec) - ea) / 3;
    gamma = (2 * (eb - ec)) / Math.sqrt(3);
  } else {
    throw new Error("Unknown rosette type.");
  }

  const avg = (ex + ey) / 2;
  const radius = Math.sqrt(((ex - ey) / 2) ** 2 + (gamma / 2) ** 2);
  const epsilon1 = avg + radius;
  const epsilon2 = avg - radius;
  const thetaP1 = 0.5 * Math.atan2(gamma, ex - ey);
  const factor = E / (1 - nu * nu);
  const sigma1 = factor * (epsilon1 + nu * epsilon2) * 1e-3;
  const sigma2 = factor * (epsilon2 + nu * epsilon1) * 1e-3;

  return { ex, ey, gamma, avg, radius, epsilon1, epsilon2, thetaP1, sigma1, sigma2 };
}
