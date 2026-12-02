/* =====================================================================
   UNIVERSO 3D — audio.js
   Música y efectos (.mp3) con Web Audio API:
   fundidos, filtro "bajo el agua" para el vacío y botón de silencio.
   ===================================================================== */

const ARCHIVOS = {
  musica: "audio/musica.mp3",       // ambiente del sistema solar
  vacio: "audio/vacio.mp3",         // drone oscuro (universo sin ti)
  renacer: "audio/renacer.mp3",     // final: luminosa
  piano: "audio/piano.mp3",         // final: piano suave
  epica: "audio/epica.mp3",         // final: épica
  whoosh: "audio/whoosh.mp3",
  latido: "audio/latido.mp3",
  boom: "audio/boom.mp3",
  bigbang: "audio/bigbang.mp3",
  clic: "audio/clic.mp3",
  tecla: "audio/tecla.mp3",         // teclado de la terminal
};
const FINALES = ["renacer", "piano", "epica"];

export function crearAudio() {
  let ctx = null;
  let maestro, filtro, busMusica;
  const buffers = {};
  let musicaActual = null;     // { fuente, ganancia }
  let silenciado = false;

  function asegurarContexto() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    maestro = ctx.createGain();
    maestro.gain.value = 0.9;
    maestro.connect(ctx.destination);
    filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 20000;
    filtro.connect(maestro);
    busMusica = ctx.createGain();
    busMusica.connect(filtro);
  }

  /** Descarga y decodifica los sonidos (solo la música final elegida). alProgreso(0..1) */
  async function cargar(alProgreso = () => {}, musicaFinal = "renacer") {
    asegurarContexto();
    const nombres = Object.keys(ARCHIVOS).filter((n) => !FINALES.includes(n) || n === musicaFinal);
    let listos = 0;
    await Promise.all(nombres.map(async (n) => {
      try {
        const r = await fetch(ARCHIVOS[n]);
        if (!r.ok) throw new Error(r.status);
        buffers[n] = await ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) {
        console.warn(`No se pudo cargar ${ARCHIVOS[n]}`, e);
      }
      alProgreso(++listos / nombres.length);
    }));
  }

  /** Los navegadores solo dejan sonar audio después de un toque del usuario */
  async function desbloquear() {
    asegurarContexto();
    if (ctx.state !== "running") {
      await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    }
  }

  function musica(nombre, fundido = 2, volumen = 0.7) {
    if (!ctx || !buffers[nombre]) return;
    detenerMusica(fundido);
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffers[nombre];
    fuente.loop = true;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(volumen, ctx.currentTime + fundido);
    fuente.connect(g).connect(busMusica);
    fuente.start();
    musicaActual = { fuente, ganancia: g };
  }

  function detenerMusica(fundido = 2) {
    if (!ctx || !musicaActual) return;
    const { fuente, ganancia } = musicaActual;
    const ahora = ctx.currentTime;
    ganancia.gain.cancelScheduledValues(ahora);
    ganancia.gain.setValueAtTime(ganancia.gain.value, ahora);
    ganancia.gain.linearRampToValueAtTime(0, ahora + fundido);
    fuente.stop(ahora + fundido + 0.1);
    musicaActual = null;
  }

  function efecto(nombre, volumen = 1, velocidad = 1) {
    if (!ctx || !buffers[nombre]) return;
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffers[nombre];
    fuente.playbackRate.value = velocidad;
    const g = ctx.createGain();
    g.gain.value = volumen;
    fuente.connect(g).connect(maestro);     // los efectos no pasan por el filtro
    fuente.start();
  }

  /** Lleva el filtro a una frecuencia (sonido apagado / normal) */
  function filtrar(frecuencia, segundos = 3) {
    if (!ctx) return;
    const ahora = ctx.currentTime;
    filtro.frequency.cancelScheduledValues(ahora);
    filtro.frequency.setValueAtTime(filtro.frequency.value, ahora);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(frecuencia, 40), ahora + segundos);
  }

  function alternarSilencio() {
    if (!ctx) return silenciado;
    silenciado = !silenciado;
    maestro.gain.setTargetAtTime(silenciado ? 0 : 0.9, ctx.currentTime, 0.1);
    return silenciado;
  }

  return { cargar, desbloquear, musica, detenerMusica, efecto, filtrar, alternarSilencio };
}
