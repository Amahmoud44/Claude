import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
} from 'react-native';
import {
  FormSection,
  NumericInput,
  ToggleGroup,
  BooleanToggle,
  InfoCard,
  WebTestingNotice,
} from '../components/FormField';
import { validateParams, calculateRisks, calculateRiskFactorContributions,
  generateRecommendations, classifyRisk, SEVERE_LDL } from '../utils/ascvdCalculator';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW } from '../utils/theme';

const SEX_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
];

export default function InputScreen({ navigation }) {
  // Demographics
  const [age, setAge]   = useState('');
  const [sex, setSex]   = useState('');

  // Lipids
  const [totalCholesterol, setTotalCholesterol] = useState('');
  const [hdlCholesterol, setHdlCholesterol]     = useState('');
  const [ldlCholesterol, setLdlCholesterol]     = useState('');
  const [onStatin, setOnStatin]                 = useState(false);

  // Blood Pressure
  const [systolicBP, setSystolicBP]   = useState('');
  const [onBPMeds, setOnBPMeds]       = useState(false);

  // Medical History
  const [smoker, setSmoker]     = useState(false);
  const [diabetic, setDiabetic] = useState(false);
  const [egfr, setEgfr]         = useState('');

  // Advanced markers (optional)
  const [hsCRP, setHsCRP]   = useState('');
  const [lpa, setLpa]       = useState('');
  const [cac, setCac]       = useState('');
  const [bmi, setBmi]       = useState('');

  // Field errors
  const [errors, setErrors] = useState({});

  // Info modal
  const [infoVisible, setInfoVisible] = useState(false);

  // Blank or non-numeric text counts as "not entered".
  const getNumeric = (str) => {
    const value = parseFloat(str);
    return Number.isNaN(value) ? null : value;
  };

  const buildParams = useCallback(() => ({
    age:              getNumeric(age),
    sex,
    totalCholesterol: getNumeric(totalCholesterol),
    hdlCholesterol:   getNumeric(hdlCholesterol),
    ldlCholesterol:   getNumeric(ldlCholesterol),
    onStatin,
    systolicBP:       getNumeric(systolicBP),
    onBPMeds,
    smoker,
    diabetic,
    egfr:             getNumeric(egfr),
    hsCRP:            getNumeric(hsCRP),
    lpa:              getNumeric(lpa),
    cac:              getNumeric(cac),
    bmi:              getNumeric(bmi),
  }), [age, sex, totalCholesterol, hdlCholesterol, ldlCholesterol, onStatin,
       systolicBP, onBPMeds, smoker, diabetic, egfr, hsCRP, lpa, cac, bmi]);

  const fieldError = (field) => errors[field] || null;

  const handleCalculate = useCallback(() => {
    const params = buildParams();
    const { valid, errors: validationErrors } = validateParams(params);

    if (!valid) {
      setErrors(validationErrors);

      Alert.alert(
        'Missing or Invalid Data',
        Object.values(validationErrors).join('\n\n'),
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setErrors({});

    // At LDL-C 190 mg/dL or above, treatment is advised without a risk score.
    const scored          = params.ldlCholesterol < SEVERE_LDL;
    const risks           = scored ? calculateRisks(params) : null;
    const contributions   = scored ? calculateRiskFactorContributions(params) : null;
    const riskClass       = scored ? classifyRisk(risks.tenYear) : null;
    const recommendations = generateRecommendations(params, risks, contributions);

    navigation.navigate('Results', {
      params,
      risks,
      contributions,
      riskClass,
      recommendations,
    });
  }, [buildParams, navigation]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.infoButton}
          onPress={() => setInfoVisible(true)}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.infoButtonText}>ℹ</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ASCVD Risk Calculator</Text>
        <Text style={styles.headerSubtitle}>
          AHA PREVENT Equations — 2026 ACC/AHA Categories
        </Text>
      </View>

      {/* About Modal */}
      <Modal
        visible={infoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setInfoVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalAppName}>ASCVD Risk Calculator</Text>
            <View style={styles.modalDivider} />
            <Text style={styles.modalVersion}>Version 1.0</Text>
            <Text style={styles.modalAuthor}>
              Ahmed N Mahmoud MD, FACC
            </Text>
            <Text style={styles.modalYear}>© 2026</Text>
            <Text style={styles.modalCredit}>
              Developed with the aid of Claude Code
            </Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setInfoVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <WebTestingNotice />

        {/* Demographics */}
        <FormSection
          title="Demographics"
          subtitle="Required for the PREVENT calculation"
        >
          <NumericInput
            label="Age"
            value={age}
            onChangeText={setAge}
            unit="years"
            min={30}
            max={79}
            hint="30–79 yrs"
            error={fieldError('age')}
          />

          <ToggleGroup
            label="Biological Sex"
            options={SEX_OPTIONS}
            value={sex}
            onSelect={setSex}
          />
          {fieldError('sex') ? (
            <Text style={styles.fieldError}>{fieldError('sex')}</Text>
          ) : null}

          <InfoCard
            text="PREVENT does not use race. It estimates 10-year risk at ages 30–79 and also 30-year risk at ages 30–59."
          />
        </FormSection>

        {/* Lipid Panel */}
        <FormSection
          title="Cholesterol (Lipid Panel)"
          subtitle="From a blood test; fasting not required"
        >
          <NumericInput
            label="Total Cholesterol"
            value={totalCholesterol}
            onChangeText={setTotalCholesterol}
            unit="mg/dL"
            min={130}
            max={320}
            hint="130–320"
            error={fieldError('totalCholesterol')}
          />
          <NumericInput
            label="HDL Cholesterol"
            value={hdlCholesterol}
            onChangeText={setHdlCholesterol}
            unit="mg/dL"
            min={20}
            max={100}
            hint="20–100"
            error={fieldError('hdlCholesterol')}
          />
          <NumericInput
            label="LDL Cholesterol"
            value={ldlCholesterol}
            onChangeText={setLdlCholesterol}
            unit="mg/dL"
            hint="Often called bad cholesterol"
            error={fieldError('ldlCholesterol')}
          />
          <BooleanToggle
            label="Taking a Statin?"
            value={onStatin}
            onChange={setOnStatin}
            hint="Affects PREVENT calculation"
          />
          <InfoCard
            text="The formula uses total and HDL cholesterol. LDL-C is used for the advice. At 190 mg/dL or above, treatment is advised without a risk score."
          />
        </FormSection>

        {/* Blood Pressure */}
        <FormSection
          title="Blood Pressure"
          subtitle="Average of 2 or more readings"
        >
          <NumericInput
            label="Systolic (Top Number)"
            value={systolicBP}
            onChangeText={setSystolicBP}
            unit="mmHg"
            min={90}
            max={200}
            hint="90–200"
            error={fieldError('systolicBP')}
          />
          <BooleanToggle
            label="Taking Blood Pressure Medicine?"
            value={onBPMeds}
            onChange={setOnBPMeds}
            hint="Affects PREVENT calculation"
          />
        </FormSection>

        {/* Medical History */}
        <FormSection
          title="Medical History"
        >
          <BooleanToggle
            label="Current Smoker"
            value={smoker}
            onChange={setSmoker}
            hint="Cigarettes, cigars, pipes"
            trueLabel="Yes — Current"
            falseLabel="No / Former"
          />
          <BooleanToggle
            label="Diabetes"
            value={diabetic}
            onChange={setDiabetic}
            hint="Type 1 or Type 2"
          />
          <NumericInput
            label="eGFR (Kidney Function)"
            value={egfr}
            onChangeText={setEgfr}
            unit="mL/min"
            min={15}
            max={140}
            hint="15–140"
            error={fieldError('egfr')}
          />
          <InfoCard
            text="eGFR is on most routine blood test reports, near creatinine. If you do not know a number, ask your doctor or clinic for it."
          />
          <InfoCard
            text="This calculator is for people who have not had heart or artery disease. Do not use it after a heart attack, stroke, stent or bypass, or with angina or inherited very high cholesterol (familial hypercholesterolemia)."
          />
        </FormSection>

        {/* Advanced Markers */}
        <FormSection
          title="Advanced Risk Markers"
          subtitle="Optional: leave blank if you do not have them"
        >
          <NumericInput
            label="hs-CRP"
            value={hsCRP}
            onChangeText={setHsCRP}
            unit="mg/L"
            hint="≥2.0 = elevated"
          />
          <NumericInput
            label="Lipoprotein(a) — Lp(a)"
            value={lpa}
            onChangeText={setLpa}
            unit="nmol/L"
            hint="≥125 = high risk"
          />
          <NumericInput
            label="Coronary Artery Calcium (CAC)"
            value={cac}
            onChangeText={setCac}
            unit="Agatston"
            hint="0 = no calcium found"
          />
          <NumericInput
            label="BMI"
            value={bmi}
            onChangeText={setBmi}
            unit="kg/m²"
            hint="≥27 = SELECT eligible"
          />
          <InfoCard
            text="Advanced markers are not part of the formula. They help personalize the treatment decision, and a CAC score of 100 or more changes the statin advice."
          />
        </FormSection>

        {Object.keys(errors).length > 0 && (
          <View style={styles.errorBox}>
            <Text style={styles.errorBoxText}>
              {['Please check:', ...Object.values(errors)].join('\n')}
            </Text>
          </View>
        )}

        {/* Calculate Button */}
        <TouchableOpacity
          style={styles.calcButton}
          onPress={handleCalculate}
          activeOpacity={0.85}
        >
          <Text style={styles.calcButtonText}>Calculate 10-Year Risk →</Text>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          For education. Not a substitute for medical judgment or your doctor's advice.
          AHA PREVENT equations (Khan 2024).
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : Platform.OS === 'web' ? 16 : 52,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    ...SHADOW.medium,
  },
  infoButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : Platform.OS === 'web' ? 14 : 50,
    left: SPACING.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  infoButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: '800',
    letterSpacing: 0.4,
    paddingLeft: 36,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: FONTS.sizes.sm,
    marginTop: 3,
    letterSpacing: 0.2,
    paddingLeft: 36,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    width: '78%',
    alignItems: 'center',
    ...SHADOW.medium,
  },
  modalAppName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  modalDivider: {
    width: '60%',
    height: 1,
    backgroundColor: COLORS.border || '#E0E0E0',
    marginVertical: SPACING.sm,
  },
  modalVersion: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalAuthor: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  modalYear: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  modalCredit: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: SPACING.md,
  },
  modalCloseBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xl,
  },
  modalCloseBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: FONTS.sizes.sm,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  fieldError: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.danger,
    marginTop: -SPACING.xs,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  errorBoxText: {
    fontSize: FONTS.sizes.sm,
    lineHeight: 20,
    color: COLORS.danger,
  },
  calcButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md + 4,
    alignItems: 'center',
    marginTop: SPACING.sm,
    ...SHADOW.medium,
  },
  calcButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disclaimer: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: SPACING.sm,
  },
});
