/* =====================================================================
   UNIVERSO 3D — bigbang.js
   La singularidad late, explota y la materia forma una galaxia
   espiral. Después, parte de las estrellas escriben su nombre.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { VERT_BIGBANG, FRAG_PUNTO } from "./shaders.js";
import { texturaBrillo } from "./motor.js";

export function crearBigBang(motor, calidad) {
  const { scene } = motor;
  const N = calidad.particulas;
  const RADIO = 22;
  const BRAZOS = 3;

  /* ---------- Singularidad (el puntito de luz) ---------- */
  const singularidad = new THREE.Group();
  singularidad.visible = false;
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4) }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo("rgba(255,255,255,1)", "rgba(200,170,255,.4)"),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  halo.scale.setScalar(1.2);
  singularidad.add(nucleo, halo);
  scene.add(singularidad);

  /* ---------- Partículas ---------- */
  const aGal = new Float32Array(N * 3);
  const aDir = new Float32Array(N * 3);
  const aNom = new Float32Array(N * 3);
  const aEsNom = new Float32Array(N);
  const aColor = new Float32Array(N * 3);
  const aTam = new Float32Array(N);
  const aAzar = new Float32Array(N);
  const aFoto = new Float32Array(N * 3);
  const aFotoCol = new Float32Array(N * 3);
  const aEsFoto = new Float32Array(N);

  const cDentro = new THREE.Color("#ffd2a0");
  const cMedio = new THREE.Color("#ff6fb5");
  const cFuera = new THREE.Color("#6a6cff");
  const c = new THREE.Color();

  for (let i = 0; i < N; i++) {
    let x, y, z, r;
    if (Math.random() < 0.15) {
      // bulbo central
      r = Math.pow(Math.random(), 2) * 3.5;
      const d = new THREE.Vector3().randomDirection().multiplyScalar(r);
      x = d.x; y = d.y * 0.5; z = d.z;
    } else {
      // brazos espirales
      r = Math.pow(Math.random(), 1.4) * RADIO + 1;
      const brazo = ((i % BRAZOS) / BRAZOS) * Math.PI * 2;
      const giro = r * 0.32;
      const disp = Math.pow(Math.random(), 3) * (0.4 + r * 0.22);
      x = Math.cos(brazo + giro) * r + (Math.random() - 0.5) * disp * 2;
      y = (Math.random() - 0.5) * disp * 0.6;
      z = Math.sin(brazo + giro) * r + (Math.random() - 0.5) * disp * 2;
    }
    aGal.set([x, y, z], i * 3);

    const dir = new THREE.Vector3().randomDirection().multiplyScalar(0.3 + Math.random() * 0.9);
    aDir.set([dir.x, dir.y, dir.z], i * 3);
    aNom.set([x, y, z], i * 3);

    const k = Math.min(r / RADIO, 1);
    if (k < 0.4) c.copy(cDentro).lerp(cMedio, k / 0.4);
    else c.copy(cMedio).lerp(cFuera, (k - 0.4) / 0.6);
    c.offsetHSL((Math.random() - 0.5) * 0.06, 0, (Math.random() - 0.5) * 0.1);
    aColor.set([c.r, c.g, c.b], i * 3);

    aTam[i] = Math.random() < 0.02 ? 3 + Math.random() * 3 : 0.6 + Math.random() * 1.4;
    aAzar[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));   // el shader calcula la posición
  geo.setAttribute("aGal", new THREE.BufferAttribute(aGal, 3));
  geo.setAttribute("aDir", new THREE.BufferAttribute(aDir, 3));
  geo.setAttribute("aNom", new THREE.BufferAttribute(aNom, 3));
  geo.setAttribute("aEsNom", new THREE.BufferAttribute(aEsNom, 1));
  geo.setAttribute("aColor", new THREE.BufferAttribute(aColor, 3));
  geo.setAttribute("aTam", new THREE.BufferAttribute(aTam, 1));
  geo.setAttribute("aAzar", new THREE.BufferAttribute(aAzar, 1));
  geo.setAttribute("aFoto", new THREE.BufferAttribute(aFoto, 3));
  geo.setAttribute("aFotoCol", new THREE.BufferAttribute(aFotoCol, 3));
  geo.setAttribute("aEsFoto", new THREE.BufferAttribute(aEsFoto, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNombre: { value: 0 },
      uFoto: { value: 0 },
      uPixel: { value: motor.renderer.getPixelRatio() },
      uOpacidad: { value: 1 },
    },
    vertexShader: VERT_BIGBANG,
    fragmentShader: FRAG_PUNTO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const galaxia = new THREE.Points(geo, mat);
  galaxia.frustumCulled = false;
  galaxia.visible = false;
  scene.add(galaxia);

  // brillo del núcleo de la galaxia
  const brilloCentro = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo("rgba(255,235,210,1)", "rgba(255,120,190,.35)"),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  }));
  brilloCentro.scale.setScalar(14);
  scene.add(brilloCentro);

  let edad = 0;
  let activo = false;

  motor.alActualizar((dt, t) => {
    if (singularidad.visible) {
      const l = 1 + Math.sin(t * 6) * 0.08;
      halo.scale.setScalar(1.2 * l * singularidad.userData.pulso);
    }
    if (!activo) return;
    edad += dt;
    mat.uniforms.uTime.value = edad;
  });

  singularidad.userData.pulso = 1;

  return {
    galaxia,

    mostrarSingularidad() {
      singularidad.visible = true;
      singularidad.scale.setScalar(0.001);
      gsap.to(singularidad.scale, { x: 1, y: 1, z: 1, duration: 2, ease: "power2.out" });
    },

    /** Un latido: la luz se agranda y vuelve */
    latir(fuerza = 1) {
      gsap.fromTo(singularidad.userData, { pulso: 1 + 1.6 * fuerza }, { pulso: 1, duration: 0.9, ease: "power3.out" });
    },

    /** ¡BIG BANG! */
    detonar() {
      singularidad.visible = false;
      galaxia.visible = true;
      activo = true;
      edad = 0;
      gsap.to(brilloCentro.material, { opacity: 0.85, duration: 6, delay: 4 });
    },

    /**
     * Parte de las estrellas viajan para escribir el texto,
     * en un plano que mira hacia la cámara.
     */
    formarNombre(texto, posCamara, dur = 5) {
      const puntos = muestrearTexto(texto);
      if (!puntos.length) return;
      const ancla = new THREE.Object3D();
      ancla.position.set(0, 7, 0);
      ancla.lookAt(posCamara);
      ancla.updateMatrixWorld();
      const v = new THREE.Vector3();

      const usar = Math.min(Math.floor(N * 0.2), puntos.length * 6);
      for (let i = 0; i < N; i++) aEsNom[i] = 0;
      for (let j = 0; j < usar; j++) {
        const i = (Math.random() * N) | 0;
        const pt = puntos[(Math.random() * puntos.length) | 0];
        v.set(pt[0] + (Math.random() - 0.5) * 0.08, pt[1] + (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.4);
        v.applyMatrix4(ancla.matrixWorld);
        aNom.set([v.x, v.y, v.z], i * 3);
        aEsNom[i] = 1;
      }
      geo.attributes.aNom.needsUpdate = true;
      geo.attributes.aEsNom.needsUpdate = true;
      gsap.to(mat.uniforms.uNombre, { value: 1, duration: dur, ease: "power2.inOut" });
    },

    /**
     * La foto se dibuja con estrellas: cada pixel atrae varias partículas
     * con su color. El nombre vuelve a la galaxia al mismo tiempo.
     */
    formarFoto(imagen, posCamara, dur = 6, alturaCentro = 4.5) {
      const pix = muestrearFoto(imagen);
      const ancla = new THREE.Object3D();
      ancla.position.set(0, alturaCentro, 0);
      ancla.lookAt(posCamara);
      ancla.updateMatrixWorld();
      const v = new THREE.Vector3();

      // cuántas partículas por pixel (según la calidad del equipo)
      const porPixel = Math.max(1, Math.min(4, Math.floor((N * 0.7) / pix.length)));
      const total = pix.length * porPixel;
      // reparte índices al azar para que no se vacíe un solo brazo de la galaxia
      const indices = new Uint32Array(N);
      for (let i = 0; i < N; i++) indices[i] = i;
      for (let i = N - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      const brillo = 2.2 / Math.sqrt(porPixel);
      for (let k = 0; k < Math.min(total, N); k++) {
        const i = indices[k];
        const p = pix[k % pix.length];
        v.set(p.x + (Math.random() - 0.5) * p.celda, p.y + (Math.random() - 0.5) * p.celda, (Math.random() - 0.5) * 0.25);
        v.applyMatrix4(ancla.matrixWorld);
        aFoto.set([v.x, v.y, v.z], i * 3);
        aFotoCol.set([p.r * brillo, p.g * brillo, p.b * brillo], i * 3);
        aEsFoto[i] = 1;
      }
      for (const n of ["aFoto", "aFotoCol", "aEsFoto"]) geo.attributes[n].needsUpdate = true;
      gsap.to(mat.uniforms.uNombre, { value: 0, duration: dur * 0.6, ease: "power2.inOut" });
      gsap.to(mat.uniforms.uFoto, { value: 1, duration: dur, ease: "power2.inOut" });
      gsap.to(brilloCentro.material, { opacity: 0.15, duration: dur });
    },

    /** Botón del final: alterna entre ver el nombre y ver la foto */
    verNombre(dur = 3) {
      gsap.to(brilloCentro.material, { opacity: 0.85, duration: dur });
      gsap.to(mat.uniforms.uFoto, { value: 0, duration: dur, ease: "power2.inOut" });
      gsap.to(mat.uniforms.uNombre, { value: 1, duration: dur, ease: "power2.inOut" });
    },
    verFoto(dur = 3) {
      gsap.to(brilloCentro.material, { opacity: 0.15, duration: dur });
      gsap.to(mat.uniforms.uNombre, { value: 0, duration: dur * 0.6, ease: "power2.inOut" });
      gsap.to(mat.uniforms.uFoto, { value: 1, duration: dur, ease: "power2.inOut" });
    },
  };
}

/* ---------- Lee la foto pixel por pixel ---------- */
function muestrearFoto(imagen) {
  const W = 100;
  const H = 125;
  const ALTO_MUNDO = 21;
  const celda = ALTO_MUNDO / H;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(imagen, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const pix = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4;
      // de sRGB a lineal, para que los colores se vean fieles
      const r = Math.pow(d[k] / 255, 2.2);
      const gg = Math.pow(d[k + 1] / 255, 2.2);
      const b = Math.pow(d[k + 2] / 255, 2.2);
      pix.push({ x: (x - W / 2 + 0.5) * celda, y: -(y - H / 2 + 0.5) * celda, r, g: gg, b, celda });
    }
  }
  return pix;
}

/* ---------- Dibuja el texto en un canvas y devuelve sus píxeles como puntos ---------- */
function muestrearTexto(texto) {
  const W = 1024;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  let tam = 170;
  g.font = `700 ${tam}px "Playfair Display", Georgia, serif`;
  while (g.measureText(texto).width > W * 0.92 && tam > 40) {
    tam -= 6;
    g.font = `700 ${tam}px "Playfair Display", Georgia, serif`;
  }
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(texto, W / 2, H / 2);

  const datos = g.getImageData(0, 0, W, H).data;
  const puntos = [];
  const ANCHO_MUNDO = 30;
  const esc = ANCHO_MUNDO / W;
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (datos[(y * W + x) * 4 + 3] > 128) {
        puntos.push([(x - W / 2) * esc, -(y - H / 2) * esc]);
      }
    }
  }
  return puntos;
}
