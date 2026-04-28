from __future__ import annotations

from io import BytesIO
from typing import Any

import pandas as pd

try:
    from backend.core.config import settings
    from backend.services.ai_service import ai_service
    from backend.services.bias_detector import build_surrogate_model, compute_all_metrics
    from backend.services.compliance_mapper import (
        check_eu_ai_act,
        check_gdpr_compliance,
        map_dpdp_compliance,
        map_sdg_scores,
    )
    from backend.services.counterfactual_service import build_whatif_index
    from backend.services.intersectional_detector import detect_intersectional_bias
    from backend.services.pdf_generator import generate_audit_pdf
    from backend.services.proxy_detector import detect_india_proxies
    from backend.services.shap_explainer import explain_model
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from core.config import settings
    from services.ai_service import ai_service
    from services.bias_detector import build_surrogate_model, compute_all_metrics
    from services.compliance_mapper import (
        check_eu_ai_act,
        check_gdpr_compliance,
        map_dpdp_compliance,
        map_sdg_scores,
    )
    from services.counterfactual_service import build_whatif_index
    from services.intersectional_detector import detect_intersectional_bias
    from services.pdf_generator import generate_audit_pdf
    from services.proxy_detector import detect_india_proxies
    from services.shap_explainer import explain_model
    from services.supabase_service import supa

PIPELINE_STEPS = [
    "Validating dataset schema",
    "Detecting India-specific proxy patterns",
    "Computing fairlearn fairness metrics",
    "Running SHAP explainability analysis",
    "Detecting intersectional bias combinations",
    "Mapping compliance: DPDP Act 2023 + GDPR + SDG 10/16",
    "Generating AI narrative (Gemini / DeepSeek)",
    "Building counterfactual what-if index",
    "Generating PDF audit report",
    "Saving results to Supabase",
]


def _load_dataset(file_bytes: bytes, source_format: str) -> pd.DataFrame:
    normalized = (source_format or "csv").strip().lower()
    if normalized == "json":
        return pd.read_json(BytesIO(file_bytes))
    return pd.read_csv(BytesIO(file_bytes))


def _detect_sensitive_columns(df: pd.DataFrame, provided: list[str]) -> list[str]:
    sensitive_tokens = (
        "gender",
        "sex",
        "caste",
        "religion",
        "faith",
        "age",
        "pincode",
        "zip",
        "postal",
        "district",
        "language",
        "surname",
        "tribe",
        "ethnicity",
    )
    auto_detected = [
        column
        for column in df.columns
        if any(token in column.lower() for token in sensitive_tokens)
    ]
    merged = []
    for column in [*provided, *auto_detected]:
        if column in df.columns and column not in merged:
            merged.append(column)
    return merged


def _dataset_summary(df: pd.DataFrame, target_col: str, sensitive_cols: list[str]) -> dict[str, Any]:
    missing_pct = round(float(df.isna().mean().mean() * 100), 2) if len(df.columns) else 0.0
    target_distribution = (
        df[target_col].fillna("missing").astype(str).value_counts(normalize=True).mul(100).round(2).to_dict()
        if target_col in df.columns
        else {}
    )
    class_imbalance = 0.0
    if target_distribution:
        rates = list(target_distribution.values())
        class_imbalance = round(float(max(rates) - min(rates)), 2)
    skewed_features = []
    for column in df.select_dtypes(include=["number"]).columns[:12]:
        skew_value = float(df[column].dropna().skew()) if df[column].dropna().shape[0] > 2 else 0.0
        if abs(skew_value) > 1:
            skewed_features.append({"feature": column, "skew": round(skew_value, 4)})
    distributions = []
    for column in df.columns[:8]:
        distributions.append(
            {
                "column": column,
                "top_values": df[column].fillna("missing").astype(str).value_counts().head(6).to_dict(),
            }
        )
    return {
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "target_col": target_col,
        "sensitive_cols": sensitive_cols,
        "missing_pct": missing_pct,
        "target_distribution": target_distribution,
        "class_imbalance": class_imbalance,
        "skewed_features": skewed_features,
        "distributions": distributions,
        "preview_rows": df.head(5).replace({pd.NA: None}).to_dict(orient="records"),
    }


def _score_from_metrics(metrics: dict[str, Any]) -> int:
    sev_score = {"low": 0, "medium": 1, "high": 2, "critical": 3}
    vals = [
        sev_score.get(data.get("severity", "medium"), 1)
        for group in metrics.values()
        for data in group.values()
        if isinstance(data, dict) and "severity" in data
    ]
    avg = sum(vals) / max(len(vals), 1)
    return max(0, min(100, int(100 - avg * 25)))


def run_pipeline(audit_id: str, org_id: str, user_id: str, csv_bytes: bytes, config: dict[str, Any]) -> None:
    try:
        supa.update_audit_status(audit_id, "processing", {"error_message": None, "progress_steps": []})
        df = _load_dataset(csv_bytes, config.get("source_format", "csv"))
        max_sample_size = int(config.get("max_sample_size", len(df) or 1))
        if len(df) > max_sample_size > 0:
            df = df.sample(n=max_sample_size, random_state=42).reset_index(drop=True)

        target_col = config.get("target_col")
        if target_col not in df.columns:
            raise ValueError("The selected target column was not found in the uploaded dataset.")
        sensitive_cols = _detect_sensitive_columns(df, config.get("sensitive_cols", []))
        dataset_summary = _dataset_summary(df, target_col=target_col, sensitive_cols=sensitive_cols)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[0], True)

        proxies = detect_india_proxies(df)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[1], True)

        metrics = compute_all_metrics(df, target_col, sensitive_cols)
        _, _, surrogate_model = build_surrogate_model(df=df, target_col=target_col, sensitive_cols=sensitive_cols)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[2], True)

        shap_frame = df.drop(columns=[target_col], errors="ignore")
        if config.get("enable_shap", True):
            shap_info = explain_model({"estimator": surrogate_model}, shap_frame, shap_frame.columns.tolist())
        else:
            shap_info = {
                "top_features": [],
                "sample_size": int(len(shap_frame)),
                "enabled": False,
                "note": "SHAP analysis was disabled for this audit run.",
            }
        supa.append_progress_step(audit_id, PIPELINE_STEPS[3], True)

        intersectional = detect_intersectional_bias(
            df=df,
            target=target_col,
            sensitive_cols=sensitive_cols,
            depth=min(int(config.get("intersectional_depth", settings.max_intersection_depth)), settings.max_intersection_depth),
        )
        supa.append_progress_step(audit_id, PIPELINE_STEPS[4], True)

        score = _score_from_metrics(metrics)
        risk = "low" if score >= 85 else "medium" if score >= 70 else "high" if score >= 50 else "critical"
        draft = {
            "audit_id": audit_id,
            "org_id": org_id,
            "user_id": user_id,
            "use_case": config.get("use_case", "Other"),
            "config": {
                "target_col": target_col,
                "sensitive_cols": sensitive_cols,
                "language": config.get("language", "en"),
                "intersectional_depth": config.get("intersectional_depth", settings.max_intersection_depth),
                "enable_shap": config.get("enable_shap", True),
                "enable_mitigation": config.get("enable_mitigation", False),
                "mitigation_stage": config.get("mitigation_stage"),
            },
            "dataset_summary": dataset_summary,
            "metrics": metrics,
            "proxy_analysis": proxies,
            "shap": shap_info,
            "intersectional": intersectional,
            "fairness_score": score,
            "risk_level": risk,
            "bias_detected": risk in {"high", "critical"},
            "contains_personal_data": bool(sensitive_cols),
            "audit_trail": True,
            "right_to_erasure_supported": False,
            "lawful_basis_documented": False,
            "erasure_supported": False,
            "human_oversight_defined": False,
            "dpdp_strict_mode": settings.dpdp_strict_mode,
            "analysis_techniques": [
                "Statistical Parity Difference",
                "Equal Opportunity Difference",
                "Disparate Impact Ratio",
                "False Positive Rate Difference",
                "False Negative Rate Difference",
                "Proxy Detection",
                "Intersectional Bias Analysis",
                "SHAP Feature Importance",
                "Counterfactual What-If Index",
            ],
            "audit_trail_entries": [
                {"step": step, "status": "completed", "completed_at": pd.Timestamp.utcnow().isoformat()}
                for step in PIPELINE_STEPS
            ],
        }
        draft["dpdp"] = map_dpdp_compliance(draft)
        draft["gdpr"] = check_gdpr_compliance(draft)
        draft["eu_ai_act"] = check_eu_ai_act(draft)
        draft["sdg"] = map_sdg_scores(draft)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[5], True)

        draft["executive_summary"] = ai_service.generate_bias_narrative(draft, config.get("language", "en"))
        draft["mitigation_advice"] = ai_service.generate_mitigation_advice(metrics)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[6], True)

        draft["whatif_index"] = build_whatif_index(df, surrogate_model, sensitive_cols)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[7], True)

        pdf = generate_audit_pdf(draft)
        draft["pdf_url"] = supa.upload_pdf(org_id, audit_id, pdf)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[8], True)

        supa.save_full_report(audit_id, draft, ai_service.last_provider)
        supa.append_progress_step(audit_id, PIPELINE_STEPS[9], True)
    except Exception as exc:
        supa.update_audit_status(
            audit_id,
            "failed",
            {"error_message": str(exc)},
        )
        raise
