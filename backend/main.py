from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

try:
    from backend.core.config import settings
    from backend.routers.audit_router import router as audit_router
    from backend.routers.chatbot_router import router as chatbot_router
    from backend.routers.fix_router import router as fix_router
    from backend.routers.report_router import router as report_router
    from backend.routers.whatif_router import router as whatif_router
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from core.config import settings
    from routers.audit_router import router as audit_router
    from routers.chatbot_router import router as chatbot_router
    from routers.fix_router import router as fix_router
    from routers.report_router import router as report_router
    from routers.whatif_router import router as whatif_router
    from services.supabase_service import supa

app = FastAPI(title="FairSight AI 3.0", version="3.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PUBLIC_PATHS = {"/health", "/docs", "/openapi.json", "/redoc"}


@app.middleware("http")
async def supabase_auth_middleware(request: Request, call_next):
    if request.method == "OPTIONS" or request.url.path in PUBLIC_PATHS:
        return await call_next(request)

    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return JSONResponse(status_code=401, content={"detail": "Missing Supabase bearer token"})

    token = auth_header.split(" ", 1)[1].strip()
    claims = supa.verify_jwt(token)
    if not claims:
        return JSONResponse(status_code=401, content={"detail": "Invalid or expired Supabase token"})

    request.state.user = claims
    request.state.access_token = token
    return await call_next(request)


app.include_router(audit_router)
app.include_router(report_router)
app.include_router(fix_router)
app.include_router(whatif_router)
app.include_router(chatbot_router)


@app.get("/health")
def health():
    return {"status": "ok", "version": "3.0"}
