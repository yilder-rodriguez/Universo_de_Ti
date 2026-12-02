/* =====================================================================
   UNIVERSO DE TI — enlace.js
   Mete TODO (nombre, mensaje, foto...) DENTRO del link, después del "#".

   ¿Por qué después del "#"?
   Lo que va después del "#" (el "fragmento") NUNCA se envía a ningún
   servidor: ni a GitHub ni a nadie. Solo lo lee el navegador de quien
   abre el link. Así no existe ninguna base de datos con información.

   Formato binario (antes de comprimir):
     [4 bytes: largo del JSON][JSON con los textos][bytes de la foto JPEG]
   Luego se comprime (deflate) y se pasa a base64url.
   ===================================================================== */

const ENC = new TextEncoder();
const DEC = new TextDecoder();

export const LIMITES = { para: 40, mensaje: 120, de: 40 };
export const MUSICAS = ["renacer", "piano", "epica"];

/* ---------- base64url (seguro para links) ---------- */
function aBase64Url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64Url(texto) {
  let s = texto.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}

/* ---------- compresión nativa del navegador ---------- */
const puedeComprimir = typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";

async function transformar(bytes, stream) {
  const s = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/* ---------- limpiar textos ---------- */
export function limpiarDatos(d = {}) {
  const txt = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(d.fecha || "") ? d.fecha : "";
  return {
    para: txt(d.para, LIMITES.para) || "ti",
    mensaje: txt(d.mensaje, LIMITES.mensaje) || "eres mi universo entero",
    de: txt(d.de, LIMITES.de),
    fecha,
    musica: MUSICAS.includes(d.musica) ? d.musica : "renacer",
  };
}

/**
 * Convierte datos + foto en un texto para poner en el link.
 * @param {object} datos { para, mensaje, de, fecha, musica }
 * @param {Uint8Array|null} foto bytes JPEG
 */
export async function codificar(datos, foto = null) {
  const json = ENC.encode(JSON.stringify(limpiarDatos(datos)));
  const f = foto || new Uint8Array(0);
  const crudo = new Uint8Array(4 + json.length + f.length);
  new DataView(crudo.buffer).setUint32(0, json.length);
  crudo.set(json, 4);
  crudo.set(f, 4 + json.length);

  if (puedeComprimir) {
    const comp = await transformar(crudo, new CompressionStream("deflate-raw"));
    if (comp.length < crudo.length) return "1" + aBase64Url(comp);
  }
  return "0" + aBase64Url(crudo);
}

/**
 * Lee el texto del link y devuelve { datos, fotoUrl }.
 * fotoUrl es un "blob:" local, nunca sale del dispositivo.
 */
export async function decodificar(token) {
  const modo = token[0];
  let bytes = deBase64Url(token.slice(1));
  if (modo === "1") {
    if (!puedeComprimir) throw new Error("Navegador muy antiguo: actualízalo para ver este universo.");
    bytes = await transformar(bytes, new DecompressionStream("deflate-raw"));
  }
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = vista.getUint32(0);
  if (n > 4000 || 4 + n > bytes.length) throw new Error("Link dañado");
  const datos = limpiarDatos(JSON.parse(DEC.decode(bytes.subarray(4, 4 + n))));

  // solo aceptamos JPEG de verdad (empiezan con FF D8)
  const foto = bytes.subarray(4 + n);
  let fotoUrl = null;
  if (foto.length > 3 && foto[0] === 0xff && foto[1] === 0xd8) {
    fotoUrl = URL.createObjectURL(new Blob([foto], { type: "image/jpeg" }));
  }
  return { datos, fotoUrl };
}

/** Arma el link completo a partir de la dirección actual */
export function armarLink(token) {
  const base = new URL("index.html", location.href);
  base.search = "";
  base.hash = `u=${token}`;
  return base.href.replace("/index.html#", "/#");
}

/** "Llevamos 1 año, 3 meses y 12 días juntos" */
export function textoContador(fechaISO) {
  if (!fechaISO) return "";
  const [a, m, d] = fechaISO.split("-").map(Number);
  const inicio = new Date(a, m - 1, d);
  const hoy = new Date();
  if (inicio > hoy) return "";
  let anios = hoy.getFullYear() - inicio.getFullYear();
  let meses = hoy.getMonth() - inicio.getMonth();
  let dias = hoy.getDate() - inicio.getDate();
  if (dias < 0) {
    meses--;
    dias += new Date(hoy.getFullYear(), hoy.getMonth(), 0).getDate();
  }
  if (meses < 0) { anios--; meses += 12; }
  const partes = [];
  if (anios) partes.push(`${anios} ${anios === 1 ? "año" : "años"}`);
  if (meses) partes.push(`${meses} ${meses === 1 ? "mes" : "meses"}`);
  if (dias || !partes.length) partes.push(`${dias} ${dias === 1 ? "día" : "días"}`);
  const lista = partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes.at(-1) : partes[0];
  return `Llevamos ${lista} juntos`;
}
