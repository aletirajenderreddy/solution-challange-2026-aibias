// ─────────────────────────────────────────────────────────────────────────────
// Local knowledge base for FairSight AI chatbot fallback
// Used when Gemini AND OpenRouter are unavailable
// ─────────────────────────────────────────────────────────────────────────────

export interface KBEntry {
  keywords: string[];
  answer: string;
}

export const KNOWLEDGE_BASE: KBEntry[] = [
  {
    keywords: ['dpdp', 'digital personal data', 'india data', '2023 act'],
    answer: `**India's Digital Personal Data Protection Act 2023 (DPDP)**
The DPDP Act governs how personal data is collected, stored, and processed in India. For AI bias auditing:
- **Consent**: You must obtain explicit consent before using personal data for AI decisions.
- **Data Minimization**: Only collect data necessary for the stated purpose.
- **Right to Explanation**: Individuals affected by automated decisions have a right to an explanation.
- **Sensitive Data**: Caste, religion, gender, and health data require heightened protection.
- **Penalties**: Up to ₹250 crore per breach.
FairSight helps you map your audit results to DPDP compliance requirements automatically.`,
  },
  {
    keywords: ['gdpr', 'european', 'eu data'],
    answer: `**GDPR and AI Bias (European Perspective)**
If your system affects EU citizens, GDPR Article 22 applies:
- **Right to not be subject to automated decisions** that significantly affect individuals.
- **Explainability**: You must be able to explain how an AI decision was made.
- **Special Categories**: Processing data on race, ethnicity, religion, or health requires extra legal basis.
FairSight's compliance tab maps your audit results to GDPR requirements.`,
  },
  {
    keywords: ['eu ai act', 'ai act', 'high risk'],
    answer: `**EU AI Act — High-Risk AI Systems**
The EU AI Act classifies AI systems used in hiring, credit scoring, education, and healthcare as **high-risk**. Requirements include:
- **Bias Testing**: Must test for bias before deployment and during operation.
- **Human Oversight**: A human must be able to review and override AI decisions.
- **Technical Documentation**: Detailed records of training data, model architecture, and bias test results.
- **Conformity Assessment**: Must pass a conformity assessment before going to market.
FairSight generates reports aligned with EU AI Act Annex IV documentation requirements.`,
  },
  {
    keywords: ['statistical parity', 'demographic parity', 'spd'],
    answer: `**Statistical Parity Difference (SPD)**
- **What it measures**: Whether the proportion of positive outcomes (e.g., loan approved) is equal across groups.
- **Formula**: P(ŷ=1|Group A) − P(ŷ=1|Group B)
- **Ideal value**: 0 (perfect parity)
- **Concern threshold**: |SPD| > 0.1 is considered biased
- **Example**: If 70% of men get loans but only 45% of women do, SPD = 0.25 — HIGH BIAS.
- **Fix**: Apply reweighting or post-processing threshold optimization.`,
  },
  {
    keywords: ['equal opportunity', 'eod', 'true positive'],
    answer: `**Equal Opportunity Difference (EOD)**
- **What it measures**: Whether the model is equally accurate at finding the "positive" cases across groups.
- **Formula**: TPR(Group A) − TPR(Group B) where TPR = True Positive Rate
- **Ideal value**: 0
- **Concern threshold**: |EOD| > 0.05
- **Example**: If 80% of qualified men get hired but only 55% of qualified women do, EOD = 0.25 — HIGH BIAS.
- **Fix**: Use Equalized Odds post-processing or adversarial debiasing.`,
  },
  {
    keywords: ['disparate impact', 'di ratio', '80%', 'four fifths'],
    answer: `**Disparate Impact Ratio (DI)**
- **What it measures**: The ratio of positive outcome rates between groups.
- **Formula**: P(ŷ=1|Minority) / P(ŷ=1|Majority)
- **Ideal value**: 1.0 (equal rates)
- **The 80% Rule**: DI < 0.8 means the minority group receives positive outcomes less than 80% as often — legally concerning in many jurisdictions.
- **Example**: If 60% majority group gets credit but only 40% minority does: DI = 0.67 — BIAS DETECTED.
- **Fix**: Resampling (SMOTE), or post-processing score recalibration.`,
  },
  {
    keywords: ['proxy', 'proxy variable', 'indirect', 'pincode', 'surname'],
    answer: `**Proxy Variables — Hidden Bias**
Proxy variables are features that correlate strongly with protected attributes even though they seem neutral:
- **Pincode / ZIP code** → proxies for income, caste clusters, religion in Indian cities
- **Surname / Last name** → proxies for caste and religion in India
- **Mother tongue** → proxies for religion and ethnicity  
- **Educational institution** → proxies for caste (reservation categories)
- **Occupation category** → proxies for traditional caste occupations
FairSight's proxy detector uses mutual information and χ² tests to identify these automatically.`,
  },
  {
    keywords: ['shap', 'explainability', 'feature importance', 'xai'],
    answer: `**SHAP Explainability**
SHAP (SHapley Additive exPlanations) shows which features influenced each prediction and by how much:
- **Positive SHAP value**: Feature pushed the prediction toward a positive outcome (e.g., loan approved)
- **Negative SHAP value**: Feature pushed toward a negative outcome
- **Why it matters for fairness**: If 'gender' or 'caste' (or their proxies) appear at the top, your model is using protected attributes to decide.
- FairSight shows the top 10 features sorted by average |SHAP| value.`,
  },
  {
    keywords: ['mitigation', 'fix bias', 'reduce bias', 'reweighting', 'smote'],
    answer: `**Bias Mitigation Techniques**

**Pre-Processing** (fix the data before training):
- SMOTE: Oversample underrepresented groups
- Reweighting: Give higher weights to minority samples

**In-Processing** (fix during training):
- ExponentiatedGradient: Optimizes fairness constraints alongside accuracy
- Adversarial Debiasing: Trains a second model to remove bias signals

**Post-Processing** (fix after training):
- ThresholdOptimizer: Adjusts decision thresholds per group to equalize outcomes
- Calibrated Equalized Odds: Recalibrates probability scores

FairSight's Mitigation Tools section lets you apply and compare these techniques.`,
  },
  {
    keywords: ['aif360', 'ibm', 'fairness 360', 'ai fairness'],
    answer: `**IBM AI Fairness 360 (AIF360)**
AIF360 is an open-source Python toolkit by IBM with 70+ fairness metrics and 10+ bias mitigation algorithms. FairSight integrates AIF360 for:
- **Metrics**: Disparate impact, equalized odds, theil index, and more
- **Mitigation**: Reweighing, OptimPreproc, DisparateImpactRemover, Exponentiated Gradient
- **Datasets**: Works with structured tabular data (CSV, pandas DataFrame)
Install: \`pip install aif360\`
Documentation: https://aif360.readthedocs.io`,
  },
  {
    keywords: ['anova', 'manova', 'chi square', 'z test', 't test', 'statistical test'],
    answer: `**Statistical Tests for Bias Detection**

**ANOVA / MANOVA**: Test whether mean outcomes differ significantly across 3+ groups (e.g., income across castes).

**Chi-Square Test (χ²)**: Tests whether categorical outcomes (approve/deny) are independent of group membership. Most common for proxy detection.

**Z-Test / T-Test**: Compare means between two groups (e.g., male vs female loan amounts). Use Z-test for large samples (n>30), T-test for small samples.

**Mutual Information**: Measures non-linear dependency between a proxy feature and a protected attribute.

FairSight runs χ² and mutual information tests automatically during proxy detection.`,
  },
  {
    keywords: ['caste', 'india', 'sc', 'st', 'obc', 'scheduled'],
    answer: `**Caste-Based Bias in India**
Caste is one of the most sensitive protected attributes in India. AI systems must not discriminate against:
- **Scheduled Castes (SC)**: 16.6% of India's population, historically marginalized
- **Scheduled Tribes (ST)**: 8.6%, face geographic and economic disadvantages  
- **Other Backward Classes (OBC)**: ~50% of population, varying economic status
**Proxy signals to watch**: Surname, village name, pincode, education level, occupation type.
The Indian Constitution prohibits caste-based discrimination. FairSight flags caste-correlated features.`,
  },
  {
    keywords: ['run audit', 'how to', 'upload', 'start', 'get started'],
    answer: `**How to Run a Bias Audit in FairSight**

1. **Go to "Upload Data"** in the sidebar
2. **Upload your CSV or JSON file** (or try the demo dataset)
3. **Set the use case**: Loan Approval, Hiring, Insurance, etc.
4. **Enter the target column**: The column your model predicts (e.g., 'approved', 'hired')
5. **Select sensitive attributes**: gender, caste, religion, age, pincode, etc.
6. **Click "Run Bias Audit"** — the 10-step pipeline will run automatically
7. **View results** in the Bias Reports and Fairness Metrics sections

The pipeline runs: data validation → proxy detection → fairness metrics → SHAP → intersectional analysis → compliance mapping → narrative generation.`,
  },
  {
    keywords: ['bias score', 'risk score', 'fairness score', 'what score'],
    answer: `**Understanding the Bias Risk Score (0–100)**
FairSight computes a composite score from multiple fairness metrics:
- **80–100 = Low Bias** 🟢: Model treats all groups fairly. Safe to deploy with monitoring.
- **50–79 = Moderate Bias** 🟡: Some groups are disadvantaged. Review and apply mitigation.
- **0–49 = High Bias** 🔴: Significant discrimination detected. Do not deploy without fixes.

**Calculation factors**:
- Statistical Parity Difference (SPD)
- Equal Opportunity Difference (EOD)  
- Disparate Impact Ratio (DI)
- Number and severity of proxy variables`,
  },
  {
    keywords: ['intersectional', 'multiple attributes', 'combined'],
    answer: `**Intersectional Bias Analysis**
Intersectionality recognizes that people can face discrimination on multiple dimensions simultaneously. A model might be fair to women overall, and fair to lower castes overall — but still discriminate against lower-caste women.

FairSight analyzes combinations of up to 3 sensitive attributes to detect intersectional bias. For example:
- Female + SC caste + age > 40
- Muslim + low pincode + self-employed

This is critical for India because discrimination often operates at the intersection of gender, caste, and religion.`,
  },
  {
    keywords: ['counterfactual', 'what if', 'flip', 'individual fairness'],
    answer: `**Counterfactual Testing**
Counterfactual fairness asks: "If only the sensitive attribute changed, would the outcome change?"

**Example**: If applicant A (male) gets a loan, would applicant A (now female, everything else equal) also get a loan?

If the answer is no, the model is using gender to make decisions — even if gender isn't directly in the data.

FairSight's What-If Simulator lets you change specific feature values and see how predictions change, exposing hidden biases.`,
  },
];

export function getLocalAIResponse(question: string): string {
  const q = question.toLowerCase();
  
  // Find best matching entry
  let bestEntry: KBEntry | null = null;
  let bestScore = 0;
  
  for (const entry of KNOWLEDGE_BASE) {
    const score = entry.keywords.reduce((acc, kw) => acc + (q.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }
  
  if (bestEntry && bestScore > 0) {
    return bestEntry.answer;
  }
  
  // Generic fallback
  return `I'm FairSight's local knowledge assistant (AI providers are currently unavailable).

I can help you with:
• **Fairness metrics**: Statistical Parity, Equal Opportunity, Disparate Impact
• **Indian regulations**: DPDP Act 2023, constitutional protections
• **Global standards**: GDPR, EU AI Act
• **Bias types**: Proxy variables, intersectional bias, counterfactual fairness
• **IBM AIF360**: Open-source fairness toolkit integration
• **Mitigation techniques**: SMOTE, reweighting, threshold optimization
• **Statistical tests**: ANOVA, Chi-square, T-test for bias detection
• **How to run audits**: Step-by-step guidance

Please ask a more specific question about any of these topics!`;
}
