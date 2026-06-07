"""This execution script runs during migrations to establish 
the database connection and loads Python ORM metadata. env.py
is alembic's migration runner file. It tells alembic:
1. Which database should I connect to?
2. Which SQLAlchemy models should I compare against?
"""

import asyncio
from logging.config import fileConfig # Loads logging settings from alembic.ini.

from alembic import context
from config import settings
from models.databaseModels import Base
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config # Creates an async SQLAlchemy engine from Alembic config.

config = context.config
# Overwrite database URL in alembic's configuration.
config.set_main_option("sqlalchemy.url", settings.database_url)

# Initilaise alembic logging.
if config.config_file_name:
    fileConfig(config.config_file_name)


target_metadata = Base.metadata



# Defines what to do in offline mode. Offline mode means Alembic generates SQL without directly connecting to the database.
def run_migrations_offline():
    context.configure(url=settings.database_url, target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection):
    # Configure alembic migration environment for online mode.
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online():
    # Build an async engine.
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    # Connects to database by building an async connection from the async engine.
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
