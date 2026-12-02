#!/usr/bin/env bash
# =====================================================================
#  UNIVERSO 3D — iniciar.sh
#  Prepara todo y levanta el servidor con un solo comando:
#      bash scripts/iniciar.sh
# =====================================================================
set -euo pipefail

cd "$(dirname "$0")/.."
PUERTO="${PUERTO:-8000}"

echo "✦ Universo 3D"

# 1) entorno virtual de Python
if [ ! -d "venv" ]; then
  echo "→ Creando entorno virtual..."
  python3 -m venv venv
fi
# shellcheck disable=SC1091
source venv/bin/activate

# 2) dependencias
echo "→ Instalando dependencias..."
pip install -q -r requirements.txt

# 3) sonidos (solo si faltan)
if [ ! -f "frontend/audio/boom.mp3" ]; then
  echo "→ Generando sonidos..."
  python scripts/generar_sonidos.py
fi

# 4) servidor
echo ""
echo "✓ Abre en el navegador:  http://localhost:${PUERTO}"
echo "✓ Crear un link:         http://localhost:${PUERTO}/crear.html"
echo "  (Ctrl + C para apagar)"
echo ""
exec uvicorn backend.main:app --host 0.0.0.0 --port "${PUERTO}" --reload
