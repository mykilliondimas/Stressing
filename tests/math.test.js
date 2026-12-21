import assert from "node:assert/strict";
import { analyzeStress } from "../src/stress.js";
import { analyzeRosette } from "../src/rosette.js";

function close(actual, expected, epsilon = 0.01) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `Expected ${expected}, got ${actual}`);
}

const s1 = analyzeStress(80, 20, 40, 45);
close(s1.sigma1, 100); close(s1.sigma2, 0);
close(s1.thetaP1 * 180 / Math.PI, 26.565);
close(s1.sxPrime, 90); close(s1.syPrime, 10); close(s1.txyPrime, -30);
assert.ok(s1.invariantError < 1e-10);

const s2 = analyzeStress(-60, 20, -30, 135);
close(s2.sigma1, 30); close(s2.sigma2, -70);
close(s2.sxPrime, 10); close(s2.syPrime, -50); close(s2.txyPrime, -40);
close(s2.thetaP1 * 180 / Math.PI, -71.565);

const s3 = analyzeStress(50, 50, 0, 30);
close(s3.radius, 0); close(s3.sigma1, 50); close(s3.sigma2, 50);

const r1 = analyzeRosette("rectangular", 400, 500, -200, 200, 0.25);
close(r1.gamma, 800); close(r1.epsilon1, 600); close(r1.epsilon2, -400);
close(r1.sigma1, 106.67); close(r1.sigma2, -53.33);

const d1 = analyzeRosette("delta", 300, 300, -300, 200, 0.25);
close(d1.gamma, 692.8203); close(d1.epsilon1, 500); close(d1.epsilon2, -300);
close(d1.sigma1, 90.67); close(d1.sigma2, -37.33);

assert.throws(() => analyzeRosette("delta", 300, 300, -300, 0, 0.25));
assert.throws(() => analyzeRosette("delta", 300, 300, -300, 200, 0.5));

console.log("All EMT 5203 math validation cases passed.");
