/**
 * Risk categories, input checks and prevention advice built on PREVENT-ASCVD.
 *
 * Lipid advice follows the 2026 ACC/AHA dyslipidemia guideline
 * (https://doi.org/10.1161/CIR.0000000000001423). The equations are in prevent.js.
 */
import { tenYearRisk, thirtyYearRisk } from './prevent.js';

const LIPID_GUIDELINE = '2026 ACC/AHA Dyslipidemia Guideline';

/** LDL-C at or above this is treated directly, without a risk score. */
export const SEVERE_LDL = 190;

const round1 = (value) => +value.toFixed(1);

/** Risk percentages to one decimal place, as shown on screen and used for categories. */
export function calculateRisks(params) {
  const thirty = thirtyYearRisk(params);
  return {
    tenYear: round1(tenYearRisk(params)),
    thirtyYear: thirty === null ? null : round1(thirty),
  };
}

/**
 * Classify 10-year PREVENT-ASCVD risk (2026 ACC/AHA categories).
 *   Low: < 3%   Borderline: 3 to < 5%   Intermediate: 5 to < 10%   High: >= 10%
 */
export function classifyRisk(riskPercent) {
  if (riskPercent < 3) {
    return {
      category: 'Low',
      color: '#27ae60',
      bgColor: '#eafaf1',
      borderColor: '#2ecc71',
      description: 'Less than 3% chance of a heart attack or stroke over the next 10 years.',
    };
  } else if (riskPercent < 5) {
    return {
      category: 'Borderline',
      color: '#d4ac0d',
      bgColor: '#fef9e7',
      borderColor: '#f39c12',
      description: '3% to under 5% chance of a heart attack or stroke over the next 10 years.',
    };
  } else if (riskPercent < 10) {
    return {
      category: 'Intermediate',
      color: '#e67e22',
      bgColor: '#fef0e7',
      borderColor: '#e67e22',
      description: '5% to under 10% chance of a heart attack or stroke over the next 10 years.',
    };
  }
  return {
    category: 'High',
    color: '#c0392b',
    bgColor: '#fdedec',
    borderColor: '#e74c3c',
    description: '10% or higher chance of a heart attack or stroke over the next 10 years.',
  };
}

/**
 * How much higher the estimate is than for the same person with each factor at a
 * reference level (TC 170, HDL 55, SBP 110 untreated, eGFR 90, non-smoker, no diabetes).
 * This compares people; it does not predict the effect of treatment.
 */
export function calculateRiskFactorContributions(params) {
  const base = tenYearRisk(params);
  const excess = (overrides) => round1(base - tenYearRisk({ ...params, ...overrides }));

  return {
    smoking:       params.smoker ? excess({ smoker: false }) : 0,
    diabetes:      params.diabetic ? excess({ diabetic: false }) : 0,
    cholesterol:   params.totalCholesterol > 170 ? excess({ totalCholesterol: 170 }) : 0,
    hdl:           params.hdlCholesterol < 55 ? excess({ hdlCholesterol: 55 }) : 0,
    bloodPressure: params.systolicBP > 110 || params.onBPMeds
      ? excess({ systolicBP: 110, onBPMeds: false }) : 0,
    kidney:        params.egfr < 90 ? excess({ egfr: 90 }) : 0,
    optimal: round1(tenYearRisk({
      ...params,
      totalCholesterol: 170,
      hdlCholesterol: 55,
      systolicBP: 110,
      egfr: 90,
      onBPMeds: false,
      onStatin: false,
      smoker: false,
      diabetic: false,
    })),
    base: round1(base),
  };
}

/**
 * Check the inputs. Returns one message per invalid field, keyed by field name.
 *
 * With LDL-C >= 190 mg/dL no score is calculated, so only age and LDL-C are checked.
 */
export function validateParams(params) {
  const errors = {};
  const checkRange = (field, label, min, max, unit) => {
    const value = params[field];
    if (!(value >= min && value <= max)) {
      errors[field] = `${label} must be between ${min} and ${max} ${unit}.`;
    }
  };

  checkRange('age', 'Age', 30, 79, 'years');
  checkRange('ldlCholesterol', 'LDL cholesterol', 10, 600, 'mg/dL');

  if (!(params.ldlCholesterol >= SEVERE_LDL)) {
    checkRange('totalCholesterol', 'Total cholesterol', 130, 320, 'mg/dL');
    checkRange('hdlCholesterol', 'HDL cholesterol', 20, 100, 'mg/dL');
    checkRange('systolicBP', 'Systolic BP', 90, 200, 'mmHg');
    checkRange('egfr', 'eGFR', 15, 140, 'mL/min/1.73 m²');
    if (!params.sex) {
      errors.sex = 'Biological sex is required.';
    }
    if (!errors.ldlCholesterol && !errors.totalCholesterol
        && params.ldlCholesterol >= params.totalCholesterol) {
      errors.ldlCholesterol = 'LDL cholesterol must be lower than total cholesterol.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Meaning of a coronary calcium score under the 2026 guideline. */
export function describeCAC(cac) {
  if (cac < 1) {
    return {
      level: 'none',
      status: 'CAC = 0',
      implication:
        'No calcified plaque found. If the statin decision is uncertain, deferring therapy and ' +
        'rechecking later may be reasonable. This is less reassuring in smokers, people with ' +
        'diabetes, or those with a strong family history.',
    };
  } else if (cac < 100) {
    return {
      level: 'mild',
      status: 'CAC 1–99 (Mild)',
      implication:
        'Moderate-intensity statin is reasonable. Goals: LDL-C <100 and non-HDL-C <130 mg/dL ' +
        '(Class 2a). At or above the 75th percentile for age, sex and race, use the goals for ' +
        'CAC 100–299 instead.',
    };
  } else if (cac < 300) {
    return {
      level: 'significant',
      status: 'CAC 100–299 (Moderate)',
      implication:
        'LDL-C-lowering therapy is recommended. Goals: ≥50% LDL-C reduction, LDL-C <70 and ' +
        'non-HDL-C <100 mg/dL (Class 1).',
    };
  } else if (cac < 1000) {
    return {
      level: 'significant',
      status: 'CAC 300–999 (Severe)',
      implication:
        'LDL-C-lowering therapy is recommended. Goals: ≥50% LDL-C reduction, LDL-C <70 and ' +
        'non-HDL-C <100 mg/dL (Class 1). An optional goal of LDL-C <55 and non-HDL-C <85 mg/dL ' +
        'is reasonable (Class 2a).',
    };
  }
  return {
    level: 'significant',
    status: 'CAC ≥1,000 (Extensive)',
    implication:
      'LDL-C-lowering therapy is recommended. Goals: ≥50% LDL-C reduction, LDL-C <55 and ' +
      'non-HDL-C <85 mg/dL (Class 1).',
  };
}

/**
 * Choose the one lipid recommendation that applies. The order matters: findings that
 * settle treatment by themselves come before the 10-year risk category.
 */
function lipidRecommendation(params, risks) {
  const { age, ldlCholesterol, diabetic, egfr, cac } = params;
  let note = '';
  let plainNote = '';
  if (params.onStatin) {
    plainNote = ' You already take a statin, so keep taking it and ask whether your dose is right.';
    note = ' Already on a statin: compare the current dose and LDL-C with these goals.';
  } else if (ldlCholesterol < 70) {
    plainNote = ' Your LDL cholesterol is already low, so medicine may matter less for you.';
    note = ' LDL-C is already below 70 mg/dL. The guideline\'s risk-based statin advice covers ' +
      'LDL-C 70–189 mg/dL, so individualize.';
  }
  const rec = (priority, title, plain, body, strength) => ({
    category: 'Lipid-Lowering Therapy',
    priority,
    icon: 'medical-bag',
    title,
    plain: plain + plainNote,
    body: body + note,
    evidence: `${LIPID_GUIDELINE} (${strength})`,
  });

  if (ldlCholesterol >= SEVERE_LDL) {
    return rec('high', 'Severe Hypercholesterolemia: Maximally Tolerated Statin',
      'Your LDL ("bad") cholesterol is very high. This usually needs medicine and sometimes runs in ' +
      'families. See a doctor soon to discuss treatment and testing.',
      'Exclude secondary causes and assess for familial hypercholesterolemia. Start a maximally ' +
      'tolerated statin and add therapy as needed. Goal: LDL-C <100 mg/dL, or <70 mg/dL with ' +
      'familial hypercholesterolemia and coronary calcium.',
      'Class 1');
  }

  const cacInfo = cac == null ? null : describeCAC(cac);
  if (cacInfo && cacInfo.level === 'significant') {
    return rec('high', 'LDL-C Lowering for Coronary Calcium',
      'Your calcium score shows plaque in the heart arteries. Ask your doctor about medicine to ' +
      'lower your cholesterol.',
      cacInfo.implication, 'Class 1');
  }

  if (age > 75) {
    return rec('medium', 'Statin Therapy After Age 75: Shared Decision',
      'After age 75, the benefit of starting a statin depends on your overall health and what ' +
      'matters to you. Talk it over with your doctor.',
      'Moderate-intensity statin may be reasonable when life expectancy is at least 2.5 years, ' +
      'after discussing benefits, frailty, other conditions and preferences. If uncertain, CAC ' +
      'can identify people unlikely to benefit.',
      diabetic ? 'Class 2b with diabetes' : 'Class 2a');
  }

  const category = classifyRisk(risks.tenYear).category;

  if (category === 'High') {
    return rec('high', 'High-Intensity Statin Therapy',
      'Your risk is high. Ask your doctor about a high-intensity statin, a medicine that ' +
      'lowers cholesterol and helps prevent heart attack and stroke.',
      'High-intensity statin (rosuvastatin 20–40 mg or atorvastatin 40–80 mg). Goals: ≥50% ' +
      'LDL-C reduction, LDL-C <70 and non-HDL-C <100 mg/dL.',
      'Class 1 for the statin; Class 2a for the goals');
  }

  if (diabetic && age >= 40) {
    return rec('high', 'Diabetes: At Least Moderate-Intensity Statin',
      'Diabetes raises the risk of heart attack and stroke. Most people aged 40 to 75 with ' +
      'diabetes benefit from a statin. Ask your doctor whether it is right for you.',
      'Moderate-intensity statin is recommended at ages 40–75 whatever the risk score. Goal: ' +
      'LDL-C <100 mg/dL. With multiple ASCVD risk factors, a high-intensity statin with a goal ' +
      'of LDL-C <70 mg/dL is reasonable (Class 2a).',
      'Class 1');
  }

  if (category === 'Intermediate') {
    return rec('high', 'At Least Moderate-Intensity Statin',
      'Your risk is high enough that a statin, a medicine that lowers cholesterol, is usually ' +
      'recommended. Ask your doctor whether it is right for you.',
      'Moderate-intensity statin (atorvastatin 10–20 mg, rosuvastatin 5–10 mg) or stronger. ' +
      'Goals: ≥30–49% LDL-C reduction, LDL-C <100 and non-HDL-C <130 mg/dL. If uncertain, a ' +
      'CAC score can help decide.',
      'Class 1 for the statin; Class 2a for the goals');
  }

  if (egfr < 60 && age >= 40) {
    return rec('high', 'Chronic Kidney Disease: Statin Therapy',
      'Your kidney result is below the usual range, which can raise heart risk. Ask your doctor ' +
      'to confirm it and to discuss whether a statin would help.',
      'If reduced kidney function is confirmed as stage 3 CKD (eGFR 30–59 for 3 months or ' +
      'more), a statin is indicated at ages 40–75 whatever the risk score. For eGFR below 30, ' +
      'individualize with nephrology input.',
      'Class 1 for stage 3 CKD');
  }

  if (category === 'Borderline') {
    return rec('medium', 'Moderate-Intensity Statin: Shared Decision',
      'Your risk is slightly raised. A statin may help some people at this level. Ask your doctor ' +
      'about your family history and whether more tests would help you decide.',
      'Moderate-intensity statin is reasonable after reviewing risk enhancers and preferences. ' +
      'Goals: ≥30–49% LDL-C reduction, LDL-C <100 and non-HDL-C <130 mg/dL. If uncertain, a ' +
      'CAC score can help decide.',
      'Class 2a');
  }

  // The LDL-C rule has no upper age limit of its own (after 75, the advice above applies).
  // The 30-year rule only applies at ages 30-59, where a 30-year score exists.
  const highLDL = ldlCholesterol >= 160;
  if (highLDL || risks.thirtyYear >= 10) {
    const reasons = [];
    if (highLDL) reasons.push('LDL-C is 160–189 mg/dL');
    if (risks.thirtyYear >= 10) reasons.push('30-year risk is 10% or higher');
    return rec('medium', 'Consider a Moderate-Intensity Statin',
      highLDL
        ? 'Your risk over the next 10 years is low, but your LDL ("bad") cholesterol is high. Ask ' +
          'your doctor whether a statin makes sense for you.'
        : 'Your risk over the next 10 years is low, but your long-term risk may be higher. Ask your ' +
          'doctor whether starting a statin early makes sense for you.',
      `10-year risk is low, but ${reasons.join(' and ')}. Moderate-intensity statin is ` +
      'reasonable to reduce long-term exposure, after a benefit-risk discussion.',
      'Class 2a');
  }

  return rec('low', 'Healthy Lifestyle First',
      'Your risk over the next 10 years is low. Healthy eating, regular activity and not smoking ' +
      'help keep it that way.',
    'Diet, activity, weight and not smoking are the focus. Reassess risk periodically.' +
    (diabetic ? ' With long-standing diabetes at ages 20–39, a statin may be considered (Class 2b).' : ''),
    'Class 1 for lifestyle counseling');
}

/**
 * Generate the prevention plan.
 *
 * @param {object} params - Clinical parameters
 * @param {object|null} risks - From calculateRisks; null when LDL-C >= 190 mg/dL
 * @param {object|null} contributions - From calculateRiskFactorContributions
 */
export function generateRecommendations(params, risks, contributions) {
  const elevated = !risks || risks.tenYear >= 5;
  const recs = [lipidRecommendation(params, risks)];

  // Blood pressure
  if (params.systolicBP >= 130 || params.onBPMeds) {
    recs.push({
      category: 'Blood Pressure Control',
      priority: params.systolicBP >= 160 ? 'high' : 'medium',
      icon: 'heart-pulse',
      title: 'Blood Pressure Optimization',
      plain:
        'The blood pressure goal for most adults is below 130/80. Review your readings with your ' +
        `doctor${params.onBPMeds ? ', and keep taking your medicine' : ''}.`,
      body:
        'Target BP <130/80 mmHg for most adults. For BP 130–139/80–89 mmHg, the 2025 guideline ' +
        'uses a PREVENT total CVD risk of 7.5% or higher to guide medication. Total CVD includes ' +
        'heart failure, so it is a different score from the ASCVD risk shown here. ' +
        'SPRINT (2015) found 25% fewer major cardiovascular events with intensive control ' +
        '(SBP <120 vs. <140 mmHg) in high-risk adults without diabetes.',
      evidence: '2025 AHA/ACC High Blood Pressure Guideline; SPRINT (NEJM 2015; 373:2103-2116)',
    });
  }

  // Smoking cessation
  if (params.smoker) {
    recs.push({
      category: 'Smoking Cessation',
      priority: 'high',
      icon: 'smoking-off',
      title: 'Smoking Cessation — Highest Priority Intervention',
      plain:
        'Quitting smoking is the best single step for your heart. Your doctor can offer medicine ' +
        'and support that make quitting easier.',
      body:
        'Smoking cessation is the single most effective preventive intervention available. ' +
        (contributions
          ? `Smoking accounts for about ${contributions.smoking} percentage points of this estimate. `
          : '') +
        'Combining varenicline with counseling improves quit rates.',
      evidence: 'Cochrane Review 2016; ACC/AHA 2019 Primary Prevention Guideline',
    });
  }

  // Diet (PREDIMED)
  recs.push({
    category: 'Dietary Modification',
    priority: elevated ? 'high' : 'medium',
    icon: 'food-apple',
    title: 'Mediterranean Diet',
    plain:
      'Eat more vegetables, beans, fish, nuts, whole grains and olive oil. Eat less red meat, ' +
      'processed food and sugar.',
    body:
      'The PREDIMED trial (republished 2018, N=7,447) found fewer major cardiovascular events ' +
      'in high-risk adults on a Mediterranean diet with extra-virgin olive oil (HR 0.69) or ' +
      'nuts (HR 0.72) than on a control diet. ' +
      'Emphasize: olive oil, nuts, fish, legumes, vegetables, whole grains. ' +
      'Reduce: red meat, processed foods, refined carbohydrates.',
    evidence: 'PREDIMED (NEJM 2018; doi:10.1056/NEJMoa1800389), replacing the retracted 2013 report',
  });

  // Diabetes-specific (EMPA-REG)
  if (params.diabetic) {
    recs.push({
      category: 'Diabetes Management',
      priority: 'high',
      icon: 'water',
      title: 'SGLT-2 Inhibitor or GLP-1 RA for CV Protection',
      plain:
        'Some diabetes medicines also protect the heart. Ask your doctor whether one of them suits you.',
      body:
        'The EMPA-REG OUTCOME trial (2015, N=7,020) showed empagliflozin (SGLT-2i) reduced ' +
        '3-point MACE by 14% (HR 0.86, 95% CI 0.74–0.99) and CV death by 38% in T2DM with ' +
        'established CVD. GLP-1 receptor agonists (liraglutide, semaglutide) also demonstrated ' +
        'CV benefit. For T2DM with high CVD risk, SGLT-2i or GLP-1 RA preferred regardless of ' +
        'HbA1c or metformin use (ADA Standards of Care 2024).',
      evidence: 'EMPA-REG OUTCOME (NEJM 2015; 373:2117-2128); ADA Standards 2024',
    });
  }

  // Obesity/GLP-1 (SELECT trial)
  if (params.bmi && params.bmi >= 27) {
    recs.push({
      category: 'Weight Management',
      priority: elevated ? 'high' : 'medium',
      icon: 'run',
      title: 'Weight Reduction — Consider GLP-1 RA',
      plain:
        'Losing weight can lower blood pressure, cholesterol and blood sugar. Ask your doctor which ' +
        'options, including medicines, might suit you.',
      body:
        'The SELECT trial (2023, N=17,604) demonstrated semaglutide 2.4 mg weekly reduced ' +
        'major adverse CV events by 20% (HR 0.80, 95% CI 0.72–0.90) in adults with obesity ' +
        '(BMI ≥27) and established CVD but without diabetes. Weight loss of ≥10% improves ' +
        'lipids, BP, glycemia, and systemic inflammation.',
      evidence: 'SELECT Trial (NEJM 2023; 389:2221-2232)',
    });
  } else {
    recs.push({
      category: 'Physical Activity',
      priority: 'medium',
      icon: 'run',
      title: 'Regular Aerobic Exercise',
      plain:
        'Aim for 150 minutes a week of activity such as brisk walking. If you have symptoms or a ' +
        'health condition, ask your doctor before starting something hard.',
      body:
        'Achieve ≥150 min/week moderate-intensity aerobic activity (brisk walking, cycling, ' +
        'swimming) or ≥75 min/week vigorous-intensity activity. Reduces SBP by 5–8 mmHg, ' +
        'increases HDL-C by 3–6 mg/dL, and lowers 10-year CVD risk by ~15–20% independently. ' +
        'Add 2 sessions/week resistance training.',
      evidence: 'ACC/AHA 2019 Primary Prevention Guideline (Class I, Level B-NR)',
    });
  }

  // Risk enhancers and tests that refine the estimate
  recs.push({
    category: 'Advanced Risk Assessment',
    priority: params.lpa == null ? 'medium' : 'low',
    icon: 'test-tube',
    title: 'Risk Enhancers and Further Tests',
    plain:
      'Tell your doctor if a parent, brother or sister had early heart disease. Ask about a ' +
      'one-time Lp(a) blood test, and whether a heart calcium scan would help.',
    body:
      '• Lp(a): measure at least once in every adult (Class 1). ≥125 nmol/L (≥50 mg/dL) is a risk enhancer\n' +
      '• hs-CRP ≥2.0 mg/L on more than one occasion is a risk enhancer\n' +
      '• Family history of early ASCVD, higher-risk ancestry (such as South Asian or Filipino), ' +
      'inflammatory disease and reproductive risk markers also raise risk\n' +
      '• CAC score: consider when a borderline or intermediate treatment decision is uncertain',
    evidence: LIPID_GUIDELINE,
  });

  return recs;
}
