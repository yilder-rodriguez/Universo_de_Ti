/* =====================================================================
   UNIVERSO 3D — sistemaSolar.js
   Sol, 8 planetas con shaders, Luna, anillos, órbitas,
   cinturón de asteroides y cielo estrellado.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import {
  VERT_ESFERA, FRAG_SOL, FRAG_PLANETA, FRAG_ATMOSFERA,
  VERT_ANILLO, FRAG_ANILLO, VERT_ESTRELLAS, FRAG_PUNTO,
} from "./shaders.js";
import { texturaBrillo } from "./motor.js";

const TIPOS = { rocoso: 0, gaseoso: 1, tierra: 2 };

export function crearSistemaSolar(motor, datos, calidad) {
  const { scene } = motor;
  const grupo = new THREE.Group();
  scene.add(grupo);

  // estado global que se anima en la historia
  const estado = { velocidad: 1, factorOrbita: 1, luz: 1, escalaPlanetas: 1, opOrbitas: 0.14 };
  const uniformsTiempo = [];      // todos los materiales con uTime
  const uniformsLuz = [];         // todos los materiales con uLuz
  const clicables = [];           // mallas que se pueden tocar
  const SOL = new THREE.Vector3(0, 0, 0);

  /* ======================= SOL ======================= */
  const matSol = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBrillo: { value: 1 } },
    vertexShader: VERT_ESFERA,
    fragmentShader: FRAG_SOL,
  });
  uniformsTiempo.push(matSol.uniforms.uTime);
  const sol = new THREE.Mesh(new THREE.SphereGeometry(datos.sol.radio, calidad.segmentos, calidad.segmentos / 2), matSol);
  sol.userData = { ...datos.sol, esSol: true };
  grupo.add(sol);
  clicables.push(sol);

  const corona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo("rgba(255,240,200,1)", "rgba(255,140,40,.45)"),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  corona.scale.setScalar(datos.sol.radio * 5.5);
  grupo.add(corona);

  // luz del sol para objetos con material estándar (asteroides, explosión)
  const luzSol = new THREE.PointLight(0xffeedd, 4, 0, 0);
  grupo.add(luzSol);
  scene.add(new THREE.AmbientLight(0x223355, 0.35));

  /* ======================= PLANETAS ======================= */
  const planetas = datos.planetas.map((d, i) => {
    const soporte = new THREE.Group();          // se mueve en la órbita
    grupo.add(soporte);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTipo: { value: TIPOS[d.tipo] },
        uC1: { value: new THREE.Color(d.colores[0]) },
        uC2: { value: new THREE.Color(d.colores[1]) },
        uC3: { value: new THREE.Color(d.colores[2]) },
        uSol: { value: SOL },
        uSemilla: { value: i * 7.31 },
        uLuz: { value: 1 },
      },
      vertexShader: VERT_ESFERA,
      fragmentShader: FRAG_PLANETA,
    });
    uniformsTiempo.push(mat.uniforms.uTime);
    uniformsLuz.push(mat.uniforms.uLuz);

    const malla = new THREE.Mesh(new THREE.SphereGeometry(d.radio, calidad.segmentos, calidad.segmentos / 2), mat);
    malla.rotation.z = d.inclinacionEje ?? 0.41;
    soporte.add(malla);

    // zona invisible más grande para que sea fácil tocar planetas pequeños
    const toque = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(d.radio * 1.6, 1.4), 12, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    toque.userData = d;
    soporte.add(toque);
    clicables.push(toque);

    // atmósfera
    let atm = null;
    if (d.atmosfera) {
      const matAtm = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(d.atmosfera) }, uSol: { value: SOL }, uLuz: { value: 1 } },
        vertexShader: VERT_ESFERA,
        fragmentShader: FRAG_ATMOSFERA,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      uniformsLuz.push(matAtm.uniforms.uLuz);
      atm = new THREE.Mesh(new THREE.SphereGeometry(d.radio * 1.12, calidad.segmentos, calidad.segmentos / 2), matAtm);
      soporte.add(atm);
    }

    // anillos
    if (d.anillos) {
      const ri = d.radio * 1.35;
      const re = d.radio * 2.4;
      const matAn = new THREE.ShaderMaterial({
        uniforms: { uInterior: { value: ri }, uExterior: { value: re }, uLuz: { value: 1 } },
        vertexShader: VERT_ANILLO,
        fragmentShader: FRAG_ANILLO,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      uniformsLuz.push(matAn.uniforms.uLuz);
      const anillo = new THREE.Mesh(new THREE.RingGeometry(ri, re, 128, 1), matAn);
      anillo.rotation.x = -Math.PI / 2 + 0.45;
      soporte.add(anillo);
    }

    // luna
    let luna = null;
    if (d.luna) {
      const matLuna = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 }, uTipo: { value: 0 },
          uC1: { value: new THREE.Color("#4a4a4f") }, uC2: { value: new THREE.Color("#8e8e94") }, uC3: { value: new THREE.Color("#c9c9cf") },
          uSol: { value: SOL }, uSemilla: { value: 99 }, uLuz: { value: 1 },
        },
        vertexShader: VERT_ESFERA,
        fragmentShader: FRAG_PLANETA,
      });
      uniformsLuz.push(matLuna.uniforms.uLuz);
      luna = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 16), matLuna);
      soporte.add(luna);
    }

    // línea de la órbita
    const pts = [];
    for (let k = 0; k <= 256; k++) {
      const a = (k / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    }
    const orbita = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x8fa0ff, transparent: true, opacity: estado.opOrbitas, depthWrite: false })
    );
    grupo.add(orbita);

    return {
      datos: d, soporte, malla, atm, luna, orbita,
      angulo: Math.random() * Math.PI * 2,
      posicion: new THREE.Vector3(),
    };
  });

  /* ======================= ASTEROIDES ======================= */
  const asteroides = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a7d70, roughness: 1, flatShading: true }),
    calidad.asteroides
  );
  {
    const m = new THREE.Object3D();
    for (let i = 0; i < calidad.asteroides; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 24.5 + Math.random() * 2.8 + (Math.random() - 0.5) * 1.2;
      m.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.7, Math.sin(a) * r);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      m.scale.setScalar(0.4 + Math.random() * 1.6);
      m.updateMatrix();
      asteroides.setMatrixAt(i, m.matrix);
    }
  }
  grupo.add(asteroides);

  /* ======================= ESTRELLAS ======================= */
  const estrellas = crearEstrellas(calidad, motor.renderer.getPixelRatio());
  scene.add(estrellas);

  /* ======================= ACTUALIZAR ======================= */
  function actualizar(dt, t) {
    for (const u of uniformsTiempo) u.value = t;
    for (const u of uniformsLuz) u.value = estado.luz;
    estrellas.material.uniforms.uTime.value = t;

    sol.rotation.y += dt * 0.03 * estado.velocidad;
    asteroides.rotation.y += dt * 0.012 * estado.velocidad;
    asteroides.scale.setScalar(Math.max(0.0001, estado.factorOrbita));

    for (const p of planetas) {
      const d = p.datos;
      p.angulo += dt * d.velocidad * 0.25 * estado.velocidad;
      const r = d.distancia * estado.factorOrbita;
      p.soporte.position.set(Math.cos(p.angulo) * r, Math.sin(p.angulo * 2) * r * d.inclinacion, Math.sin(p.angulo) * r);
      p.soporte.scale.setScalar(Math.max(0.0001, estado.escalaPlanetas));
      p.malla.rotation.y += dt * d.rotacion * estado.velocidad;
      if (p.luna) {
        const al = t * 0.5;
        p.luna.position.set(Math.cos(al) * 2.3, Math.sin(al) * 0.3, Math.sin(al) * 2.3);
      }
      p.orbita.scale.setScalar(Math.max(0.0001, r));
      p.orbita.material.opacity = estado.opOrbitas;
      p.soporte.getWorldPosition(p.posicion);
    }
  }
  motor.alActualizar(actualizar);
  actualizar(0, 0);

  /* ======================= API ======================= */
  const buscar = (nombre) => planetas.find((p) => p.datos.nombre === nombre);

  return {
    grupo, sol, corona, planetas, estrellas, clicables, estado,

    posicionDe(nombre) {
      if (nombre === "Sol") return SOL;
      return buscar(nombre).posicion;
    },

    /** La Tierra desaparece (explotó) */
    ocultarPlaneta(nombre) {
      const p = buscar(nombre);
      p.soporte.visible = false;
      p.orbita.visible = false;
    },

    /** El universo se queda sin luz ni color */
    apagar(dur = 4) {
      gsap.to(estado, { luz: 0.22, velocidad: 0, opOrbitas: 0, duration: dur, ease: "power2.out" });
      gsap.to(matSol.uniforms.uBrillo, { value: 0.3, duration: dur });
      gsap.to(corona.material, { opacity: 0.25, duration: dur });
      gsap.to(luzSol, { intensity: 0.6, duration: dur });
      gsap.to(estrellas.material.uniforms.uOpacidad, { value: 0.3, duration: dur });
    },

    /** Todo cae hacia el centro y desaparece */
    colapsar(dur = 4) {
      return new Promise((resolver) => {
        gsap.to(estado, { factorOrbita: 0, escalaPlanetas: 0, duration: dur, ease: "power3.in" });
        gsap.to(estrellas.material.uniforms.uOpacidad, { value: 0, duration: dur * 0.9 });
        gsap.to(matSol.uniforms.uBrillo, { value: 1.6, duration: dur * 0.8, ease: "power2.in" });
        gsap.to(corona.material, { opacity: 0, duration: dur, ease: "power2.in" });
        gsap.to(sol.scale, {
          x: 0.001, y: 0.001, z: 0.001, duration: dur, ease: "power4.in",
          onComplete() { grupo.visible = false; resolver(); },
        });
      });
    },

    /** Nuevas estrellas para el universo que renace */
    renacerEstrellas(dur = 6) {
      gsap.to(estrellas.material.uniforms.uOpacidad, { value: 1, duration: dur, ease: "power1.inOut" });
    },
  };
}

/* ---------- cielo: miles de puntos en una esfera gigante ---------- */
function crearEstrellas(calidad, pixelRatio) {
  const N = calidad.estrellas;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const tam = new Float32Array(N);
  const fase = new Float32Array(N);
  const paleta = ["#ffffff", "#ffe8d0", "#cdd8ff", "#ffd6e8", "#fff4c2"].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const r = 700 + Math.random() * 600;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    const c = paleta[(Math.random() * paleta.length) | 0];
    col.set([c.r, c.g, c.b], i * 3);
    tam[i] = Math.random() < 0.03 ? 3 + Math.random() * 2.5 : 0.8 + Math.random() * 1.6;
    fase[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aTam", new THREE.BufferAttribute(tam, 1));
  g.setAttribute("aFase", new THREE.BufferAttribute(fase, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixel: { value: pixelRatio }, uOpacidad: { value: 1 } },
    vertexShader: VERT_ESTRELLAS,
    fragmentShader: FRAG_PUNTO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}
