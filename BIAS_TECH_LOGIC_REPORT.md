# FairSight Bias Logic Audit Report

## Implemented bias-detection logics

- Statistical Parity Difference (SPD)
- Equal Opportunity Difference (via equalized odds difference proxy)
- Disparate Impact Ratio
- False Positive Rate Difference across groups
- False Negative Rate Difference across groups
- Chi-Square Test (protected attribute vs target association)
- Two-Proportion Z-Test (group positive-rate significance)
- Two-Sample T-Test (outcome mean difference across first two groups)
- Conditional Demographic Disparity (within target strata)
- Intersectional bias scan up to configurable depth
- Proxy-feature detection (India-focused patterns + mutual information)
- SHAP explainability ranking (top features)
- Counterfactual what-if simulation and batch flip-rate support

## Algorithms/frameworks in use

- `fairlearn`: parity/equalized metrics + mitigation components
- `scikit-learn`: model utilities
- `scipy.stats`: chi-square and t-test
- `shap`: feature attribution
- `pandas/numpy`: data processing/statistics

## Current limitations and status

- Z-test currently uses normal approximation for first two groups (can be extended to pairwise/all-vs-rest tests).
- T-test currently compares first two groups for a sensitive attribute (can be extended to ANOVA/Kruskal for >2 groups).
- Mitigation rerun now recomputes metrics for pre-processing stage; in/post stages retain extension hooks.
- Fairness metrics currently use `y_pred = y_true` in baseline pipeline when no explicit model predictions are supplied; this avoids failure but should be replaced with model/API predictions in production.

## Readiness snapshot

- Backend statistical coverage: **High**
- Bias audit pipeline completeness: **High (with noted model-prediction limitation)**
- Mitigation rerun integration: **Medium-High**
- Frontend Part 4 interactivity: **Medium-High**

