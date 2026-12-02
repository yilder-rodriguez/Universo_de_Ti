# =====================================================================
#  UNIVERSO 3D — Dockerfile
#  Para publicar en Railway, Render o cualquier servidor con Docker.
# =====================================================================
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DB_PATH=/app/datos/universo.db

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir fastapi "uvicorn[standard]"

COPY backend ./backend
COPY frontend ./frontend

EXPOSE 8000

# Railway pone el puerto en la variable PORT
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
