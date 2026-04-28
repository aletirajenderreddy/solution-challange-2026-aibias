from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import mutual_info_score


def detect_india_proxies(df: pd.DataFrame) -> list[dict[str, Any]]:
    proxy_patterns = {
        "pincode": "socio-economic status",
        "zip": "locality",
        "postal": "locality",
        "surname": "caste or religion",
        "last_name": "caste or religion",
        "district": "tribe",
        "village": "tribe or locality",
        "language": "ethnicity",
        "mother_tongue": "ethnicity",
    }
    sensitive_patterns = ("gender", "sex", "caste", "religion", "age", "pincode", "zip", "language", "surname")
    results: list[dict[str, Any]] = []

    sensitive_candidates = [column for column in df.columns if any(token in column.lower() for token in sensitive_patterns)]
    for column in df.columns:
        column_name = column.lower()
        inferred_proxy = next((proxy_for for token, proxy_for in proxy_patterns.items() if token in column_name), None)
        if inferred_proxy is None:
            continue

        series = df[column].fillna("missing").astype(str)
        uniqueness = min(series.nunique(dropna=False) / max(len(series), 1), 1.0)
        max_mutual_information = 0.0
        strongest_sensitive_match = "sensitive attribute"

        for sensitive_column in sensitive_candidates:
            if sensitive_column == column:
                continue
            sensitive_series = df[sensitive_column].fillna("missing").astype(str)
            score = mutual_info_score(series, sensitive_series)
            normalized = float(score / max(np.log(max(sensitive_series.nunique(dropna=False), 2)), 1e-9))
            if normalized > max_mutual_information:
                max_mutual_information = normalized
                strongest_sensitive_match = sensitive_column

        correlation = round(min((uniqueness * 0.45) + (max_mutual_information * 0.55), 1.0), 4)
        severity = "low"
        if correlation >= 0.25:
            severity = "medium"
        if correlation >= 0.45:
            severity = "high"
        if correlation >= 0.65:
            severity = "critical"

        results.append(
            {
                "feature": column,
                "proxy_for": inferred_proxy,
                "correlation": correlation,
                "severity": severity,
                "matched_sensitive_attribute": strongest_sensitive_match,
                "recommended_action": (
                    "Review whether this feature is necessary, document the lawful basis, and consider masking "
                    "or excluding it from training if it creates indirect discrimination."
                ),
            }
        )

    return sorted(results, key=lambda item: item["correlation"], reverse=True)
