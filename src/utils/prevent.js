/**
 * PREVENT-ASCVD base equations: 10-year and 30-year risk of heart attack or stroke.
 *
 * Source: Khan SS, et al. Circulation 2024;149:430-449 (Supplemental Table S12).
 * https://doi.org/10.1161/CIRCULATIONAHA.123.067626
 * Coefficients cross-checked against the independent R package preventr 0.12.2.
 * The AHA's October 2026 correction changes only the HbA1c versions, not these.
 */
const COEFFICIENTS = {
  female: {
    tenYear: {
      age: 0.719883, ageSquared: 0, nonHDL: 0.1176967, hdl: -0.151185,
      sbpBelow110: -0.0835358, sbpFrom110: 0.3592852, diabetes: 0.8348585, smoking: 0.4831078,
      egfrBelow60: 0.4864619, egfrFrom60: 0.0397779, bpMeds: 0.2265309, statin: -0.0592374,
      treatedSBP: -0.0395762, treatedNonHDL: 0.0844423, ageNonHDL: -0.0567839, ageHDL: 0.0325692,
      ageSBP: -0.1035985, ageDiabetes: -0.2417542, ageSmoking: -0.0791142, ageEGFR: -0.1671492,
      constant: -3.819975,
    },
    thirtyYear: {
      age: 0.4669202, ageSquared: -0.0893118, nonHDL: 0.1256901, hdl: -0.1542255,
      sbpBelow110: -0.0018093, sbpFrom110: 0.322949, diabetes: 0.6296707, smoking: 0.268292,
      egfrBelow60: 0.100106, egfrFrom60: 0.0499663, bpMeds: 0.1875292, statin: 0.0152476,
      treatedSBP: -0.0276123, treatedNonHDL: 0.0736147, ageNonHDL: -0.0521962, ageHDL: 0.0316918,
      ageSBP: -0.1046101, ageDiabetes: -0.2727793, ageSmoking: -0.1530907, ageEGFR: -0.1299149,
      constant: -1.974074,
    },
  },
  male: {
    tenYear: {
      age: 0.7099847, ageSquared: 0, nonHDL: 0.1658663, hdl: -0.1144285,
      sbpBelow110: -0.2837212, sbpFrom110: 0.3239977, diabetes: 0.7189597, smoking: 0.3956973,
      egfrBelow60: 0.3690075, egfrFrom60: 0.0203619, bpMeds: 0.2036522, statin: -0.0865581,
      treatedSBP: -0.0322916, treatedNonHDL: 0.114563, ageNonHDL: -0.0300005, ageHDL: 0.0232747,
      ageSBP: -0.0927024, ageDiabetes: -0.2018525, ageSmoking: -0.0970527, ageEGFR: -0.1217081,
      constant: -3.500655,
    },
    thirtyYear: {
      age: 0.3994099, ageSquared: -0.0937484, nonHDL: 0.1744643, hdl: -0.120203,
      sbpBelow110: -0.0665117, sbpFrom110: 0.2753037, diabetes: 0.4790257, smoking: 0.1782635,
      egfrBelow60: -0.0218789, egfrFrom60: 0.0602553, bpMeds: 0.1421182, statin: 0.0135996,
      treatedSBP: -0.0218265, treatedNonHDL: 0.1013148, ageNonHDL: -0.0312619, ageHDL: 0.020673,
      ageSBP: -0.0920935, ageDiabetes: -0.2159947, ageSmoking: -0.1548811, ageEGFR: -0.0712547,
      constant: -1.736444,
    },
  },
};

const MG_DL_TO_MMOL_L = 0.02586;

function preventRisk(params, horizon) {
  const c = COEFFICIENTS[params.sex][horizon];

  // The equations measure each factor as a distance from a reference value.
  const age         = (params.age - 55) / 10;
  const nonHDL      = (params.totalCholesterol - params.hdlCholesterol) * MG_DL_TO_MMOL_L - 3.5;
  const hdl         = (params.hdlCholesterol * MG_DL_TO_MMOL_L - 1.3) / 0.3;
  const sbpBelow110 = (Math.min(params.systolicBP, 110) - 110) / 20;
  const sbpFrom110  = (Math.max(params.systolicBP, 110) - 130) / 20;
  const egfrBelow60 = (Math.min(params.egfr, 60) - 60) / -15;
  const egfrFrom60  = (Math.max(params.egfr, 60) - 90) / -15;
  const diabetes    = params.diabetic ? 1 : 0;
  const smoking     = params.smoker ? 1 : 0;
  const bpMeds      = params.onBPMeds ? 1 : 0;
  const statin      = params.onStatin ? 1 : 0;

  const logOdds =
    c.constant +
    c.age * age +
    c.ageSquared * age * age +
    c.nonHDL * nonHDL +
    c.hdl * hdl +
    c.sbpBelow110 * sbpBelow110 +
    c.sbpFrom110 * sbpFrom110 +
    c.diabetes * diabetes +
    c.smoking * smoking +
    c.egfrBelow60 * egfrBelow60 +
    c.egfrFrom60 * egfrFrom60 +
    c.bpMeds * bpMeds +
    c.statin * statin +
    c.treatedSBP * bpMeds * sbpFrom110 +
    c.treatedNonHDL * statin * nonHDL +
    c.ageNonHDL * age * nonHDL +
    c.ageHDL * age * hdl +
    c.ageSBP * age * sbpFrom110 +
    c.ageDiabetes * age * diabetes +
    c.ageSmoking * age * smoking +
    c.ageEGFR * age * egfrBelow60;

  return 100 / (1 + Math.exp(-logOdds));
}

/** 10-year ASCVD risk as a percentage (not rounded). Valid for ages 30-79. */
export function tenYearRisk(params) {
  return preventRisk(params, 'tenYear');
}

/** 30-year ASCVD risk as a percentage (not rounded), or null outside ages 30-59. */
export function thirtyYearRisk(params) {
  return params.age >= 30 && params.age <= 59 ? preventRisk(params, 'thirtyYear') : null;
}
