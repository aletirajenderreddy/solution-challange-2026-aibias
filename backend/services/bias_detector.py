from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from fairlearn.metrics import demographic_parity_difference
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder


def _severity(value: float) -> str:
    val = abs(value)
    if val < 0.05:
        return "low"
    if val <= 0.10:
        return "medium"
    if val <= 0.20:
        return "high"
    return "critical"


def _to_binary(series: pd.Series) -> pd.Series:
    if series.dtype.kind in {"i", "u", "b"}:
        return series.astype(int)
    if series.dtype.kind == "f":
        return (series.fillna(series.median()) >= 0.5).astype(int)

    lowered = series.astype(str).str.strip().str.lower()
    positive_tokens = {
        "1",
        "true",
        "yes",
        "y",
        "approved",
        "accept",
        "accepted",
        "selected",
        "positive",
        "hire",
        "hired",
        "eligible",
        "pass",
    }
    negative_tokens = {
        "0",
        "false",
        "no",
        "n",
        "rejected",
        "reject",
        "denied",
        "negative",
        "not_hired",
        "ineligible",
        "fail",
    }
    mapped = lowered.map(lambda value: 1 if value in positive_tokens else 0 if value in negative_tokens else np.nan)
    if mapped.notna().any():
        fill_value = int(mapped.mode(dropna=True).iloc[0]) if mapped.mode(dropna=True).size else 0
        return mapped.fillna(fill_value).astype(int)

    codes, _ = pd.factorize(series.fillna("missing").astype(str), sort=True)
    return (pd.Series(codes, index=series.index) > np.median(codes)).astype(int)


def build_surrogate_model(
    df: pd.DataFrame,
    target_col: str,
    sensitive_cols: list[str],
) -> tuple[np.ndarray, np.ndarray, Pipeline | None]:
    y_true = _to_binary(df[target_col]).to_numpy()
    prediction_candidates = [
        column
        for column in df.columns
        if column != target_col and any(token in column.lower() for token in ("prediction", "predicted", "score", "prob", "output"))
    ]
    if prediction_candidates:
        candidate = df[prediction_candidates[0]]
        y_pred = _to_binary(candidate).to_numpy()
        return y_true, y_pred, None

    feature_frame = df.drop(columns=[target_col], errors="ignore").copy()
    if not feature_frame.columns.tolist():
        return y_true, y_true.copy(), None

    safe_features = feature_frame.drop(columns=sensitive_cols, errors="ignore")
    if safe_features.empty:
        safe_features = feature_frame.copy()

    numeric_cols = safe_features.select_dtypes(include=["number", "bool"]).columns.tolist()
    categorical_cols = [column for column in safe_features.columns if column not in numeric_cols]
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", SimpleImputer(strategy="median"), numeric_cols),
            (
                "cat",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("encoder", OneHotEncoder(handle_unknown="ignore")),
                    ]
                ),
                categorical_cols,
            ),
        ],
    )
    estimator = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=80,
                    random_state=42,
                    max_depth=8,
                    min_samples_leaf=2,
                ),
            ),
        ]
    )
    estimator.fit(safe_features, y_true)
    y_pred = estimator.predict(safe_features)
    return y_true, y_pred.astype(int), estimator


def _group_confusion(y_true: np.ndarray, y_pred: np.ndarray, mask: np.ndarray) -> tuple[int, int, int, int]:
    group_true = y_true[mask]
    group_pred = y_pred[mask]
    tn = int(np.sum((group_true == 0) & (group_pred == 0)))
    fp = int(np.sum((group_true == 0) & (group_pred == 1)))
    fn = int(np.sum((group_true == 1) & (group_pred == 0)))
    tp = int(np.sum((group_true == 1) & (group_pred == 1)))
    return tn, fp, fn, tp


def _metric_payload(value: float, disadvantaged_group: str, explanation: str, inverse_for_ratio: bool = False) -> dict[str, Any]:
    severity_value = 1 - value if inverse_for_ratio else value
    return {
        "value": float(value),
        "disadvantaged_group": disadvantaged_group,
        "severity": _severity(float(severity_value)),
        "explanation": explanation,
    }


def compute_all_metrics(df, target_col: str, sensitive_cols: list[str]) -> dict[str, Any]:
    y_true, y_pred, _ = build_surrogate_model(df=df, target_col=target_col, sensitive_cols=sensitive_cols)
    result: dict[str, Any] = {}

    for col in sensitive_cols:
        if col not in df.columns:
            continue
        s = df[col].astype(str).to_numpy()
        unique_groups = [group for group in np.unique(s) if str(group).strip()]
        if len(unique_groups) < 2:
            continue

        spd = float(demographic_parity_difference(y_true=y_true, y_pred=y_pred, sensitive_features=s))

        groups = {}
        for g in unique_groups:
            m = s == g
            tn, fp, fn, tp = _group_confusion(y_true, y_pred, m)
            positive_rate = float(np.mean(y_pred[m])) if m.any() else 0.0
            groups[str(g)] = {
                "positive_rate": positive_rate,
                "tpr": tp / max(tp + fn, 1),
                "fpr": fp / max(fp + tn, 1),
                "fnr": fn / max(fn + tp, 1),
                "support": int(m.sum()),
            }

        positives = [value["positive_rate"] for value in groups.values()]
        fpr_vals = [value["fpr"] for value in groups.values()]
        fnr_vals = [value["fnr"] for value in groups.values()]
        tpr_vals = [value["tpr"] for value in groups.values()]
        eod = float(max(tpr_vals) - min(tpr_vals))

        disadvantaged = min(groups, key=lambda key: groups[key]["positive_rate"])
        lowest_positive_group = disadvantaged
        lowest_tpr_group = min(groups, key=lambda key: groups[key]["tpr"])
        highest_fpr_group = max(groups, key=lambda key: groups[key]["fpr"])
        highest_fnr_group = max(groups, key=lambda key: groups[key]["fnr"])
        di = min(positives) / max(max(positives), 1e-9)

        result[col] = {
            "statistical_parity_diff": _metric_payload(
                value=spd,
                disadvantaged_group=lowest_positive_group,
                explanation="Compares selection rates between demographic groups.",
            ),
            "equal_opportunity_diff": _metric_payload(
                value=eod,
                disadvantaged_group=lowest_tpr_group,
                explanation="Compares true positive rates between demographic groups.",
            ),
            "disparate_impact_ratio": _metric_payload(
                value=di,
                disadvantaged_group=lowest_positive_group,
                explanation="Ratio of the lowest group selection rate to the highest group selection rate.",
                inverse_for_ratio=True,
            ),
            "false_positive_rate_diff": _metric_payload(
                value=float(max(fpr_vals) - min(fpr_vals)),
                disadvantaged_group=highest_fpr_group,
                explanation="Gap in false positive rates across demographic groups.",
            ),
            "false_negative_rate_diff": _metric_payload(
                value=float(max(fnr_vals) - min(fnr_vals)),
                disadvantaged_group=highest_fnr_group,
                explanation="Gap in false negative rates across demographic groups.",
            ),
            "group_breakdown": groups,
            "positive_rate_range": float(max(positives) - min(positives)),
            "true_positive_rate_range": float(max(tpr_vals) - min(tpr_vals)),
        }
    return result
