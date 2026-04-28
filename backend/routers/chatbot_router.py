from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import BaseModel

try:
    from backend.services.ai_service import ai_service
    from backend.services.supabase_service import supa
except ModuleNotFoundError:
    from services.ai_service import ai_service
    from services.supabase_service import supa

router = APIRouter(prefix="/chatbot", tags=["chatbot"])


class ChatbotRequest(BaseModel):
    session_id: str
    message: str
    current_page: str = "dashboard"
    history: list[dict] = []


@router.post("")
def chatbot(request: Request, body: ChatbotRequest):
    history = list(body.history)
    response = ai_service.answer_chatbot(history, body.message, body.current_page)
    history.extend(
        [
            {"role": "user", "content": body.message},
            {"role": "assistant", "content": response},
        ]
    )
    user_id = request.state.user.get("id") or request.state.user.get("sub")
    org_id = supa.ensure_org_membership(user_id=user_id) if user_id else None
    supa.save_chatbot_session(body.session_id, history, user_id=user_id, org_id=org_id)
    return {"response": response, "session_id": body.session_id, "provider": ai_service.last_provider}
