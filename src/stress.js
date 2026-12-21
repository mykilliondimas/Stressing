export const DEG = Math.PI / 180;

export function principalStress(sx, sy, txy) {
  const avg = (sx + sy) / 2;
  const difference = (sx - sy) / 2;
  const radius = Math.hypot(difference, txy);
  const thetaP1 = 0.5 * Math.atan2(2 * txy, sx - sy);
  return {
    avg, radius,
    sigma1: avg + radius,
    sigma2: avg - radius,
    tauMax: radius,
    thetaP1,
    thetaP2: thetaP1 + Math.PI / 2
  };
}

export function stressOnPlane(sx, sy, txy, theta) {
  const avg = (sx + sy) / 2;
  const difference = (sx - sy) / 2;
  const c = Math.cos(2 * theta);
  const s = Math.sin(2 * theta);
  return {
    sxPrime: avg + difference * c + txy * s,
    syPrime: avg - difference * c - txy * s,
    txyPrime: -difference * s + txy * c
  };
}

export function analyzeStress(sx, sy, txy, thetaDegrees) {
  if (![sx, sy, txy, thetaDegrees].every(Number.isFinite)) {
    throw new Error("All stress inputs must be finite numbers.");
  }
  const theta = thetaDegrees * DEG;
  const principal = principalStress(sx, sy, txy);
  const plane = stressOnPlane(sx, sy, txy, theta);
  const invariantError = Math.abs((plane.sxPrime + plane.syPrime) - (sx + sy));
  return { ...principal, ...plane, theta, invariantError };
}
