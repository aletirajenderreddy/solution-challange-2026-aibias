from __future__ import annotations

import json
import time
from typing import Any

import google.generativeai as genai
from openai import OpenAI

try:
    from backend.core.config import settings
except ModuleNotFoundError:
    from core.config import settings


class AIService:
    def __init__(self) -> None:
        self.gemini = None
        self.openrouter = None
        if settings.gemini_api_key:
            genai.configure(api_key=settings.gemini_api_key)
            self.gemini = genai.GenerativeModel("gemini-1.5-flash")
        if settings.openrouter_api_key:
            self.openrouter = OpenAI(
                api_key=settings.openrouter_api_key,
                base_url="https://openrouter.ai/api/v1",
            )
        self.last_provider = "gemini"
        self.system_prompt = (
            "You are FairSight AI, an India-focused fairness and compliance assistant. "
            "Your domain is bias detection for hiring, lending, healthcare, and education systems in India. "
            "Always consider caste, pincode, religion, gender, age, disability, and other protected traits. "
            "Reference India DPDP Act 2023, GDPR, EU AI Act duties for high-risk AI, and SDG 10 plus SDG 16. "
            "Use plain language, avoid jargon, and explain findings so non-technical business users can act on them."
        )

    def _local_summary(self, payload: str) -> str:
        return (
            "FairSight generated a local summary because the external AI provider was unavailable. "
            "The audit indicates potential demographic disparities and recommends reviewing proxy variables, "
            "documenting DPDP and GDPR controls, and applying the suggested mitigation workflow. "
            f"Context snapshot: {payload[:280]}"
        )

    def _gemini_with_fallback(self, prompt: str) -> str:
        if self.gemini is None and self.openrouter is None:
            self.last_provider = "gemini"
            return self._local_summary(prompt)

        for i in range(3):
            try:
                if self.gemini is None:
                    break
                out = self.gemini.generate_content(f"{self.system_prompt}\n\n{prompt}")
                self.last_provider = "gemini"
                return (out.text or "").strip()
            except Exception as exc:  # noqa: BLE001
                msg = str(exc)
                if ("429" in msg or "503" in msg) and i < 2:
                    time.sleep(i + 1)
                    continue
                if "429" in msg or "503" in msg:
                    return self._deepseek(prompt)
                if i == 2:
                    return self._deepseek(prompt)
        return self._deepseek(prompt)

    def _deepseek(self, prompt: str) -> str:
        if self.openrouter is None:
            self.last_provider = "deepseek"
            return self._local_summary(prompt)
        try:
            res = self.openrouter.chat.completions.create(
                model="deepseek/deepseek-r1",
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": prompt},
                ],
            )
            self.last_provider = "deepseek"
            return (res.choices[0].message.content or "").strip()
        except Exception:
            self.last_provider = "deepseek"
            return self._local_summary(prompt)

    def generate_bias_narrative(self, audit_data: dict[str, Any], language: str) -> str:
        lang = "Hindi" if language == "hi" else "English"
        prompt = (
            f"Language={lang}. Write an executive bias audit narrative with sections: "
            "overall risk, disadvantaged groups, data quality, proxy features, compliance concerns, "
            "and next actions. Keep it concise and actionable. "
            f"Audit payload: {json.dumps(audit_data, default=str)[:12000]}"
        )
        return self._gemini_with_fallback(prompt)

    def generate_mitigation_advice(self, metrics: dict[str, Any]) -> str:
        prompt = (
            "Suggest mitigation options grouped into pre-processing, in-processing, and post-processing. "
            "Prioritise interventions that fit fairness metrics and proxy findings. "
            f"Metrics payload: {json.dumps(metrics, default=str)[:8000]}"
        )
        return self._gemini_with_fallback(prompt)

    def answer_chatbot(self, session_history: list, user_msg: str, page: str) -> str:
        prompt = (
            f"Current page: {page}\n"
            f"Conversation history: {json.dumps(session_history[-8:], default=str)}\n"
            f"User question: {user_msg}\n"
            "Answer in a supportive tone. If the question is about compliance or fairness metrics, "
            "explain the concept in simple terms and mention any practical next step."
        )
        return self._gemini_with_fallback(prompt)


ai_service = AIService()
