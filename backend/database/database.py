from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from ..config import settings


engine = create_async_engine(settings.database_url, pool_pre_ping=True)
# Create an async session factory that returns a session when called.
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


# This function yields AsyncSession objects and returns nothing when done.
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as db:
        yield db
