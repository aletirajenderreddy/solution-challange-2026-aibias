from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from fairlearn.postprocessing import ThresholdOptimizer
from fairlearn.reductions import DemographicParity, ExponentiatedGradient
from sklearn.linear_model import LogisticRegression
from sklearn.utils import resample


class MitigationService:
    def apply_preprocessing(self, df: pd.DataFrame, target_col: str, method: str) -> pd.DataFrame:
        majority = df[df[target_col] == df[target_col].mode().iloc[0]]
        minority = df[df[target_col] != df[target_col].mode().iloc[0]]
        if method == "resample_oversample":
            minority = resample(minority, replace=True, n_samples=len(majority), random_state=42)
            return pd.concat([majority, minority]).sample(frac=1, random_state=42)
        if method == "resample_undersample":
            majority = resample(majority, replace=False, n_samples=len(minority), random_state=42)
            return pd.concat([majority, minority]).sample(frac=1, random_state=42)
        if method == "reweigh":
            out = df.copy()
            w = out[target_col].value_counts(normalize=True)
            out["sample_weight"] = out[target_col].map(lambda x: 1.0 / max(w[x], 1e-9))
            return out
        return df

    def apply_inprocessing(self, X_train, y_train, sensitive, model_type: str):
        base = LogisticRegression(max_iter=1000)
        mit = ExponentiatedGradient(base, constraints=DemographicParity())
        mit.fit(X_train, y_train, sensitive_features=sensitive)
        return mit

    def apply_postprocessing(self, y_pred, y_prob, sensitive):
        probability_frame = np.asarray(y_prob).reshape(-1, 1)
        estimator = LogisticRegression(max_iter=1000)
        estimator.fit(probability_frame, y_pred)
        optimizer = ThresholdOptimizer(
            estimator=estimator,
            constraints="demographic_parity",
            predict_method="predict_proba",
        )
        optimizer.fit(probability_frame, y_pred, sensitive_features=sensitive)
        return optimizer.predict(probability_frame, sensitive_features=sensitive)

    def compare_before_after(self, original_metrics: dict[str, Any], new_metrics: dict[str, Any]) -> dict[str, Any]:
        rows = []
        for group, metrics in original_metrics.items():
            for metric_name, before in metrics.items():
                if not isinstance(before, dict) or "value" not in before:
                    continue
                after = new_metrics.get(group, {}).get(metric_name, {}).get("value", before.get("value", 0))
                improvement = abs(before.get("value", 0)) - abs(after)
                rows.append(
                    {
                        "metric": f"{group}:{metric_name}",
                        "before": round(float(before.get("value", 0)), 4),
                        "after": round(float(after), 4),
                        "improvement": round(float(improvement), 4),
                    }
                )
        return {"rows": rows}


mitigation_service = MitigationService()
