from __future__ import annotations

import itertools
import time
from typing import Any

import pandas as pd


def detect_intersectional_bias(df: pd.DataFrame, target: str, sensitive_cols: list[str], depth: int = 2) -> list[dict[str, Any]]:
    start = time.time()
    if target not in df.columns or not sensitive_cols:
        return []
    working = df.copy()
    if not pd.api.types.is_numeric_dtype(working[target]):
        codes, _ = pd.factorize(working[target].fillna("missing").astype(str), sort=True)
        working[target] = (pd.Series(codes, index=working.index) > pd.Series(codes).median()).astype(int)
    else:
        working[target] = pd.to_numeric(working[target], errors="coerce").fillna(0)
    valid_sensitive_cols = [col for col in sensitive_cols if col in working.columns]
    baseline = float(working[target].mean()) if len(working) else 0.0
    findings: list[dict[str, Any]] = []
    for d in range(1, min(depth, len(valid_sensitive_cols)) + 1):
        for combo in itertools.combinations(valid_sensitive_cols, d):
            if time.time() - start > 30:
                return sorted(findings, key=lambda x: abs(x["gap"]), reverse=True)[:5]
            grouped = working.groupby(list(combo), dropna=False)[target].mean().reset_index()
            for _, row in grouped.iterrows():
                out_rate = float(row[target])
                findings.append(
                    {
                        "group_combo": {c: row[c] for c in combo},
                        "outcome_rate": out_rate,
                        "baseline_rate": baseline,
                        "gap": out_rate - baseline,
                        "severity": "high" if abs(out_rate - baseline) > 0.15 else "medium" if abs(out_rate - baseline) > 0.08 else "low",
                    }
                )
    return sorted(findings, key=lambda x: abs(x["gap"]), reverse=True)[:5]
