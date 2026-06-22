from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"  # "development" | "production"
    app_name: str = "ArbiSuits"
    database_url: str = "postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits"
    allowed_origins: str = "http://localhost:5173"

settings = Settings()
