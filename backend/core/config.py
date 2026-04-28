from __future__ import annotations

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = BASE_DIR.parent
ENV_FILES = tuple(
    str(path)
    for path in (
        BASE_DIR / ".env",
        PROJECT_DIR / ".env",
    )
    if path.exists()
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILES or (".env",),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    supabase_storage_bucket: str = "fairsight-files"

    gemini_api_key: str = ""
    openrouter_api_key: str = ""
    secret_key: str

    dpdp_strict_mode: bool = False
    max_intersection_depth: int = 2
    backend_cors_origins: str = (
        "http://localhost:3000,http://localhost:5000,http://localhost:8000,"
        "http://localhost:8080,http://localhost:5173,http://localhost:4173"
    )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]


settings = Settings()
