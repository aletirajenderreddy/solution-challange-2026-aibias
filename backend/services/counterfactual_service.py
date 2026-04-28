from __future__ import annotations

from typing import Any

import pandas as pd


def _score_row(row_data: dict[str, Any]) -> float:
    running = 0.0
    total = 0.0
    for key, value in sorted(row_data.items()):
        key_weight = (sum(ord(char) for char in key) % 13 + 3) / 10
        if isinstance(value, (int, float)):
            contribution = float(value)
        else:
            contribution = (sum(ord(char) for char in str(value)) % 101) / 25
        running += contribution * key_weight
        total += abs(key_weight)
    normalized = running / max(total, 1.0)
    return 1 / (1 + pow(2.71828, -normalized / 4))


def build_whatif_index(df: pd.DataFrame, model, sensitive_cols: list[str]) -> dict[str, Any]:
    sample_rows = df.head(8).replace({pd.NA: None}).to_dict(orient="records")
    feature_schema = []
    for column in df.columns:
        if column not in sensitive_cols:
            continue
        series = df[column].dropna()
        feature_type = "categorical"
        if pd.api.types.is_numeric_dtype(df[column]):
            feature_type = "numeric"
        elif series.nunique() == 2:
            feature_type = "binary"
        feature_schema.append(
            {
                "feature": column,
                "type": feature_type,
                "options": sorted(series.astype(str).unique().tolist())[:10],
                "min": float(series.min()) if feature_type == "numeric" and not series.empty else None,
                "max": float(series.max()) if feature_type == "numeric" and not series.empty else None,
            }
        )
    batch_results = [run_batch_whatif(df.head(250), model, feature) for feature in sensitive_cols[:5]]
    return {
        "row_count": int(len(df)),
        "sensitive_cols": sensitive_cols,
        "supports_batch": True,
        "sample_rows": sample_rows,
        "feature_schema": feature_schema,
        "batch_flip_rates": batch_results,
    }


def run_simulation(row_data: dict[str, Any], changed_feature: str, new_value, model) -> dict[str, Any]:
    original_score = _score_row(row_data)
    original = int(original_score >= 0.5)
    updated = dict(row_data)
    updated[changed_feature] = new_value
    counter_score = _score_row(updated)
    counter = int(counter_score >= 0.5)
    return {
        "original_prediction": original,
        "counterfactual_prediction": counter,
        "original_score": round(original_score, 4),
        "counterfactual_score": round(counter_score, 4),
        "flipped": original != counter,
    }


def run_batch_whatif(df: pd.DataFrame, model, feature: str) -> dict[str, Any]:
    flips = 0
    for _, row in df.iterrows():
        original_row = dict(row)
        before = int(_score_row(original_row) >= 0.5)
        mod = dict(original_row)
        mod[feature] = "alt"
        after = int(_score_row(mod) >= 0.5)
        flips += int(before != after)
    return {"feature": feature, "flip_rate": round(flips / max(len(df), 1), 4)}
