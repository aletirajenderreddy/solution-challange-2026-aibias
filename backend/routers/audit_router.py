from __future__ import annotations

import json
from io import BytesIO

import pandas as pd

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, Request, UploadFile

try:
    from backend.services.pipeline import run_pipeline
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from services.pipeline import run_pipeline
    from services.supabase_service import supa

router = APIRouter(prefix="/audits", tags=["audits"])


def _read_remote_dataset(dataset_url: str, source_format: str) -> pd.DataFrame:
    normalized = (source_format or "csv").strip().lower()
    if normalized == "json" or dataset_url.lower().endswith(".json"):
        return pd.read_json(dataset_url)
    return pd.read_csv(dataset_url)


@router.post("/dataset")
async def upload_dataset(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    config: str = Form(...),
):
    cfg = json.loads(config)
    user_id = request.state.user.get("id") or request.state.user.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Unable to resolve the authenticated user.")
    org_id = supa.ensure_org_membership(user_id=user_id, org_id=cfg.get("org_id"))
    audit_id = supa.create_audit(org_id, user_id, cfg.get("use_case", "Other"))
    content = await file.read()
    file_name = file.filename or "dataset.csv"
    extension = file_name.rsplit(".", 1)[-1].lower() if "." in file_name else "csv"
    cfg["source_format"] = cfg.get("source_format") or extension
    content_type = "application/json" if extension == "json" else (file.content_type or "text/csv")
    supa.upload_dataset_file(org_id, audit_id, content, filename=file_name, content_type=content_type)
    background_tasks.add_task(run_pipeline, audit_id, org_id, user_id, content, cfg)
    return {"audit_id": audit_id}


@router.get("/{audit_id}")
def get_audit(audit_id: str):
    row = supa.get_audit(audit_id)
    if not row:
        raise HTTPException(status_code=404, detail="Audit not found")
    return row


@router.get("")
def list_audits(request: Request, org_id: str | None = None, limit: int = 20):
    user_id = request.state.user.get("id") or request.state.user.get("sub")
    resolved_org_id = org_id or supa.ensure_org_membership(user_id=user_id)
    return supa.list_audits(resolved_org_id, limit)


@router.delete("/{audit_id}")
def delete_audit(audit_id: str):
    supa.client.table("audits").delete().eq("id", audit_id).execute()
    return {"deleted": True}


@router.post("/rerun/{audit_id}")
def rerun_audit(request: Request, audit_id: str, background_tasks: BackgroundTasks):
    row = supa.get_audit(audit_id)
    if not row:
        raise HTTPException(status_code=404, detail="Audit not found")
    dataset_url = row.get("dataset_url")
    if not dataset_url:
        raise HTTPException(status_code=400, detail="The original dataset is not available for rerun.")

    cfg = (row.get("full_report") or {}).get("config") or {}
    cfg["use_case"] = row.get("use_case", "Other")
    user_id = request.state.user.get("id") or request.state.user.get("sub")
    org_id = row.get("org_id") or supa.ensure_org_membership(user_id=user_id)
    try:
        rerun_frame = _read_remote_dataset(dataset_url, cfg.get("source_format", "csv"))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to reload the original dataset: {exc}") from exc
    if cfg.get("source_format", "csv") == "json":
        csv_bytes = rerun_frame.to_json(orient="records").encode("utf-8")
    else:
        csv_bytes = rerun_frame.to_csv(index=False).encode("utf-8")
    supa.update_audit_status(audit_id, "pending", {"progress_steps": []})
    background_tasks.add_task(run_pipeline, audit_id, org_id, user_id, csv_bytes, cfg)
    return {"audit_id": audit_id, "queued": True}
