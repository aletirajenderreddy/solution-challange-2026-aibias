from __future__ import annotations

from typing import Any


def map_dpdp_compliance(report_data: dict[str, Any]) -> dict[str, Any]:
    violations = []
    recommendations = []
    if report_data.get("contains_personal_data", True):
        violations.append(
            {
                "title": "Personal data requires minimisation controls",
                "severity": "medium",
                "description": "The dataset appears to include personal or quasi-identifying attributes.",
                "recommendation": "Document necessity for each sensitive field and mask identifiers where possible.",
            }
        )
        recommendations.append("Mask or tokenize direct identifiers before analysis.")
    if not report_data.get("erasure_supported", False):
        violations.append(
            {
                "title": "Right to erasure workflow not evidenced",
                "severity": "high" if report_data.get("dpdp_strict_mode", False) else "medium",
                "description": "DPDP requires data principals to be able to withdraw consent and request erasure.",
                "recommendation": "Add deletion workflows and audit retention policies for uploaded files and reports.",
            }
        )
        recommendations.append("Add documented erasure and retention workflows.")
    return {
        "status": "at_risk" if violations else "compliant",
        "violations": violations,
        "recommendations": recommendations or ["Maintain consent logs and data minimisation records."],
    }


def map_sdg_scores(report_data: dict[str, Any]) -> dict[str, int]:
    fairness = int(report_data.get("fairness_score", 60))
    proxy_penalty = min(len(report_data.get("proxy_analysis", [])) * 3, 15)
    return {
        "sdg10_score": max(0, fairness - proxy_penalty),
        "sdg16_score": max(0, fairness - max(proxy_penalty // 2, 5)),
    }


def check_gdpr_compliance(report_data: dict[str, Any]) -> dict[str, Any]:
    violations = []
    if not report_data.get("right_to_erasure_supported", False):
        violations.append(
            {
                "title": "Right to erasure not implemented",
                "severity": "high",
                "description": "The platform should support deleting user data and derived reports on request.",
                "recommendation": "Expose delete workflows for datasets, reports, and audit logs where legally permitted.",
            }
        )
    if not report_data.get("lawful_basis_documented", False):
        violations.append(
            {
                "title": "Lawful basis metadata missing",
                "severity": "medium",
                "description": "GDPR requires a defined lawful basis for personal data processing.",
                "recommendation": "Capture purpose and legal basis metadata at upload time.",
            }
        )
    return {
        "status": "at_risk" if violations else "compliant",
        "violations": violations,
        "recommendations": ["Store legal basis metadata", "Provide subject access and deletion workflows"],
    }


def check_eu_ai_act(report_data: dict[str, Any]) -> dict[str, Any]:
    violations = []
    if not report_data.get("audit_trail", False):
        violations.append(
            {
                "title": "Audit trail unavailable",
                "severity": "high",
                "description": "High-risk AI systems require traceable technical documentation and event logs.",
                "recommendation": "Persist immutable audit events for every analysis, mitigation, and report download.",
            }
        )
    if not report_data.get("human_oversight_defined", False):
        violations.append(
            {
                "title": "Human oversight step missing",
                "severity": "medium",
                "description": "The EU AI Act expects meaningful human review for high-impact decisions.",
                "recommendation": "Add analyst sign-off before releasing or acting on high-risk audit outcomes.",
            }
        )
    return {
        "status": "at_risk" if violations else "compliant",
        "violations": violations,
        "recommendations": ["Persist immutable audit logs", "Add human oversight sign-off"],
    }
