/* =====================================================================
   UNIVERSO 3D — ui.js
   Textos de la historia, etiquetas de planetas, panel de información,
   menú inferior, destellos de pantalla y pantalla final.
   ===================================================================== */
import * as THREE from "three";

export const $ = (s) => document.querySelector(s);
export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Texto narrativo grande en el centro ---------- */
export async function decir(texto, { duracion = 2800, clase = "", velocidad = 55 } = {}) {
  const caja = $("#narrativa");
  const p = document.createElement("p");
  p.className = `frase ${clase}`;
  caja.replaceChildren(p);
  requestAnimationFrame(() => p.classList.add("visible"));

  // máquina de escribir
  for (let i = 1; i <= texto.length; i++) {
    p.textContent = texto.slice(0, i);
    const extra = /[.,…!?]/.test(texto[i - 1]) ? 240 : 0;
    await esperar(velocidad + extra);
  }
  await esperar(duracion);
  p.classList.remove("visible");
  p.classList.add("saliendo");
  await esperar(900);
  p.remove();
}

/* ---------- Destello de pantalla completa ---------- */
export function destello(color = "#fff", duracion = 1600) {
  const d = $("#destello");
  d.style.background = color;
  d.style.transition = "none";
  d.style.opacity = "1";
  requestAnimationFrame(() => requestAnimationFrame(() => {
    d.style.transition = `opacity ${duracion}ms cubic-bezier(.2,.8,.2,1)`;
    d.style.opacity = "0";
  }));
}

/* ---------- Mostrar / ocultar con animación ---------- */
export function mostrar(el, si = true) {
  if (typeof el === "string") el = $(el);
  el.classList.toggle("oculto", !si);
}

/* ---------- Etiquetas HTML que siguen a cada planeta ---------- */
export function crearEtiquetas(objetos, camera, alTocar) {
  const contenedor = $("#etiquetas");
  const lista = objetos.map(({ nombre, obtenerPos, radio }) => {
    const el = document.createElement("button");
    el.className = "etiqueta";
    el.type = "button";
    el.innerHTML = `<span class="etiqueta__punto"></span><span>${nombre}</span>`;
    el.addEventListener("click", () => alTocar(nombre));
    contenedor.appendChild(el);
    return { el, obtenerPos, radio };
  });

  const v = new THREE.Vector3();
  const arriba = new THREE.Vector3();
  return {
    actualizar() {
      if (contenedor.classList.contains("oculto")) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const e of lista) {
        v.copy(e.obtenerPos());
        arriba.copy(v).add(camera.up.clone().multiplyScalar(e.radio * 1.3));
        arriba.project(camera);
        const visible = arriba.z < 1 && Math.abs(arriba.x) < 1.1 && Math.abs(arriba.y) < 1.1;
        e.el.style.opacity = visible ? "1" : "0";
        e.el.style.pointerEvents = visible ? "auto" : "none";
        e.el.style.transform = `translate(-50%, -100%) translate(${(arriba.x * 0.5 + 0.5) * w}px, ${(-arriba.y * 0.5 + 0.5) * h}px)`;
      }
    },
  };
}

/* ---------- Panel con la info del planeta ---------- */
export function mostrarPanel(datos, { alVolver, esTierra, alContinuar }) {
  const panel = $("#panel");
  $("#panelNombre").textContent = datos.nombre;
  $("#panelDato").textContent = datos.dato;
  const msg = $("#panelMensaje");
  msg.textContent = "";
  $("#panelContinuar").hidden = !esTierra;
  panel.classList.remove("oculto");
  panel.classList.add("abierto");

  // el mensaje romántico se escribe solo
  let i = 0;
  clearInterval(panel._t);
  panel._t = setInterval(() => {
    msg.textContent = datos.mensaje.slice(0, ++i);
    if (i >= datos.mensaje.length) clearInterval(panel._t);
  }, 35);

  $("#panelVolver").onclick = alVolver;
  $("#panelContinuar").onclick = alContinuar;
}

export function ocultarPanel() {
  const panel = $("#panel");
  panel.classList.remove("abierto");
  panel.classList.add("oculto");
}

/* ---------- Menú de planetas (abajo) ---------- */
export function crearMenu(nombres, alTocar) {
  const menu = $("#menuPlanetas");
  for (const n of nombres) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = n;
    b.addEventListener("click", () => alTocar(n));
    menu.appendChild(b);
  }
}

export function marcarMenu(nombre) {
  for (const b of document.querySelectorAll(".chip")) b.classList.toggle("activo", b.textContent === nombre);
}

/* ---------- Aviso pequeño (toast) ---------- */
let timerAviso;
export function avisar(texto) {
  const a = $("#aviso");
  a.textContent = texto;
  a.classList.add("visible");
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => a.classList.remove("visible"), 2000);
}
