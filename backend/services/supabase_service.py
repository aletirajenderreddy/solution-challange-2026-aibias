from __future__ import annotations

from datetime import datetime, timedelta, timezone
from io import BytesIO
from typing import Any
from uuid import uuid4

from supabase import Client, create_client

try:
    from backend.core.config import settings
except ModuleNotFoundError:
    from core.config import settings


class SupabaseService:
    def __init__(self) -> None:
        self.client: Client = create_client(settings.supabase_url, settings.supabase_service_role_key)
        self.bucket = settings.supabase_storage_bucket

    def verify_jwt(self, token: str) -> dict[str, Any] | None:
        try:
            response = self.client.auth.get_user(token)
            user = getattr(response, "user", None) or getattr(response, "data", None) or response
            if hasattr(user, "model_dump"):
                return user.model_dump()
            if isinstance(user, dict):
                return user
            return None
        except Exception:
            return None

    def _maybe_single(self, table: str, column: str, value: str) -> dict[str, Any] | None:
        try:
            data = self.client.table(table).select("*").eq(column, value).limit(1).execute().data
        except Exception:
            return None
        return data[0] if data else None

    def ensure_org_membership(self, user_id: str, org_id: str | None = None) -> str:
        profile = self._maybe_single("profiles", "id", user_id)
        if profile and profile.get("org_id"):
            return str(profile["org_id"])

        resolved_org_id = org_id or str(uuid4())
        existing_org = self._maybe_single("organisations", "id", resolved_org_id)
        if not existing_org:
            self.client.table("organisations").insert(
                {
                    "id": resolved_org_id,
                    "name": f"FairSight Org {resolved_org_id[:8]}",
                }
            ).execute()

        profile_payload = {
            "id": user_id,
            "org_id": resolved_org_id,
            "display_name": f"FairSight User {user_id[:6]}",
            "role": "analyst",
            "last_login_at": datetime.now(timezone.utc).isoformat(),
        }
        self.client.table("profiles").upsert(profile_payload).execute()
        return resolved_org_id

    def create_audit(self, org_id: str, user_id: str, use_case: str) -> str:
        resolved_org_id = self.ensure_org_membership(user_id=user_id, org_id=org_id)
        row = (
            self.client.table("audits")
            .insert(
                {
                    "org_id": resolved_org_id,
                    "user_id": user_id,
                    "use_case": use_case,
                    "status": "pending",
                    "progress_steps": [],
                }
            )
            .execute()
            .data[0]
        )
        return row["id"]

    def update_audit_status(self, audit_id: str, status: str, extra: dict[str, Any] | None = None) -> None:
        payload: dict[str, Any] = {"status": status}
        if status in {"completed", "failed"}:
            payload["completed_at"] = datetime.now(timezone.utc).isoformat()
        if extra:
            payload.update(extra)
        self.client.table("audits").update(payload).eq("id", audit_id).execute()
        self.record_audit_event(audit_id, f"audit_{status}", payload)

    def append_progress_step(self, audit_id: str, step_name: str, done: bool = False) -> None:
        current = list(self.get_audit(audit_id).get("progress_steps") or [])
        timestamp = datetime.now(timezone.utc).isoformat()
        updated = []
        replaced = False
        for step in current:
            if step.get("step") == step_name:
                updated.append({"step": step_name, "done": done, "ts": timestamp})
                replaced = True
            else:
                updated.append(step)
        if not replaced:
            updated.append({"step": step_name, "done": done, "ts": timestamp})
        self.client.table("audits").update({"progress_steps": updated}).eq("id", audit_id).execute()
        self.record_audit_event(audit_id, "progress_step", {"step": step_name, "done": done})

    def save_full_report(self, audit_id: str, report_dict: dict[str, Any], ai_provider: str) -> None:
        payload = {
            "full_report": report_dict,
            "fairness_score": report_dict.get("fairness_score"),
            "risk_level": report_dict.get("risk_level"),
            "bias_detected": report_dict.get("bias_detected", False),
            "mitigation_applied": report_dict.get("mitigation_applied", False),
            "mitigation_stage": report_dict.get("mitigation_stage"),
            "pre_mitigation_score": report_dict.get("pre_mitigation_score"),
            "ai_provider": ai_provider,
            "status": "completed",
            "completed_at": datetime.now(timezone.utc).isoformat(),
            "pdf_url": report_dict.get("pdf_url"),
        }
        self.client.table("audits").update(payload).eq("id", audit_id).execute()
        self.record_audit_event(audit_id, "report_saved", {"ai_provider": ai_provider, "risk_level": payload.get("risk_level")})

    def record_audit_event(self, audit_id: str, event_type: str, event_payload: dict[str, Any] | None = None) -> None:
        try:
            audit = self.get_audit(audit_id)
            if not audit:
                return
            self.client.table("audit_events").insert(
                {
                    "audit_id": audit_id,
                    "org_id": audit.get("org_id"),
                    "user_id": audit.get("user_id"),
                    "event_type": event_type,
                    "event_payload": event_payload or {},
                }
            ).execute()
        except Exception:
            # Audit events are useful for transparency but should never stop the core audit flow.
            return

    def get_audit(self, audit_id: str) -> dict[str, Any]:
        data = self.client.table("audits").select("*").eq("id", audit_id).limit(1).execute().data
        return data[0] if data else {}

    def list_audits(self, org_id: str, limit: int = 20) -> list[dict[str, Any]]:
        return (
            self.client.table("audits")
            .select("*")
            .eq("org_id", org_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
            .data
        )

    def upload_dataset_file(
        self,
        org_id: str,
        audit_id: str,
        file_bytes: bytes,
        filename: str = "dataset.csv",
        content_type: str = "text/csv",
    ) -> str:
        extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else "csv"
        path = f"{org_id}/{audit_id}/dataset.{extension}"
        self.client.storage.from_(self.bucket).upload(
            path=path,
            file=BytesIO(file_bytes),
            file_options={"content-type": content_type, "upsert": "true"},
        )
        public = self.client.storage.from_(self.bucket).get_public_url(path)
        self.client.table("audits").update({"dataset_url": public}).eq("id", audit_id).execute()
        self.record_audit_event(audit_id, "dataset_uploaded", {"path": path})
        return public

    def upload_csv(self, org_id: str, audit_id: str, file_bytes: bytes) -> str:
        return self.upload_dataset_file(
            org_id=org_id,
            audit_id=audit_id,
            file_bytes=file_bytes,
            filename="dataset.csv",
            content_type="text/csv",
        )

    def upload_pdf(self, org_id: str, audit_id: str, pdf_bytes: bytes) -> str:
        path = f"{org_id}/{audit_id}/report-{uuid4().hex}.pdf"
        self.client.storage.from_(self.bucket).upload(
            path=path,
            file=BytesIO(pdf_bytes),
            file_options={"content-type": "application/pdf", "upsert": "true"},
        )
        signed = self.client.storage.from_(self.bucket).create_signed_url(path, int(timedelta(hours=24).total_seconds()))
        if isinstance(signed, dict):
            url = signed.get("signedURL") or signed.get("signed_url") or ""
        else:
            url = getattr(signed, "signedURL", None) or getattr(signed, "signed_url", None) or ""
        self.client.table("audits").update({"pdf_url": url}).eq("id", audit_id).execute()
        self.record_audit_event(audit_id, "pdf_uploaded", {"path": path})
        return url

    def save_chatbot_session(
        self,
        session_id: str,
        messages: list[dict[str, Any]],
        user_id: str | None = None,
        org_id: str | None = None,
    ) -> None:
        payload: dict[str, Any] = {
            "id": session_id,
            "messages": messages,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        if user_id:
            payload["user_id"] = user_id
            payload["org_id"] = org_id or self.ensure_org_membership(user_id=user_id)
        self.client.table("chatbot_sessions").upsert(payload).execute()

    def get_dashboard_stats(self, org_id: str) -> dict[str, Any]:
        try:
            res = self.client.rpc("get_dashboard_stats", {"p_org_id": org_id}).execute().data
            return res[0] if isinstance(res, list) and res else (res or {})
        except Exception:
            audits = self.list_audits(org_id=org_id, limit=200)
            fairness_scores = [int(audit.get("fairness_score") or 0) for audit in audits if audit.get("fairness_score") is not None]
            return {
                "total_audits": len(audits),
                "avg_fairness_score": round(sum(fairness_scores) / len(fairness_scores), 2) if fairness_scores else 0,
                "high_risk_audits": len(
                    [audit for audit in audits if audit.get("risk_level") in {"high", "critical"}]
                ),
                "datasets_analysed": len(audits),
            }


supa = SupabaseService()
