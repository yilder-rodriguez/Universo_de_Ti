/* =====================================================================
   UNIVERSO 3D — motor.js
   Renderer, cámara, controles, post-proceso (bloom + color),
   temblor de cámara, vuelos de cámara y calidad automática.
   ===================================================================== */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { POST_COLOR } from "./shaders.js";

/* ---------- Calidad según el equipo ---------- */
export function detectarCalidad() {
  const movil = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
  const nucleos = navigator.hardwareConcurrency || 4;
  const baja = movil || nucleos <= 4;
  return {
    movil,
    nivel: baja ? "baja" : "alta",
    pixelRatio: Math.min(window.devicePixelRatio, baja ? 1.25 : 1.75),
    particulas: baja ? 45000 : 120000,
    asteroides: baja ? 600 : 1500,
    estrellas: baja ? 3500 : 7000,
    segmentos: baja ? 48 : 96,
  };
}

export function crearMotor(canvas, calidad) {
  /* ---------- Renderer ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !calidad.movil, powerPreference: "high-performance" });
  renderer.setPixelRatio(calidad.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
  camera.position.set(0, 160, 300);

  /* ---------- Controles ---------- */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 220;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.enabled = false;

  /* ---------- Post-proceso ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.9, 0.5, 0.62);
  composer.addPass(bloom);
  const color = new ShaderPass(POST_COLOR);
  composer.addPass(color);
  composer.addPass(new OutputPass());

  /* ---------- Tamaño ---------- */
  function ajustar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    composer.setPixelRatio(calidad.pixelRatio);
    bloom.resolution.set(w * 0.5, h * 0.5);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", ajustar);
  ajustar();

  /* ---------- Temblor de cámara ---------- */
  let temblor = 0;
  const offTemblor = new THREE.Vector3();

  /* ---------- Seguir un objeto que se mueve (planeta en órbita) ---------- */
  let seguir = null;                 // función que devuelve Vector3
  const ultimaPos = new THREE.Vector3();

  /* ---------- Bucle ---------- */
  const tareas = [];
  const reloj = new THREE.Clock();

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    const t = reloj.elapsedTime;
    for (const f of tareas) f(dt, t);

    if (seguir) {
      const p = seguir();
      camera.position.add(p.clone().sub(ultimaPos));
      controls.target.add(p.clone().sub(ultimaPos));
      ultimaPos.copy(p);
    }

    controls.update();

    // el temblor se aplica solo durante el render (no ensucia la posición real)
    temblor *= Math.pow(0.04, dt);
    offTemblor.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(temblor);
    camera.position.add(offTemblor);
    composer.render();
    camera.position.sub(offTemblor);
  }
  renderer.setAnimationLoop(cuadro);

  /* ---------- API ---------- */
  return {
    THREE, scene, camera, controls, renderer, post: color.uniforms, bloom,

    alActualizar(fn) { tareas.push(fn); },

    temblar(fuerza) { temblor = Math.max(temblor, fuerza); },

    /** Vuela la cámara hasta un objeto (aunque se mueva) y luego lo sigue */
    volarA(obtenerObjetivo, { distancia = 6, altura = 0.35, duracion = 2.5, ease = "power3.inOut", seguirDespues = true, direccion = null } = {}) {
      seguir = null;
      controls.enabled = false;
      const p0 = camera.position.clone();
      const t0 = controls.target.clone();
      const inicio = obtenerObjetivo().clone();
      // llegamos desde el lado donde ya está la cámara
      const dir = direccion ? direccion.clone().setY(0).normalize() : p0.clone().sub(inicio).setY(0).normalize();
      if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
      const offset = dir.multiplyScalar(distancia).add(new THREE.Vector3(0, distancia * altura, 0));
      const estado = { k: 0 };
      return new Promise((resolver) => {
        gsap.to(estado, {
          k: 1,
          duration: duracion,
          ease,
          onUpdate() {
            const obj = obtenerObjetivo();
            camera.position.lerpVectors(p0, obj.clone().add(offset), estado.k);
            controls.target.lerpVectors(t0, obj, estado.k);
          },
          onComplete() {
            if (seguirDespues) {
              seguir = obtenerObjetivo;
              ultimaPos.copy(obtenerObjetivo());
            }
            controls.enabled = true;
            resolver();
          },
        });
      });
    },

    /** Mueve la cámara a una posición fija */
    moverA(pos, objetivo, duracion = 3, ease = "power2.inOut") {
      seguir = null;
      controls.enabled = false;
      return new Promise((resolver) => {
        gsap.to(controls.target, { x: objetivo.x, y: objetivo.y, z: objetivo.z, duration: duracion, ease });
        gsap.to(camera.position, {
          x: pos.x, y: pos.y, z: pos.z, duration: duracion, ease,
          onComplete() { controls.enabled = true; resolver(); },
        });
      });
    },

    dejarDeSeguir() { seguir = null; },
    bloquear(b) { controls.enabled = !b; },
  };
}

/* ---------- Textura de brillo redondo (para soles, flashes, etc.) ---------- */
export function texturaBrillo(colorCentro = "rgba(255,255,255,1)", colorMedio = "rgba(255,200,120,.35)") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, colorCentro);
  grad.addColorStop(0.2, colorMedio);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
