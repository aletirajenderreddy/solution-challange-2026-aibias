from __future__ import annotations

import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

try:
    from backend.services.counterfactual_service import run_batch_whatif, run_simulation
except ModuleNotFoundError:
    from services.counterfactual_service import run_batch_whatif, run_simulation

router = APIRouter(prefix="/whatif", tags=["whatif"])


class WhatIfRequest(BaseModel):
    row_data: dict
    changed_feature: str
    new_value: str | int | float | bool | None


class BatchWhatIfRequest(BaseModel):
    rows: list[dict]
    feature: str


@router.post("")
def whatif(body: WhatIfRequest):
    return run_simulation(body.row_data, body.changed_feature, body.new_value, None)


@router.post("/batch")
def batch(body: BatchWhatIfRequest):
    df = pd.DataFrame(body.rows)
    return run_batch_whatif(df, None, body.feature)
