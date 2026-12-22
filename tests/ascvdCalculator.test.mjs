import test from 'node:test';
import assert from 'node:assert/strict';
import { tenYearRisk, thirtyYearRisk } from '../src/utils/prevent.js';
import {
  calculateRisks, calculateRiskFactorContributions, classifyRisk, describeCAC,
  generateRecommendations, validateParams,
} from '../src/utils/ascvdCalculator.js';

const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

// Worked example in Khan et al., Circulation 2024 (10.1161/CIRCULATIONAHA.123.067626).
const paperWoman = {
  age: 50, sex: 'female', totalCholesterol: 240, hdlCholesterol: 55, ldlCholesterol: 150,
  systolicBP: 160, onBPMeds: true, onStatin: false, smoker: false, diabetic: false, egfr: 90,
};
// Test case in the independent R package preventr 0.12.2.
const preventrCase = { ...paperWoman, totalCholesterol: 200, hdlCholesterol: 45, diabetic: true };

test('matches the examples in the PREVENT paper', () => {
  near(tenYearRisk(paperWoman), 3.6, 0.05);
  near(tenYearRisk({ ...paperWoman, smoker: true }), 6.0, 0.05);
  near(thirtyYearRisk(paperWoman), 20, 0.5);
  near(thirtyYearRisk({ ...paperWoman, smoker: true }), 26, 0.5);
});

test('matches the preventr test cases for both sexes', () => {
  near(tenYearRisk(preventrCase), 9.2, 0.05);
  near(thirtyYearRisk(preventrCase), 35.4, 0.05);
  near(tenYearRisk({ ...preventrCase, sex: 'male' }), 10.2, 0.05);
  near(thirtyYearRisk({ ...preventrCase, sex: 'male' }), 34.9, 0.05);
});

test('30-year risk is given only at ages 30-59', () => {
  assert.equal(thirtyYearRisk({ ...paperWoman, age: 60 }), null);
  assert.notEqual(thirtyYearRisk({ ...paperWoman, age: 59 }), null);
});

test('risk categories change at 3, 5 and 10 percent', () => {
  const names = [2.9, 3, 4.9, 5, 9.9, 10].map((risk) => classifyRisk(risk).category);
  assert.deepEqual(names,
    ['Low', 'Borderline', 'Borderline', 'Intermediate', 'Intermediate', 'High']);
});

const lipidAdvice = (overrides, risks) => {
  const params = { ...paperWoman, ...overrides };
  return generateRecommendations(params, risks === undefined ? calculateRisks(params) : risks,
    calculateRiskFactorContributions(params))[0];
};
const scores = (tenYear, thirtyYear = null) => ({ tenYear, thirtyYear });

test('lipid advice follows the risk category', () => {
  assert.match(lipidAdvice({ ldlCholesterol: 120 }, scores(2, 5)).title, /Lifestyle/);
  assert.match(lipidAdvice({ ldlCholesterol: 165 }, scores(2, 5)).body, /LDL-C is 160–189/);
  assert.match(lipidAdvice({ ldlCholesterol: 120 }, scores(2, 10)).body, /30-year risk is 10%/);
  assert.match(lipidAdvice({ age: 65 }, scores(2)).title, /Lifestyle/);
  assert.match(lipidAdvice({}, scores(4)).title, /Shared Decision/);
  assert.match(lipidAdvice({}, scores(7)).title, /At Least Moderate/);
  assert.match(lipidAdvice({}, scores(12)).title, /High-Intensity/);
});

test('the low-risk LDL-C 160-189 rule has no upper age limit before 75', () => {
  for (const age of [30, 59, 60, 75]) {
    assert.match(lipidAdvice({ age, ldlCholesterol: 160 }, scores(2, null)).body, /LDL-C is 160–189/);
    assert.match(lipidAdvice({ age, ldlCholesterol: 159 }, scores(2, null)).title, /Lifestyle/);
  }
  assert.match(lipidAdvice({ age: 76, ldlCholesterol: 165 }, scores(2, null)).title, /After Age 75/);
});

test('findings that settle treatment override the risk category', () => {
  const low = scores(1, 5);
  assert.match(lipidAdvice({ diabetic: true }, low).title, /Diabetes/);
  assert.match(lipidAdvice({ diabetic: true, age: 35 }, low).title, /Lifestyle/);
  assert.match(lipidAdvice({ egfr: 45 }, low).title, /Kidney/);
  assert.match(lipidAdvice({ cac: 100 }, low).title, /Coronary Calcium/);
  assert.doesNotMatch(lipidAdvice({ cac: 0 }, scores(12)).title, /Coronary Calcium/);
  assert.match(lipidAdvice({ age: 76 }, scores(15)).title, /After Age 75/);
  assert.match(lipidAdvice({ ldlCholesterol: 190 }, null).title, /Severe/);
});

test('calcium score bands', () => {
  const bands = [0, 1, 99, 100, 299, 300, 999, 1000].map((cac) => describeCAC(cac).status);
  assert.deepEqual(bands, [
    'CAC = 0', 'CAC 1–99 (Mild)', 'CAC 1–99 (Mild)', 'CAC 100–299 (Moderate)',
    'CAC 100–299 (Moderate)', 'CAC 300–999 (Severe)', 'CAC 300–999 (Severe)',
    'CAC ≥1,000 (Extensive)',
  ]);
});

test('aspirin is not recommended from the PREVENT score', () => {
  const recs = generateRecommendations(paperWoman, scores(15), { smoking: 0 });
  assert.ok(!recs.some((rec) => /aspirin/i.test(rec.title + rec.body)));
});

test('input checks', () => {
  assert.equal(validateParams(paperWoman).valid, true);
  assert.deepEqual(Object.keys(validateParams({ ...paperWoman, age: 29, egfr: null }).errors),
    ['age', 'egfr']);
  assert.ok(validateParams({ ...paperWoman, ldlCholesterol: 100, totalCholesterol: null }).errors.totalCholesterol);
  assert.ok(validateParams({ ...paperWoman, ldlCholesterol: 180, totalCholesterol: 170 }).errors.ldlCholesterol);
  // Severe LDL-C needs no other values, and total cholesterol may be above the formula's range.
  assert.equal(validateParams({ age: 45, ldlCholesterol: 260, totalCholesterol: 350 }).valid, true);
});

test('risk factor contributions are zero at reference levels', () => {
  const c = calculateRiskFactorContributions({
    ...paperWoman, totalCholesterol: 170, hdlCholesterol: 55, systolicBP: 110, onBPMeds: false,
  });
  assert.equal(c.base, c.optimal);
  assert.equal(c.bloodPressure + c.cholesterol + c.hdl + c.kidney + c.smoking + c.diabetes, 0);
});

test('every recommendation has a plain-language explanation', () => {
  const cases = [
    { ldlCholesterol: 200 }, { cac: 400 }, { age: 77 }, { diabetic: true }, { egfr: 45 },
    { smoker: true, bmi: 30 }, { systolicBP: 110, onBPMeds: false },
  ];
  for (const overrides of cases) {
    const params = { ...paperWoman, ...overrides };
    const risks = params.ldlCholesterol >= 190 ? null : calculateRisks(params);
    for (const rec of generateRecommendations(params, risks, { smoking: 1 })) {
      assert.ok(rec.plain && rec.plain.length > 40, `${rec.title} has no plain text`);
      assert.match(rec.evidence, /\d/);
    }
  }
});

test('people already on a statin are told to keep taking it', () => {
  assert.match(lipidAdvice({ onStatin: true }, scores(7)).plain, /keep taking it/);
  assert.doesNotMatch(lipidAdvice({}, scores(7)).plain, /already take/);
});
