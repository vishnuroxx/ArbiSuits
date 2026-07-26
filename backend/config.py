from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "production"] = "development"
    app_name: str = "ArbiSuits"
    database_url: str = "postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits"
    allowed_origins: str = "http://localhost:5173"
    jwt_secret: str
    jwt_expire_days: int = 30

    @model_validator(mode="after")
    def _finalize(self) -> "Settings":
        # Render hands out postgres://|postgresql:// URLs; SQLAlchemy's async engine needs the asyncpg driver.
        for prefix in ("postgresql://", "postgres://"):
            if self.database_url.startswith(prefix):
                self.database_url = "postgresql+asyncpg://" + self.database_url[len(prefix):]
                break
        if len(self.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters")
        if self.environment == "production" and "localhost" in self.allowed_origins:
            raise ValueError("ALLOWED_ORIGINS must be your deployed frontend URL in production, not localhost")
        return self


settings = Settings()
