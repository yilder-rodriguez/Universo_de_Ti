-- =====================================================================
--  UNIVERSO 3D — schema.sql
--  Base de datos SQLite para las dedicatorias personalizadas.
-- =====================================================================

CREATE TABLE IF NOT EXISTS dedicatorias (
    id          TEXT PRIMARY KEY,                         -- código corto del link (ej: a8F3kQ)
    para        TEXT NOT NULL CHECK (length(para) BETWEEN 1 AND 40),
    de          TEXT NOT NULL DEFAULT '' CHECK (length(de) <= 40),
    mensaje     TEXT NOT NULL CHECK (length(mensaje) BETWEEN 1 AND 120),
    visitas     INTEGER NOT NULL DEFAULT 0,
    creado_en   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_dedicatorias_creado ON dedicatorias (creado_en);

-- Vista útil para ver cuáles links se abren más
CREATE VIEW IF NOT EXISTS mas_vistas AS
SELECT id, para, de, visitas, creado_en
FROM dedicatorias
ORDER BY visitas DESC;
