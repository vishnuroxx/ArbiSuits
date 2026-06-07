from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    app_name: str = "ArbiSuits"
    database_url: str = "postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits"

settings = Settings()
