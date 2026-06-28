from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv
import os

load_dotenv()


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "production"] = "development"
    app_name: str = "ArbiSuits"
    database_url: str = "postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits"
    allowed_origins: str = "http://localhost:5173"
    jwt_secret: str = os.getenv("JWT_SECRET")
    jwt_expire_days: int = 30

    @model_validator(mode="after")
    def _enforce_prod_secret(self) -> "Settings":
        # Fail closed: refuse to boot in production with a weak JWT secret.
        if self.environment == "production" and len(self.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters in production")
        return self


settings = Settings()
