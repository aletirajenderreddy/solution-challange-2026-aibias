from __future__ import annotations

from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_audit_pdf(report_data: dict) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=28, rightMargin=28, topMargin=28, bottomMargin=28)
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="SectionTitle", parent=styles["Heading2"], textColor=colors.HexColor("#1A73E8")))
    story = [
        Paragraph("FairSight AI 3.0 Audit Report", styles["Title"]),
        Spacer(1, 12),
        Paragraph(report_data.get("executive_summary", "No executive summary."), styles["BodyText"]),
        Spacer(1, 8),
        Paragraph(
            f"Fairness score: {report_data.get('fairness_score', 0)}/100 | Risk: {report_data.get('risk_level', 'unknown').title()}",
            styles["BodyText"],
        ),
        Spacer(1, 12),
    ]

    dataset_summary = report_data.get("dataset_summary", {})
    summary_rows = [
        ["Rows", str(dataset_summary.get("rows", 0))],
        ["Columns", str(dataset_summary.get("columns", 0))],
        ["Sensitive features", ", ".join(dataset_summary.get("sensitive_cols", [])) or "None"],
        ["Missing value %", str(dataset_summary.get("missing_pct", 0))],
    ]
    story.extend(
        [
            Paragraph("Executive Summary", styles["SectionTitle"]),
            Table(summary_rows, colWidths=[140, 360]),
            Spacer(1, 12),
            Paragraph("Bias Metrics", styles["SectionTitle"]),
        ]
    )

    rows = [["Metric", "Value", "Severity"]]
    for group, metrics in report_data.get("metrics", {}).items():
        for metric_name, data in metrics.items():
            if not isinstance(data, dict) or "value" not in data:
                continue
            rows.append([f"{group}:{metric_name}", str(round(data.get("value", 0), 4)), data.get("severity", "-")])
    table = Table(rows)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1A73E8")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ]
        )
    )
    story.append(table)

    proxy_rows = [["Feature", "Proxy For", "Correlation", "Severity"]]
    for proxy in report_data.get("proxy_analysis", [])[:10]:
        proxy_rows.append(
            [
                proxy.get("feature", "-"),
                proxy.get("proxy_for", "-"),
                str(proxy.get("correlation", "-")),
                proxy.get("severity", "-"),
            ]
        )
    if len(proxy_rows) > 1:
        story.extend([Spacer(1, 14), Paragraph("Proxy Analysis", styles["SectionTitle"]), Table(proxy_rows)])

    shap_rows = [["Feature", "Importance"]]
    for item in report_data.get("shap", {}).get("top_features", [])[:10]:
        shap_rows.append([item.get("feature", "-"), str(round(item.get("importance", 0), 4))])
    if len(shap_rows) > 1:
        story.extend([Spacer(1, 14), Paragraph("SHAP Feature Importance", styles["SectionTitle"]), Table(shap_rows)])

    compliance_rows = [["Framework", "Status"]]
    for name, payload in (
        ("DPDP Act 2023", report_data.get("dpdp", {})),
        ("GDPR", report_data.get("gdpr", {})),
        ("EU AI Act", report_data.get("eu_ai_act", {})),
    ):
        compliance_rows.append([name, payload.get("status", "unknown")])
    story.extend([Spacer(1, 14), Paragraph("Compliance Snapshot", styles["SectionTitle"]), Table(compliance_rows)])

    mitigation_rows = [["Metric", "Before", "After", "Improvement"]]
    for row in report_data.get("mitigation_comparison", {}).get("rows", [])[:12]:
        mitigation_rows.append(
            [
                row.get("metric", "-"),
                str(row.get("before", "-")),
                str(row.get("after", "-")),
                str(row.get("improvement", "-")),
            ]
        )
    if len(mitigation_rows) > 1:
        story.extend(
            [
                Spacer(1, 14),
                Paragraph("Before vs After Mitigation", styles["SectionTitle"]),
                Table(mitigation_rows),
            ]
        )

    story.extend(
        [
            PageBreak(),
            Paragraph("FairSight Notes", styles["SectionTitle"]),
            Paragraph(
                "This report is decision support, not legal advice. Review sensitive features, proxy variables, "
                "and human oversight controls before deployment.",
                styles["BodyText"],
            ),
        ]
    )
    doc.build(story)
    return buffer.getvalue()
