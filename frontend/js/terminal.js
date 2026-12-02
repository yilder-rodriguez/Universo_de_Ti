/* =====================================================================
   UNIVERSO DE TI — terminal.js
   Una consola tipo hacker que "compila" el recuerdo y dibuja la foto
   (o un corazón, si no hay foto) con caracteres ASCII de colores.
   ===================================================================== */
import { esperar } from "./ui.js";

const RAMPA = " .,:;i1tfLCG08@";

/**
 * Muestra la terminal, escribe las líneas y dibuja el ASCII.
 * @param {object} op { imagen: HTMLImageElement|null, para: string, alSonar: fn }
 */
export async function correrTerminal({ imagen, para, alSonar = () => {} }) {
  const caja = document.querySelector("#terminal");
  const log = document.querySelector("#terminalLog");
  const lienzo = document.querySelector("#terminalArte");
  log.textContent = "";
  lienzo.getContext("2d").clearRect(0, 0, lienzo.width, lienzo.height);
  caja.classList.remove("oculto", "saliendo");
  caja.classList.add("visible");

  const linea = async (texto, { pausa = 260, clase = "" } = {}) => {
    const el = document.createElement("div");
    el.className = `terminal__linea ${clase}`;
    log.appendChild(el);
    for (let i = 1; i <= texto.length; i++) {
      el.textContent = texto.slice(0, i);
      if (i % 3 === 0) alSonar();
      await esperar(18);
    }
    await esperar(pausa);
    return el;
  };

  const pixeles = imagen ? "12.500" : "∞";
  await linea("> iniciando universo_de_ti.exe");
  await linea(`> destinatario: ${para}`, { clase: "rosa" });
  const barra = await linea(`> leyendo ${pixeles} píxeles de recuerdos  [          ]`, { pausa: 0 });
  for (let i = 1; i <= 10; i++) {
    barra.textContent = `> leyendo ${pixeles} píxeles de recuerdos  [${"█".repeat(i)}${" ".repeat(10 - i)}] ${i * 10}%`;
    await esperar(110);
  }
  await esperar(200);
  await linea(imagen ? "> convirtiendo recuerdo en caracteres..." : "> dibujando lo que siento...");

  await dibujarAscii(lienzo, imagen);

  await linea("> [OK] recuerdo compilado ♥", { clase: "ok", pausa: 1400 });
  if (imagen) await linea("> convirtiendo caracteres en estrellas...", { pausa: 900 });

  caja.classList.add("saliendo");
  await esperar(1100);
  caja.classList.remove("visible", "saliendo");
  caja.classList.add("oculto");
}

/* ---------- ASCII a color, revelado fila por fila ---------- */
async function dibujarAscii(lienzo, imagen) {
  const movil = window.innerWidth < 640;
  const COLS = movil ? 46 : 70;
  const FILAS = Math.round(COLS * 1.25 * 0.5);        // foto 4:5 y letras el doble de altas que anchas
  const fuente = movil ? 8 : 10;
  const anchoLetra = fuente * 0.62;
  const altoLetra = fuente * 1.22;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  lienzo.width = Math.ceil(COLS * anchoLetra * dpr);
  lienzo.height = Math.ceil(FILAS * altoLetra * dpr);
  lienzo.style.width = `${COLS * anchoLetra}px`;
  lienzo.style.height = `${FILAS * altoLetra}px`;
  const g = lienzo.getContext("2d");
  g.scale(dpr, dpr);
  g.font = `600 ${fuente}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
  g.textBaseline = "top";

  // muestras de color de cada celda
  const muestra = document.createElement("canvas");
  muestra.width = COLS;
  muestra.height = FILAS;
  const m = muestra.getContext("2d", { willReadFrequently: true });
  if (imagen) {
    m.drawImage(imagen, 0, 0, COLS, FILAS);
  } else {
    dibujarCorazon(m, COLS, FILAS);
  }
  const d = m.getImageData(0, 0, COLS, FILAS).data;

  for (let y = 0; y < FILAS; y++) {
    for (let x = 0; x < COLS; x++) {
      const k = (y * COLS + x) * 4;
      const r = d[k], gg = d[k + 1], b = d[k + 2];
      const lum = (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
      const ch = RAMPA[Math.min(RAMPA.length - 1, Math.floor(lum * RAMPA.length))];
      if (ch === " ") continue;
      // un poco más brillante para que se lea sobre negro
      g.fillStyle = `rgb(${Math.min(255, r * 1.25 + 20)},${Math.min(255, gg * 1.25 + 20)},${Math.min(255, b * 1.25 + 20)})`;
      g.fillText(ch, x * anchoLetra, y * altoLetra);
    }
    if (y % 2 === 1) await esperar(16);
  }
}

/* corazón para cuando no hay foto */
function dibujarCorazon(g, W, H) {
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = ((x / W) - 0.5) * 2.6;
      const v = -((y / H) - 0.45) * 2.6;
      const f = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
      if (f <= 0) {
        const k = (y * W + x) * 4;
        const brillo = 0.55 + 0.45 * (1 - Math.min(1, Math.hypot(u + 0.35, v - 0.35)));
        img.data[k] = 255 * brillo;
        img.data[k + 1] = 70 * brillo;
        img.data[k + 2] = 150 * brillo;
      }
    }
  }
  g.putImageData(img, 0, 0);
}
