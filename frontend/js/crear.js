/* =====================================================================
   UNIVERSO DE TI — crear.js
   1. Recorta y achica la foto EN EL DISPOSITIVO (nunca se sube).
   2. Mete foto + textos dentro del link (después del #).
   3. Ofrece compartir, copiar, WhatsApp y QR (si el link cabe).
   ===================================================================== */
import { codificar, armarLink, LIMITES } from "./enlace.js";

const $ = (s) => document.querySelector(s);
const FOTO_W = 100;          // tamaño final de la foto dentro del link
const FOTO_H = 125;
const MAX_BYTES_FOTO = 9000;
const MAX_QR = 2000;         // un QR no aguanta links más largos

/* =====================================================================
   CONTADORES Y SUGERENCIAS
   ===================================================================== */
for (const [id, cont] of [["para", "cPara"], ["mensaje", "cMensaje"], ["de", "cDe"]]) {
  const el = $(`#${id}`);
  const max = LIMITES[id];
  const actualizar = () => ($(`#${cont}`).textContent = `${el.value.length}/${max}`);
  el.addEventListener("input", actualizar);
  actualizar();
}

$("#sugerencias").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("#mensaje").value = b.textContent;
  $("#mensaje").dispatchEvent(new Event("input"));
  for (const x of $("#sugerencias").children) x.classList.toggle("activa", x === b);
});

$("#fecha").max = new Date().toISOString().slice(0, 10);

/* =====================================================================
   RECORTE DE LA FOTO (arrastrar + zoom)
   ===================================================================== */
const lienzo = $("#lienzoRecorte");
const ctx = lienzo.getContext("2d");
const recorte = { img: null, zoom: 1, x: 0, y: 0 };   // x, y = desplazamiento en px del lienzo

function ajustarLienzo() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = lienzo.clientWidth || 280;
  lienzo.width = Math.round(w * dpr);
  lienzo.height = Math.round(w * 1.25 * dpr);
}

/** escala para que la foto cubra todo el marco 4:5 */
function escalaBase(W, H) {
  return Math.max(W / recorte.img.width, H / recorte.img.height);
}

function limitar(W, H) {
  const esc = escalaBase(W, H) * recorte.zoom;
  const sobraX = Math.max(0, (recorte.img.width * esc - W) / 2);
  const sobraY = Math.max(0, (recorte.img.height * esc - H) / 2);
  recorte.x = Math.min(sobraX, Math.max(-sobraX, recorte.x));
  recorte.y = Math.min(sobraY, Math.max(-sobraY, recorte.y));
}

/** dibuja la foto recortada en cualquier canvas (preview o el final de 100×125) */
function dibujarRecorte(g, W, H, factor = 1) {
  const esc = escalaBase(W, H) * recorte.zoom;
  const w = recorte.img.width * esc;
  const h = recorte.img.height * esc;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = "high";
  g.drawImage(recorte.img, (W - w) / 2 + recorte.x * factor, (H - h) / 2 + recorte.y * factor, w, h);
}

function pintar() {
  if (!recorte.img) return;
  limitar(lienzo.width, lienzo.height);
  dibujarRecorte(ctx, lienzo.width, lienzo.height);
}

async function cargarFoto(archivo) {
  if (!archivo || !archivo.type.startsWith("image/")) return mostrarError("Ese archivo no es una imagen.");
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    recorte.img = img;
    recorte.zoom = 1;
    recorte.x = recorte.y = 0;
    $("#zoom").value = 1;
    $("#zonaFoto").hidden = true;
    $("#recorte").hidden = false;
    ajustarLienzo();
    pintar();
    mostrarError("");
  } catch {
    mostrarError("No pude abrir esa foto. Prueba con otra (JPG o PNG).");
  }
}

$("#inputFoto").addEventListener("change", (e) => {
  cargarFoto(e.target.files[0]);
  e.target.value = "";
});

// arrastrar y soltar en PC
const zona = $("#zonaFoto");
zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("arrastrando"); });
zona.addEventListener("dragleave", () => zona.classList.remove("arrastrando"));
zona.addEventListener("drop", (e) => {
  e.preventDefault();
  zona.classList.remove("arrastrando");
  cargarFoto(e.dataTransfer.files[0]);
});

$("#zoom").addEventListener("input", (e) => {
  recorte.zoom = Number(e.target.value);
  pintar();
});

let arrastre = null;
lienzo.addEventListener("pointerdown", (e) => {
  arrastre = { x: e.clientX, y: e.clientY, ox: recorte.x, oy: recorte.y };
  lienzo.setPointerCapture(e.pointerId);
});
lienzo.addEventListener("pointermove", (e) => {
  if (!arrastre) return;
  const k = lienzo.width / lienzo.clientWidth;
  recorte.x = arrastre.ox + (e.clientX - arrastre.x) * k;
  recorte.y = arrastre.oy + (e.clientY - arrastre.y) * k;
  pintar();
});
lienzo.addEventListener("pointerup", () => (arrastre = null));
lienzo.addEventListener("pointercancel", () => (arrastre = null));
window.addEventListener("resize", () => { if (recorte.img) { ajustarLienzo(); pintar(); } });

$("#quitarFoto").addEventListener("click", () => {
  recorte.img = null;
  $("#recorte").hidden = true;
  $("#zonaFoto").hidden = false;
});

/** foto final: 100×125 JPEG, lo más liviana posible */
async function exportarFoto() {
  if (!recorte.img) return null;
  const c = document.createElement("canvas");
  c.width = FOTO_W;
  c.height = FOTO_H;
  const g = c.getContext("2d");
  dibujarRecorte(g, FOTO_W, FOTO_H, FOTO_W / lienzo.width);
  for (const calidad of [0.78, 0.68, 0.58, 0.48, 0.4]) {
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", calidad));
    if (blob && (blob.size <= MAX_BYTES_FOTO || calidad === 0.4)) return new Uint8Array(await blob.arrayBuffer());
  }
  return null;
}

/* =====================================================================
   PREVISUALIZAR MÚSICA
   ===================================================================== */
let reproductor = null;
document.querySelectorAll(".musica__play").forEach((b) => {
  b.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const yaSonaba = b.classList.contains("sonando");
    document.querySelectorAll(".musica__play").forEach((x) => { x.classList.remove("sonando"); x.textContent = "▶"; });
    reproductor?.pause();
    if (yaSonaba) return;
    reproductor = new Audio(b.dataset.audio);
    reproductor.volume = 0.7;
    reproductor.play().catch(() => {});
    b.classList.add("sonando");
    b.textContent = "■";
    b.closest(".musica").querySelector("input").checked = true;
  });
});

/* =====================================================================
   GENERAR EL LINK
   ===================================================================== */
function mostrarError(t) {
  $("#error").textContent = t;
}

$("#formulario").addEventListener("submit", async (e) => {
  e.preventDefault();
  const para = $("#para").value.trim();
  const mensaje = $("#mensaje").value.trim();
  if (!para) return mostrarError("Escribe el nombre de esa persona ✦"), $("#para").focus();
  if (!mensaje) return mostrarError("Elige o escribe un mensaje ✦"), $("#mensaje").focus();
  if (!$("#acepto").checked) return mostrarError("Debes aceptar el aviso de privacidad para continuar.");
  mostrarError("");

  const boton = $("#generar");
  boton.disabled = true;
  boton.textContent = "Creando tu universo…";
  try {
    const foto = await exportarFoto();
    const token = await codificar({
      para,
      mensaje,
      de: $("#de").value,
      fecha: $("#fecha").value,
      musica: document.querySelector('input[name="musica"]:checked').value,
    }, foto);
    mostrarResultado(armarLink(token), Boolean(foto));
  } catch (err) {
    console.error(err);
    mostrarError("Algo salió mal creando el link. Intenta de nuevo.");
  } finally {
    boton.disabled = false;
    boton.textContent = "Crear mi universo ✦";
  }
});

function mostrarResultado(link, conFoto) {
  reproductor?.pause();
  $("#formulario").hidden = true;
  $("#resultado").hidden = false;
  $("#linkCorto").textContent = link.length > 90 ? `${link.slice(0, 70)}…${link.slice(-12)}` : link;
  $("#linkInfo").textContent = conFoto
    ? `🔐 Tu foto viaja codificada dentro del link (${link.length.toLocaleString("es")} caracteres). Por eso es largo: es normal.`
    : "🔐 Todo viaja dentro del link. Nada se guarda en ningún servidor.";

  const textoWa = `Te hice algo ✦ Ábrelo con audífonos 🎧\n${link}`;
  $("#whatsapp").href = `https://wa.me/?text=${encodeURIComponent(textoWa)}`;
  $("#vistaPrevia").href = link;

  $("#compartir").onclick = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Universo de Ti ✦", text: "Te hice algo ✦ Ábrelo con audífonos 🎧", url: link });
      else await copiar(link);
    } catch { /* cancelado */ }
  };
  $("#copiar").onclick = () => copiar(link);

  // QR solo si el link cabe
  const cabe = link.length <= MAX_QR && typeof window.qrcode === "function";
  $("#cajaQR").hidden = !cabe;
  $("#sinQR").hidden = cabe || !conFoto;
  if (cabe) dibujarQR(link);

  $("#resultado").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function copiar(link) {
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    // respaldo para navegadores viejos
    const t = document.createElement("textarea");
    t.value = link;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
  $("#copiar").textContent = "¡Copiado! ✓";
  setTimeout(() => ($("#copiar").textContent = "Copiar link"), 1800);
}

function dibujarQR(link) {
  const qr = window.qrcode(0, "M");
  qr.addData(link);
  qr.make();
  const n = qr.getModuleCount();
  const celda = 8;
  const c = $("#qr");
  c.width = c.height = n * celda;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#14051f";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect(x * celda, y * celda, celda, celda);
  $("#descargarQR").href = c.toDataURL("image/png");
}

$("#otro").addEventListener("click", () => {
  $("#resultado").hidden = true;
  $("#formulario").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
