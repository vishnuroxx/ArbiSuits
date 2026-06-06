from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "ArbiSuits"
    
    class Config:
        env_file = ".env"

settings = Settings()
