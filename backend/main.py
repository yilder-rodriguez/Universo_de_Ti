"""
==============================================================================
  UNIVERSO 3D — backend/main.py
  API en FastAPI + SQLite:
    POST /api/dedicatorias        crea una dedicatoria y devuelve su link
    GET  /api/dedicatorias/{id}   devuelve la dedicatoria (y suma una visita)
    GET  /api/salud               para saber si el servidor está vivo
  Además sirve el frontend (la página 3D) en "/".

  Correr en local:
      pip install -r requirements.txt
      uvicorn backend.main:app --reload
==============================================================================
"""
import os
import secrets
import sqlite3
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

RAIZ = Path(__file__).resolve().parent.parent
FRONTEND = RAIZ / "frontend"
ESQUEMA = Path(__file__).resolve().parent / "schema.sql"
DB = Path(os.getenv("DB_PATH", RAIZ / "datos" / "universo.db"))



# ----------------------------------------------------------------------------
#  Base de datos
# ----------------------------------------------------------------------------
@contextmanager
def conexion():
    DB.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    finally:
        con.close()


@asynccontextmanager
async def ciclo_de_vida(_app):
    # al arrancar: crea las tablas si no existen
    with conexion() as con:
        con.executescript(ESQUEMA.read_text(encoding="utf-8"))
    yield


app = FastAPI(title="Universo 3D", version="1.0.0", lifespan=ciclo_de_vida)


# ----------------------------------------------------------------------------
#  Modelos
# ----------------------------------------------------------------------------
class NuevaDedicatoria(BaseModel):
    para: str = Field(min_length=1, max_length=40)
    de: str = Field(default="", max_length=40)
    mensaje: str = Field(default="eres mi universo entero", min_length=1, max_length=120)

    @field_validator("para", "de", "mensaje")
    @classmethod
    def limpiar(cls, v: str) -> str:
        return " ".join(v.split())          # quita espacios dobles y saltos de línea


# ----------------------------------------------------------------------------
#  Rutas
# ----------------------------------------------------------------------------
@app.get("/api/salud")
def salud():
    return {"ok": True}


@app.post("/api/dedicatorias", status_code=201)
def crear_dedicatoria(datos: NuevaDedicatoria, request: Request):
    if not datos.para:
        raise HTTPException(422, "El nombre no puede estar vacío")
    with conexion() as con:
        for _ in range(5):                      # por si el código ya existe
            codigo = secrets.token_urlsafe(5)[:7]
            try:
                con.execute(
                    "INSERT INTO dedicatorias (id, para, de, mensaje) VALUES (?, ?, ?, ?)",
                    (codigo, datos.para, datos.de, datos.mensaje),
                )
                break
            except sqlite3.IntegrityError:
                continue
        else:
            raise HTTPException(500, "No se pudo generar el código")
    url = str(request.base_url).rstrip("/") + f"/?d={codigo}"
    return {"id": codigo, "url": url}


@app.get("/api/dedicatorias/{codigo}")
def leer_dedicatoria(codigo: str):
    with conexion() as con:
        fila = con.execute("SELECT para, de, mensaje FROM dedicatorias WHERE id = ?", (codigo,)).fetchone()
        if not fila:
            raise HTTPException(404, "Dedicatoria no encontrada")
        con.execute("UPDATE dedicatorias SET visitas = visitas + 1 WHERE id = ?", (codigo,))
    return dict(fila)


# El frontend se sirve al final para que no tape las rutas /api
app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
