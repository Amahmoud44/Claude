import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { WebTestingNotice } from '../components/FormField';
import { describeCAC } from '../utils/ascvdCalculator';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW } from '../utils/theme';

// ─── Risk Gauge ──────────────────────────────────────────────────────────────

// The bar runs from 0% to 20%, so each 1% of risk is 5% of its width.
const GAUGE_MAX = 20;
const GAUGE_LABELS = [0, 3, 5, 10];

function peopleLikeYou(risk) {
  const count = Math.round(risk);
  return count < 1
    ? 'Out of 100 people like you, fewer than 1 would be expected to have one.'
    : `Out of 100 people like you, about ${count} would be expected to have one.`;
}

function RiskGauge({ risks, riskClass }) {
  const pct = risks.tenYear;

  return (
    <View style={gaugeStyles.container}>
      <View style={gaugeStyles.scoreRow}>
        <Text style={[gaugeStyles.score, { color: riskClass.color }]}>
          {pct.toFixed(1)}%
        </Text>
        <View style={[gaugeStyles.badge, { backgroundColor: riskClass.bgColor, borderColor: riskClass.borderColor }]}>
          <Text style={[gaugeStyles.badgeText, { color: riskClass.color }]}>
            {riskClass.category} Risk
          </Text>
        </View>
      </View>

      {/* Progress track */}
      <View style={gaugeStyles.track}>
        {/* Segments */}
        <View style={[gaugeStyles.seg, { flex: 3, backgroundColor: '#27ae60' }]} />
        <View style={[gaugeStyles.seg, { flex: 2, backgroundColor: '#f39c12' }]} />
        <View style={[gaugeStyles.seg, { flex: 5, backgroundColor: '#e67e22' }]} />
        <View style={[gaugeStyles.seg, { flex: 10, backgroundColor: '#e74c3c' }]} />
      </View>

      {/* Indicator */}
      <View style={gaugeStyles.indicatorRow}>
        <View
          style={[
            gaugeStyles.indicator,
            { marginLeft: `${Math.min((pct / GAUGE_MAX) * 100, 98)}%` },
          ]}
        />
      </View>

      <View style={gaugeStyles.labels}>
        {GAUGE_LABELS.map((value) => (
          <Text
            key={value}
            style={[gaugeStyles.labelText, { left: `${(value / GAUGE_MAX) * 100}%` }]}
          >
            {value}%
          </Text>
        ))}
        <Text style={[gaugeStyles.labelText, { right: 0 }]}>20%+</Text>
      </View>

      <Text style={gaugeStyles.description}>
        {riskClass.description} {peopleLikeYou(pct)}
      </Text>
      {risks.thirtyYear !== null && (
        <View style={[gaugeStyles.recBox, { backgroundColor: riskClass.bgColor, borderColor: riskClass.borderColor }]}>
          <Text style={gaugeStyles.recText}>
            30-year risk: {risks.thirtyYear.toFixed(1)}%
          </Text>
        </View>
      )}
    </View>
  );
}

const gaugeStyles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.medium,
    marginBottom: SPACING.md,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  score: {
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: -1,
  },
  badge: {
    borderRadius: RADIUS.full,
    borderWidth: 2,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs + 2,
  },
  badgeText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
  },
  track: {
    height: 14,
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    gap: 2,
  },
  seg: {
    height: 14,
    borderRadius: 2,
  },
  indicatorRow: {
    height: 12,
    position: 'relative',
  },
  indicator: {
    width: 3,
    height: 12,
    backgroundColor: COLORS.text,
    borderRadius: 2,
    position: 'absolute',
    top: 0,
  },
  labels: {
    height: 16,
    marginBottom: SPACING.sm,
  },
  labelText: {
    position: 'absolute',
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  description: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textLight,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  recBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm,
  },
  recText: {
    fontSize: FONTS.sizes.sm,
    lineHeight: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
});

// ─── No Score (LDL-C 190 mg/dL or above) ─────────────────────────────────────

function NoScoreCard({ ldl }) {
  return (
    <View style={gaugeStyles.container}>
      <Text style={gaugeStyles.badgeText}>No risk score: LDL-C is {ldl} mg/dL</Text>
      <Text style={gaugeStyles.description}>
        LDL-C of 190 mg/dL or above is severe hypercholesterolemia. Treatment is recommended
        without a risk score, because the score would understate lifetime risk. Please see a
        doctor soon to discuss it.
      </Text>
    </View>
  );
}

// ─── Risk Factor Analysis ─────────────────────────────────────────────────────

function RiskFactorCard({ contributions, params }) {
  const factors = [
    {
      key: 'bloodPressure',
      label: 'Blood Pressure',
      value: contributions.bloodPressure,
      detail: `SBP ${params.systolicBP} mmHg${params.onBPMeds ? ' (treated)' : ''}`,
      icon: '♥',
    },
    {
      key: 'cholesterol',
      label: 'Total Cholesterol',
      value: contributions.cholesterol,
      detail: `${params.totalCholesterol} mg/dL (reference: 170)`,
      icon: '⬡',
    },
    {
      key: 'hdl',
      label: 'HDL Cholesterol',
      value: contributions.hdl,
      detail: `${params.hdlCholesterol} mg/dL (reference: 55)`,
      icon: '⬡',
      protective: contributions.hdl < 0,
    },
    {
      key: 'kidney',
      label: 'Kidney Function',
      value: contributions.kidney,
      detail: `eGFR ${params.egfr} (reference: 90)`,
      icon: '⬡',
    },
    {
      key: 'smoking',
      label: 'Smoking',
      value: contributions.smoking,
      detail: params.smoker ? 'Current smoker' : 'Non-smoker',
      icon: '🚫',
    },
    {
      key: 'diabetes',
      label: 'Diabetes',
      value: contributions.diabetes,
      detail: params.diabetic ? 'Diabetes present' : 'No diabetes',
      icon: '💧',
    },
  ].filter((f) => f.value > 0);

  const maxContrib = Math.max(...factors.map((f) => Math.abs(f.value)), 0.1);

  return (
    <View style={rfStyles.card}>
      <Text style={rfStyles.title}>Risk Factor Contributions</Text>
      <Text style={rfStyles.subtitle}>
        How much higher the {contributions.base.toFixed(1)}% estimate is than for the same person
        with each factor at its reference level. This does not predict the effect of treatment.
      </Text>

      {factors.length === 0 ? (
        <Text style={rfStyles.optimal}>
          No factor raises this estimate above its reference level.
        </Text>
      ) : (
        factors.map((f) => {
          const barW = (Math.abs(f.value) / maxContrib) * 100;
          const color = f.protective ? COLORS.success : COLORS.danger;
          return (
            <View key={f.key} style={rfStyles.row}>
              <View style={rfStyles.labelCol}>
                <Text style={rfStyles.factorLabel}>{f.label}</Text>
                <Text style={rfStyles.factorDetail}>{f.detail}</Text>
              </View>
              <View style={rfStyles.barArea}>
                <View style={rfStyles.barTrack}>
                  <View style={[rfStyles.bar, { width: `${barW}%`, backgroundColor: color }]} />
                </View>
                <Text style={[rfStyles.contrib, { color }]}>
                  {f.value > 0 ? '+' : ''}{f.value}%
                </Text>
              </View>
            </View>
          );
        })
      )}

      <View style={rfStyles.optimalRow}>
        <Text style={rfStyles.optimalLabel}>Same person, all at reference:</Text>
        <Text style={rfStyles.optimalVal}>{contributions.optimal}%</Text>
      </View>
    </View>
  );
}

const rfStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.small,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: FONTS.sizes.xs + 1,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  optimal: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontStyle: 'italic',
    textAlign: 'center',
    padding: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  labelCol: {
    width: 110,
  },
  factorLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  factorDetail: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  barArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.lightGray,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  bar: {
    height: 10,
    borderRadius: RADIUS.full,
  },
  contrib: {
    width: 52,
    textAlign: 'right',
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
  },
  optimalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    marginTop: SPACING.xs,
  },
  optimalLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textLight,
  },
  optimalVal: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.success,
  },
});

// ─── Advanced Markers Panel ───────────────────────────────────────────────────

function AdvancedMarkersCard({ params }) {
  const { hsCRP, lpa, cac } = params;
  if (hsCRP == null && lpa == null && cac == null) return null;

  const markers = [];

  if (hsCRP != null) {
    const elevated = hsCRP >= 2.0;
    markers.push({
      name: 'hs-CRP',
      value: `${hsCRP} mg/L`,
      status: elevated ? 'Elevated (≥2.0 mg/L)' : 'Normal (<2.0 mg/L)',
      color: elevated ? COLORS.warning : COLORS.success,
      implication: elevated
        ? 'A risk enhancer if ≥2.0 mg/L on more than one occasion. At borderline risk with no other cause found, high-intensity statin can be useful (Class 2a).'
        : 'Not a risk enhancer at this level.',
    });
  }

  if (lpa != null) {
    const high = lpa >= 125;
    markers.push({
      name: 'Lp(a)',
      value: `${lpa} nmol/L`,
      status: high ? 'High Risk (≥125 nmol/L)' : 'Lower Risk (<125 nmol/L)',
      color: high ? COLORS.danger : COLORS.success,
      implication: high
        ? 'A risk enhancer in the 2026 guideline. Control other risk factors early and well. Cascade testing of first-degree relatives is recommended for high Lp(a).'
        : 'Not a risk enhancer at this level.',
    });
  }

  if (cac != null) {
    const { level, status, implication } = describeCAC(cac);
    const color = { none: COLORS.success, mild: COLORS.warning, significant: COLORS.danger }[level];
    markers.push({ name: 'CAC Score', value: `${cac} Agatston`, status, color, implication });
  }

  return (
    <View style={amStyles.card}>
      <Text style={amStyles.title}>Advanced Risk Markers</Text>
      {markers.map((m, i) => (
        <View key={i} style={amStyles.marker}>
          <View style={amStyles.markerHeader}>
            <Text style={amStyles.markerName}>{m.name}</Text>
            <Text style={amStyles.markerValue}>{m.value}</Text>
          </View>
          <View style={[amStyles.statusChip, { backgroundColor: m.color + '20', borderColor: m.color }]}>
            <Text style={[amStyles.statusText, { color: m.color }]}>{m.status}</Text>
          </View>
          <Text style={amStyles.implication}>{m.implication}</Text>
        </View>
      ))}
    </View>
  );
}

const amStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.small,
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  marker: {
    gap: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    paddingTop: SPACING.sm,
  },
  markerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  markerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  markerValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  statusChip: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: FONTS.sizes.xs + 1,
    fontWeight: '700',
  },
  implication: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textLight,
    lineHeight: 20,
  },
});

// ─── Prevention Plan ──────────────────────────────────────────────────────────

const PRIORITY_CONFIG = {
  high:   { color: COLORS.danger,  label: 'High Priority',   bg: '#fdedec' },
  medium: { color: COLORS.warning, label: 'Medium Priority', bg: '#fef9e7' },
  low:    { color: COLORS.success, label: 'Lower Priority',  bg: '#eafaf1' },
};

function PreventionPlan({ recommendations }) {
  const [expanded, setExpanded] = useState(null);

  return (
    <View style={ppStyles.container}>
      <Text style={ppStyles.sectionTitle}>Evidence-Based Prevention Plan</Text>
      <Text style={ppStyles.sectionSubtitle}>
        Points to discuss with your doctor. Tap a card for the clinical details and sources.
      </Text>
      {recommendations.map((rec, i) => {
        const pc      = PRIORITY_CONFIG[rec.priority] || PRIORITY_CONFIG.low;
        const isOpen  = expanded === i;
        return (
          <TouchableOpacity
            key={i}
            style={[ppStyles.card, { borderLeftColor: pc.color }]}
            onPress={() => setExpanded(isOpen ? null : i)}
            activeOpacity={0.85}
          >
            <View style={ppStyles.cardHeader}>
              <View style={ppStyles.cardTitleArea}>
                <View style={[ppStyles.priorityChip, { backgroundColor: pc.bg, borderColor: pc.color }]}>
                  <Text style={[ppStyles.priorityText, { color: pc.color }]}>{pc.label}</Text>
                </View>
                <Text style={ppStyles.category}>{rec.category}</Text>
                <Text style={ppStyles.title}>{rec.title}</Text>
              </View>
              <Text style={ppStyles.chevron}>{isOpen ? '▲' : '▼'}</Text>
            </View>

            <Text style={ppStyles.plain}>{rec.plain}</Text>

            {isOpen && (
              <View style={ppStyles.cardBody}>
                <Text style={ppStyles.clinicalLabel}>Clinical details</Text>
                <Text style={ppStyles.body}>{rec.body}</Text>
                <View style={ppStyles.evidencePill}>
                  <Text style={ppStyles.evidenceLabel}>📄 Evidence: </Text>
                  <Text style={ppStyles.evidenceText}>{rec.evidence}</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const ppStyles = StyleSheet.create({
  plain: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    lineHeight: 22,
    marginTop: SPACING.sm,
  },
  clinicalLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  container: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderLeftWidth: 4,
    padding: SPACING.md,
    ...SHADOW.small,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardTitleArea: {
    flex: 1,
    gap: 4,
  },
  priorityChip: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: SPACING.xs + 4,
    paddingVertical: 2,
    marginBottom: 2,
  },
  priorityText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  category: {
    fontSize: FONTS.sizes.xs + 1,
    color: COLORS.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
    lineHeight: 22,
  },
  chevron: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginLeft: SPACING.sm,
    marginTop: 2,
  },
  cardBody: {
    marginTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  body: {
    fontSize: FONTS.sizes.sm + 1,
    color: COLORS.textLight,
    lineHeight: 22,
  },
  evidencePill: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#eaf4fb',
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    gap: 2,
  },
  evidenceLabel: {
    fontSize: FONTS.sizes.xs + 1,
    color: COLORS.primary,
    fontWeight: '700',
  },
  evidenceText: {
    fontSize: FONTS.sizes.xs + 1,
    color: COLORS.primaryLight,
    lineHeight: 18,
    flex: 1,
  },
});

// ─── Patient Summary Header ───────────────────────────────────────────────────

function PatientSummary({ params }) {
  const withUnit = (value, unit) => (value == null ? '—' : `${value} ${unit}`);
  const sexLabel  = { male: 'Male', female: 'Female' };

  const items = [
    { label: 'Age',    value: `${params.age} yrs` },
    { label: 'Sex',    value: sexLabel[params.sex] || '—' },
    { label: 'Total chol.', value: withUnit(params.totalCholesterol, 'mg/dL') },
    { label: 'HDL',    value: withUnit(params.hdlCholesterol, 'mg/dL') },
    { label: 'LDL',    value: withUnit(params.ldlCholesterol, 'mg/dL') },
    { label: 'Systolic', value: `${withUnit(params.systolicBP, 'mmHg')}${params.onBPMeds ? '*' : ''}` },
    { label: 'eGFR',   value: params.egfr ?? '—' },
    { label: 'Statin', value: params.onStatin ? 'Yes' : 'No' },
    { label: 'Smoker', value: params.smoker   ? 'Yes' : 'No' },
    { label: 'Diabetes', value: params.diabetic ? 'Yes' : 'No' },
  ];

  return (
    <View style={psStyles.card}>
      <Text style={psStyles.title}>Your Numbers</Text>
      <View style={psStyles.grid}>
        {items.map((item) => (
          <View key={item.label} style={psStyles.cell}>
            <Text style={psStyles.cellLabel}>{item.label}</Text>
            <Text style={psStyles.cellValue}>{item.value}</Text>
          </View>
        ))}
      </View>
      {params.onBPMeds && (
        <Text style={psStyles.note}>* Taking blood pressure medicine</Text>
      )}
    </View>
  );
}

const psStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOW.medium,
  },
  title: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  cell: {
    width: '23%',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADIUS.sm,
    padding: SPACING.xs + 2,
  },
  cellLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  cellValue: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    marginTop: 2,
  },
  note: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: FONTS.sizes.xs,
    marginTop: SPACING.xs,
  },
});

// ─── Main Results Screen ──────────────────────────────────────────────────────

export default function ResultsScreen({ navigation, route }) {
  const {
    params,
    risks,
    contributions,
    riskClass,
    recommendations,
  } = route.params;

  // On the web, make the browser's Back button return to the form instead of leaving the page.
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onBack = () => navigation.goBack();
    window.history.pushState({ screen: 'results' }, '');
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [navigation]);

  const goBack = () => (Platform.OS === 'web' ? window.history.back() : navigation.goBack());

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primaryDark} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={goBack}
          activeOpacity={0.8}
        >
          <Text style={styles.backText}>← Recalculate</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{risks ? '10-Year ASCVD Risk' : 'Very High LDL Cholesterol'}</Text>
        <Text style={styles.headerSubtitle}>
          AHA PREVENT Equations · 2026 ACC/AHA Categories
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <WebTestingNotice />

        {/* Patient summary */}
        <PatientSummary params={params} />

        {risks ? (
          <>
            <RiskGauge risks={risks} riskClass={riskClass} />
            <RiskFactorCard contributions={contributions} params={params} />
          </>
        ) : (
          <NoScoreCard ldl={params.ldlCholesterol} />
        )}

        {/* Advanced markers */}
        <AdvancedMarkersCard params={params} />

        {/* Prevention plan */}
        <PreventionPlan recommendations={recommendations} />

        {/* Reference */}
        <View style={styles.refCard}>
          <Text style={styles.refTitle}>Key Trial References</Text>
          <Text style={styles.refText}>
            {'• '}
            <Text style={styles.refBold}>SPRINT (2015):</Text>
            {' Intensive SBP control (<120 mmHg) → 25% ↓ MACE, 27% ↓ mortality. NEJM 373:2103.\n'}
            {'• '}
            <Text style={styles.refBold}>PREDIMED (2018 republication):</Text>
            {' Mediterranean diet → about 30% ↓ MACE. doi:10.1056/NEJMoa1800389.\n'}
            {'• '}
            <Text style={styles.refBold}>EMPA-REG (2015):</Text>
            {' Empagliflozin → 14% ↓ MACE, 38% ↓ CV death in T2DM. NEJM 373:2117.\n'}
            {'• '}
            <Text style={styles.refBold}>SELECT (2023):</Text>
            {' Semaglutide → 20% ↓ MACE in obesity without DM. NEJM 389:2221.\n'}
            {'• '}
            <Text style={styles.refBold}>Khan SS et al (2024):</Text>
            {' PREVENT equations. Circulation 149:430-449.\n'}
            {'• '}
            <Text style={styles.refBold}>ACC/AHA (2026):</Text>
            {' Dyslipidemia guideline. Circulation 153:e1154-e1276.'}
          </Text>
        </View>

        <Text style={styles.disclaimer}>
          ASCVD risk estimates are population-based and should inform, not replace, shared
          clinical decision-making. PREVENT is validated for ages 30–79 without established cardiovascular disease.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : Platform.OS === 'web' ? 16 : 52,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
    ...SHADOW.medium,
  },
  backBtn: {
    marginBottom: SPACING.xs,
  },
  backText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: FONTS.sizes.xs + 1,
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  refCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.small,
    gap: SPACING.sm,
  },
  refTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  refText: {
    fontSize: FONTS.sizes.xs + 1,
    color: COLORS.textLight,
    lineHeight: 20,
  },
  refBold: {
    fontWeight: '700',
    color: COLORS.text,
  },
  disclaimer: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: SPACING.sm,
  },
});
