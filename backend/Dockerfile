FROM python:3.12-slim

WORKDIR /backend

COPY requirements.txt .
RUN pip install --no-cache-dir -r ./requirements.txt

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "if [ \"$ENVIRONMENT\" = development ]; then alembic -c database/alembic.ini upgrade head && fastapi dev main.py --host 0.0.0.0 --port 8000; else fastapi run main.py --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips=*; fi"]
