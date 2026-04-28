from __future__ import annotations

import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

try:
    from backend.services.bias_detector import build_surrogate_model, compute_all_metrics
    from backend.services.mitigation_service import mitigation_service
    from backend.services.pdf_generator import generate_audit_pdf
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from services.bias_detector import build_surrogate_model, compute_all_metrics
    from services.mitigation_service import mitigation_service
    from services.pdf_generator import generate_audit_pdf
    from services.supabase_service import supa

router = APIRouter(prefix="/fix", tags=["fix"])


class FixRequest(BaseModel):
    audit_id: str
    stage: str
    method: str
    config: dict = {}


def _score_from_metrics(metrics: dict) -> int:
    severity_points = {"low": 0, "medium": 1, "high": 2, "critical": 3}
    values = [
        severity_points.get(metric.get("severity", "medium"), 1)
        for group in metrics.values()
        for metric in group.values()
        if isinstance(metric, dict) and "severity" in metric
    ]
    average = sum(values) / max(len(values), 1)
    return max(0, min(100, int(100 - average * 25)))


def _first_sensitive_series(df: pd.DataFrame, sensitive_cols: list[str]) -> pd.Series:
    for column in sensitive_cols:
        if column in df.columns:
            return df[column].fillna("unknown").astype(str)
    return pd.Series(["all"] * len(df), index=df.index, dtype="object")


def _read_remote_dataset(dataset_url: str, source_format: str) -> pd.DataFrame:
    normalized = (source_format or "csv").strip().lower()
    if normalized == "json" or dataset_url.lower().endswith(".json"):
        return pd.read_json(dataset_url)
    return pd.read_csv(dataset_url)


@router.post("/apply")
def apply_fix(body: FixRequest):
    audit_id = body.audit_id
    stage = body.stage
    method = body.method
    audit = supa.get_audit(audit_id)
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    report = audit.get("full_report") or {}
    original = report.get("metrics", {})
    target_col = report.get("config", {}).get("target_col")
    sensitive_cols = report.get("config", {}).get("sensitive_cols", [])
    dataset_url = audit.get("dataset_url")
    if not dataset_url or not target_col:
        comparison = mitigation_service.compare_before_after(original, original)
        return {
            "new_fairness_score": audit.get("fairness_score", 0),
            "comparison_table": comparison,
            "note": "Dataset or target not available for rerun.",
        }

    df = _read_remote_dataset(dataset_url, report.get("config", {}).get("source_format", "csv"))
    if stage == "pre":
        mitigated_df = mitigation_service.apply_preprocessing(df, target_col, method)
        new_metrics = compute_all_metrics(mitigated_df, target_col, sensitive_cols)
    elif stage == "in":
        y_true, _, _ = build_surrogate_model(df=df, target_col=target_col, sensitive_cols=sensitive_cols)
        feature_frame = pd.get_dummies(df.drop(columns=[target_col], errors="ignore"), dummy_na=True)
        sensitive = _first_sensitive_series(df, sensitive_cols)
        fair_model = mitigation_service.apply_inprocessing(feature_frame, y_true, sensitive, method)
        adjusted_predictions = fair_model.predict(feature_frame)
        evaluation_frame = df.copy()
        evaluation_frame["prediction_adjusted"] = adjusted_predictions
        new_metrics = compute_all_metrics(evaluation_frame, target_col, sensitive_cols)
    elif stage == "post":
        _, baseline_predictions, estimator = build_surrogate_model(df=df, target_col=target_col, sensitive_cols=sensitive_cols)
        feature_frame = df.drop(columns=[target_col], errors="ignore")
        if estimator is not None and hasattr(estimator, "predict_proba"):
            probabilities = estimator.predict_proba(feature_frame)[:, 1]
        else:
            probabilities = baseline_predictions
        sensitive = _first_sensitive_series(df, sensitive_cols)
        adjusted_predictions = mitigation_service.apply_postprocessing(baseline_predictions, probabilities, sensitive)
        evaluation_frame = df.copy()
        evaluation_frame["prediction_adjusted"] = adjusted_predictions
        new_metrics = compute_all_metrics(evaluation_frame, target_col, sensitive_cols)
    else:
        raise HTTPException(status_code=400, detail="Unsupported mitigation stage.")

    comparison = mitigation_service.compare_before_after(original, new_metrics)
    new_fairness_score = _score_from_metrics(new_metrics)
    report["metrics_after_mitigation"] = new_metrics
    report["mitigation_comparison"] = comparison
    report["mitigation_applied"] = True
    report["mitigation_stage"] = stage
    report["pre_mitigation_score"] = audit.get("fairness_score")
    report["fairness_score"] = new_fairness_score
    report["risk_level"] = "low" if new_fairness_score >= 85 else "medium" if new_fairness_score >= 70 else "high" if new_fairness_score >= 50 else "critical"
    report["bias_detected"] = report["risk_level"] in {"high", "critical"}
    pdf_bytes = generate_audit_pdf(report)
    report["pdf_url"] = supa.upload_pdf(str(audit.get("org_id")), audit_id, pdf_bytes)
    supa.client.table("audits").update(
        {
            "full_report": report,
            "fairness_score": new_fairness_score,
            "risk_level": report["risk_level"],
            "mitigation_applied": True,
            "mitigation_stage": stage,
            "pre_mitigation_score": audit.get("fairness_score"),
            "pdf_url": report["pdf_url"],
            "status": "completed",
        }
    ).eq("id", audit_id).execute()
    supa.record_audit_event(
        audit_id,
        "mitigation_applied",
        {"stage": stage, "method": method, "new_fairness_score": new_fairness_score},
    )
    return {
        "new_fairness_score": new_fairness_score,
        "comparison_table": comparison,
        "stage": stage,
        "method": method,
    }
