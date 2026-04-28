import csv
import io
import json
import urllib.request
import zipfile

from fastapi import APIRouter, HTTPException
from fastapi.responses import RedirectResponse, Response

try:
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from services.supabase_service import supa

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/{audit_id}")
def get_report(audit_id: str):
    audit = supa.get_audit(audit_id)
    report = dict((audit or {}).get("full_report", {}) or {})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.setdefault("fairness_score", audit.get("fairness_score"))
    report.setdefault("risk_level", audit.get("risk_level"))
    report.setdefault("ai_provider", audit.get("ai_provider"))
    report.setdefault("pdf_url", audit.get("pdf_url"))
    report.setdefault("mitigation_applied", audit.get("mitigation_applied"))
    report.setdefault("mitigation_stage", audit.get("mitigation_stage"))
    return report


@router.get("/{audit_id}/pdf")
def get_pdf(audit_id: str):
    audit = supa.get_audit(audit_id)
    if not audit.get("pdf_url"):
        raise HTTPException(status_code=404, detail="PDF unavailable")
    return RedirectResponse(audit["pdf_url"])


@router.get("/{audit_id}/compliance-bundle")
def get_compliance_bundle(audit_id: str):
    audit = supa.get_audit(audit_id)
    report = dict((audit or {}).get("full_report", {}) or {})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        audit_trail = report.get("audit_trail_entries", [])
        csv_buffer = io.StringIO()
        writer = csv.DictWriter(csv_buffer, fieldnames=["step", "status", "completed_at"])
        writer.writeheader()
        for entry in audit_trail:
            writer.writerow(
                {
                    "step": entry.get("step", ""),
                    "status": entry.get("status", ""),
                    "completed_at": entry.get("completed_at", ""),
                }
            )
        archive.writestr("audit_trail.csv", csv_buffer.getvalue())
        archive.writestr("report_summary.json", json.dumps(report, default=str, indent=2))

        pdf_url = audit.get("pdf_url")
        if pdf_url:
            try:
                with urllib.request.urlopen(pdf_url, timeout=20) as pdf_response:  # noqa: S310
                    archive.writestr("fairsight_audit_report.pdf", pdf_response.read())
            except Exception:
                archive.writestr("report_link.txt", str(pdf_url))

    return Response(
        content=buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="fairsight-compliance-{audit_id}.zip"'},
    )
