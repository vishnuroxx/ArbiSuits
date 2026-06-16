import uvicorn
from fastapi import FastAPI
from .api.routes import router
from .config import settings

app = FastAPI(title=settings.app_name)
app.include_router(router)

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)