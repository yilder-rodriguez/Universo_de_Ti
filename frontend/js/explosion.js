/* =====================================================================
   UNIVERSO 3D — explosion.js
   La Tierra estalla: fragmentos incandescentes que se enfrían,
   chispas, destello, dos ondas expansivas y una luz que se apaga.
   ===================================================================== */
import * as THREE from "three";
import { gsap } from "gsap";
import { VERT_UV, FRAG_ONDA } from "./shaders.js";
import { texturaBrillo } from "./motor.js";

export function crearExplosion(motor, calidad) {
  const { scene, camera } = motor;
  const grupo = new THREE.Group();
  grupo.visible = false;
  scene.add(grupo);

  /* ---------- Fragmentos de roca ---------- */
  const NF = calidad.nivel === "alta" ? 700 : 350;
  const matFrag = new THREE.MeshStandardMaterial({
    roughness: 0.85,
    flatShading: true,
    emissive: new THREE.Color(0xff5a10),
    emissiveIntensity: 5,
  });
  const fragmentos = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), matFrag, NF);
  fragmentos.frustumCulled = false;
  grupo.add(fragmentos);
  const fPos = new Float32Array(NF * 3);
  const fVel = new Float32Array(NF * 3);
  const fEje = [];
  const fGiro = new Float32Array(NF);
  const fTam = new Float32Array(NF);
  const fRot = new Float32Array(NF);

  /* ---------- Chispas ---------- */
  const NC = calidad.nivel === "alta" ? 5000 : 2000;
  const cPos = new Float32Array(NC * 3);
  const cVel = new Float32Array(NC * 3);
  const geoChispas = new THREE.BufferGeometry();
  geoChispas.setAttribute("position", new THREE.BufferAttribute(cPos, 3));
  const matChispas = new THREE.PointsMaterial({
    size: 0.18,
    map: texturaBrillo("rgba(255,255,255,1)", "rgba(255,160,60,.6)"),
    color: 0xffa040,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chispas = new THREE.Points(geoChispas, matChispas);
  chispas.frustumCulled = false;
  grupo.add(chispas);

  /* ---------- Destello ---------- */
  const destello = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaBrillo("rgba(255,255,255,1)", "rgba(255,170,80,.6)"),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  grupo.add(destello);

  /* ---------- Ondas expansivas ---------- */
  const crearOnda = (color) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uAlpha: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: VERT_UV,
      fragmentShader: FRAG_ONDA,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    grupo.add(o);
    return o;
  };
  const ondaPlana = crearOnda(0xffb070);    // en el plano de las órbitas
  const ondaFrente = crearOnda(0xffffff);   // siempre mirando a la cámara

  const luz = new THREE.PointLight(0xffaa55, 0, 0, 0);
  grupo.add(luz);

  let activa = false;
  let edad = 0;

  /* ---------- Detonar ---------- */
  function detonar(centro, radio = 1) {
    grupo.visible = true;
    grupo.position.copy(centro);
    activa = true;
    edad = 0;

    const paleta = ["#1a4fa0", "#2f7a35", "#6b5232", "#3b3b3b", "#d9d9d9", "#0f2f66"].map((c) => new THREE.Color(c));
    for (let i = 0; i < NF; i++) {
      const dir = new THREE.Vector3().randomDirection();
      const r = radio * (0.3 + Math.random() * 0.7);
      fPos.set([dir.x * r, dir.y * r, dir.z * r], i * 3);
      const v = 2.5 + Math.random() * 9;
      fVel.set([dir.x * v + (Math.random() - 0.5), dir.y * v + (Math.random() - 0.5), dir.z * v + (Math.random() - 0.5)], i * 3);
      fEje[i] = new THREE.Vector3().randomDirection();
      fGiro[i] = (Math.random() - 0.5) * 8;
      fTam[i] = radio * (0.04 + Math.pow(Math.random(), 3) * 0.28);
      fRot[i] = Math.random() * 6;
      fragmentos.setColorAt(i, paleta[(Math.random() * paleta.length) | 0]);
    }
    fragmentos.instanceColor.needsUpdate = true;

    for (let i = 0; i < NC; i++) {
      const dir = new THREE.Vector3().randomDirection();
      cPos.set([dir.x * radio * 0.5, dir.y * radio * 0.5, dir.z * radio * 0.5], i * 3);
      const v = 4 + Math.random() * 22;
      cVel.set([dir.x * v, dir.y * v, dir.z * v], i * 3);
    }

    matFrag.emissiveIntensity = 6;
    matChispas.opacity = 1;
    luz.intensity = 80;
    gsap.to(luz, { intensity: 0, duration: 4, ease: "expo.out" });
    gsap.to(matFrag, { emissiveIntensity: 0.05, duration: 5, ease: "power2.out" });   // la roca se enfría
    gsap.to(matChispas, { opacity: 0, duration: 3.5, ease: "power1.in" });

    destello.scale.setScalar(0.1);
    destello.material.opacity = 1;
    gsap.to(destello.scale, { x: radio * 16, y: radio * 16, duration: 0.35, ease: "expo.out" });
    gsap.to(destello.material, { opacity: 0, duration: 1.6, delay: 0.15, ease: "power2.out" });

    for (const [onda, dur, max] of [[ondaPlana, 3.2, 70], [ondaFrente, 2.2, 45]]) {
      onda.scale.setScalar(0.1);
      onda.material.uniforms.uAlpha.value = 1;
      gsap.to(onda.scale, { x: max, y: max, z: max, duration: dur, ease: "expo.out" });
      gsap.to(onda.material.uniforms.uAlpha, { value: 0, duration: dur, ease: "power2.in" });
    }
    ondaPlana.rotation.x = -Math.PI / 2;
  }

  /* ---------- Actualizar ---------- */
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const local = new THREE.Vector3();

  motor.alActualizar((dt) => {
    if (!activa) return;
    edad += dt;
    const freno = Math.exp(-0.45 * dt);
    for (let i = 0; i < NF; i++) {
      const k = i * 3;
      fVel[k] *= freno; fVel[k + 1] *= freno; fVel[k + 2] *= freno;
      fPos[k] += fVel[k] * dt; fPos[k + 1] += fVel[k + 1] * dt; fPos[k + 2] += fVel[k + 2] * dt;
      fRot[i] += fGiro[i] * dt;
      p.set(fPos[k], fPos[k + 1], fPos[k + 2]);
      q.setFromAxisAngle(fEje[i], fRot[i]);
      s.setScalar(fTam[i]);
      m.compose(p, q, s);
      fragmentos.setMatrixAt(i, m);
    }
    fragmentos.instanceMatrix.needsUpdate = true;

    const frenoC = Math.exp(-1.2 * dt);
    for (let i = 0; i < NC * 3; i++) {
      cVel[i] *= frenoC;
      cPos[i] += cVel[i] * dt;
    }
    geoChispas.attributes.position.needsUpdate = true;

    // la onda frontal siempre mira a la cámara
    local.copy(camera.position);
    ondaFrente.lookAt(local);
  });

  return {
    detonar,
    /** Los restos se van apagando hasta desaparecer */
    desvanecer(dur = 4) {
      gsap.to(fragmentos.scale, {
        x: 0.001, y: 0.001, z: 0.001, duration: dur, ease: "power3.in",
        onComplete() { grupo.visible = false; activa = false; },
      });
    },
  };
}
