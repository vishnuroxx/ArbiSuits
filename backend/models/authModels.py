from pydantic import BaseModel, EmailStr, Field, field_validator


class _EmailModel(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, v: str) -> str:
        return v.lower()


class RegisterRequest(_EmailModel):
    password: str = Field(min_length=8, max_length=128)
    username: str | None = None


class LoginRequest(_EmailModel):
    password: str = Field(max_length=128)
