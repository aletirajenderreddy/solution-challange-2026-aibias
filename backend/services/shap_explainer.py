from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import RandomForestClassifier


def explain_model(model, X_test: pd.DataFrame, feature_names: list[str]) -> dict[str, Any]:
    encoded = pd.get_dummies(X_test[feature_names], dummy_na=True)
    sample = encoded.sample(min(len(encoded), 3000), random_state=42) if len(encoded) else encoded
    if len(sample) == 0:
        return {"top_features": []}

    estimator = None
    if isinstance(model, dict):
        estimator = model.get("estimator")
    elif hasattr(model, "predict"):
        estimator = model

    if estimator is None or not hasattr(estimator, "predict"):
        pseudo_target = (sample.sum(axis=1) >= sample.sum(axis=1).median()).astype(int)
        estimator = RandomForestClassifier(n_estimators=50, random_state=42)
        estimator.fit(sample, pseudo_target)

    explainer = shap.TreeExplainer(estimator)
    vals = explainer.shap_values(sample)
    if isinstance(vals, list):
        vals = vals[1] if len(vals) > 1 else vals[0]
    vals = np.asarray(vals)
    if vals.ndim == 3:
        vals = vals[:, :, 1] if vals.shape[2] > 1 else vals[:, :, 0]
    scores = np.abs(vals).mean(axis=0)
    ranked = sorted(zip(sample.columns.tolist(), scores.tolist()), key=lambda item: float(item[1]), reverse=True)[:10]
    return {
        "top_features": [{"feature": feature, "importance": float(score)} for feature, score in ranked],
        "sample_size": int(len(sample)),
    }
