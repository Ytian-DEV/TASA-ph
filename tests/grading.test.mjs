import test from "node:test";
import assert from "node:assert/strict";
import { evaluateBoardAttempt } from "../src/lib/exam/grading.ts";

test("RA 12215: 75.00% GWA with all subjects >= 50.00% yields PASSED", () => {
  const result = evaluateBoardAttempt(
    [
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
    ],
    75.0,
    50.0
  );

  assert.equal(result.computedGwa, 75.0);
  assert.equal(result.lowestSubjectScore, 75.0);
  assert.equal(result.verdict, "PASSED");
});

test("RA 12215: 75.00% GWA with exact 50.00% lowest subject yields PASSED", () => {
  const result = evaluateBoardAttempt(
    [
      { scorePercentage: 100, weightPercentage: 16.67 },
      { scorePercentage: 50, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
      { scorePercentage: 75, weightPercentage: 16.67 },
    ],
    75.0,
    50.0
  );

  assert.equal(result.computedGwa, 75.0);
  assert.equal(result.lowestSubjectScore, 50.0);
  assert.equal(result.verdict, "PASSED");
});

test("RA 12215: 75.00%+ GWA with one 49.00% subject (< 50% floor) yields CONDITIONAL", () => {
  const result = evaluateBoardAttempt(
    [
      { scorePercentage: 85, weightPercentage: 16.67 },
      { scorePercentage: 80, weightPercentage: 16.67 },
      { scorePercentage: 80, weightPercentage: 16.67 },
      { scorePercentage: 80, weightPercentage: 16.67 },
      { scorePercentage: 76, weightPercentage: 16.67 },
      { scorePercentage: 49, weightPercentage: 16.67 },
    ],
    75.0,
    50.0
  );

  assert.equal(result.computedGwa, 75.0);
  assert.equal(result.lowestSubjectScore, 49.0);
  assert.equal(result.verdict, "CONDITIONAL");
});

test("RA 12215: 74.99% GWA even when all subjects >= 60% yields FAILED", () => {
  const result = evaluateBoardAttempt(
    [
      { scorePercentage: 74.99, weightPercentage: 16.67 },
      { scorePercentage: 74.99, weightPercentage: 16.67 },
      { scorePercentage: 74.99, weightPercentage: 16.67 },
      { scorePercentage: 74.99, weightPercentage: 16.67 },
      { scorePercentage: 74.99, weightPercentage: 16.67 },
      { scorePercentage: 74.99, weightPercentage: 16.67 },
    ],
    75.0,
    50.0
  );

  assert.equal(result.computedGwa, 74.99);
  assert.equal(result.lowestSubjectScore, 74.99);
  assert.equal(result.verdict, "FAILED");
});

test("Universal PRC Engine: uneven subject weights (e.g. 20/40/40) compute weighted GWA accurately", () => {
  const result = evaluateBoardAttempt(
    [
      { scorePercentage: 80, weightPercentage: 20 },
      { scorePercentage: 70, weightPercentage: 40 },
      { scorePercentage: 80, weightPercentage: 40 },
    ],
    75.0,
    50.0
  );

  // 80*0.2 + 70*0.4 + 80*0.4 = 16 + 28 + 32 = 76.00
  assert.equal(result.computedGwa, 76.0);
  assert.equal(result.lowestSubjectScore, 70.0);
  assert.equal(result.verdict, "PASSED");
});

test("Empty sessions array returns FAILED safely", () => {
  const result = evaluateBoardAttempt([], 75.0, 50.0);
  assert.equal(result.computedGwa, 0);
  assert.equal(result.lowestSubjectScore, 0);
  assert.equal(result.verdict, "FAILED");
});
