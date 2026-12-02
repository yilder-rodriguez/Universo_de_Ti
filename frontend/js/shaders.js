/* =====================================================================
   UNIVERSO 3D — shaders.js
   Todo el código GLSL (corre en la tarjeta gráfica).
   ===================================================================== */

/* ---------- Ruido simplex 3D + fbm (base de todas las texturas) ---------- */
export const RUIDO = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p){
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) { f += a * snoise(p); p *= 2.02; a *= 0.5; }
  return f;
}
`;

/* ---------- Vértice común para esferas ---------- */
export const VERT_ESFERA = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vPos = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPosW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/* ---------- SOL: plasma en movimiento ---------- */
export const FRAG_SOL = /* glsl */ `
uniform float uTime;
uniform float uBrillo;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vPosW;
${RUIDO}
void main(){
  vec3 p = normalize(vPos);
  float n1 = fbm(p * 2.5 + vec3(0.0, uTime * 0.05, uTime * 0.03));
  float n2 = fbm(p * 7.0 - vec3(uTime * 0.09));
  float n = n1 * 0.65 + n2 * 0.35;
  vec3 rojo = vec3(1.0, 0.22, 0.02);
  vec3 naranja = vec3(1.0, 0.62, 0.1);
  vec3 blanco = vec3(1.0, 0.96, 0.75);
  vec3 col = mix(rojo, naranja, smoothstep(-0.4, 0.25, n));
  col = mix(col, blanco, smoothstep(0.25, 0.7, n));
  vec3 V = normalize(cameraPosition - vPosW);
  float borde = pow(1.0 - max(dot(normalize(vNormalW), V), 0.0), 2.0);
  col += vec3(1.0, 0.45, 0.08) * borde;
  gl_FragColor = vec4(col * 2.3 * uBrillo, 1.0);
}
`;

/* ---------- PLANETAS: rocoso, gaseoso y Tierra (con nubes y ciudades) ---------- */
export const FRAG_PLANETA = /* glsl */ `
uniform float uTime;
uniform int uTipo;           // 0 rocoso · 1 gaseoso · 2 tierra
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uSol;
uniform float uSemilla;
uniform float uLuz;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vPosW;
${RUIDO}
void main(){
  vec3 p = normalize(vPos);
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uSol - vPosW);
  float dif = max(dot(N, L), 0.0);
  vec3 col;

  if (uTipo == 2) {
    // ---- Tierra ----
    float n = fbm(p * 1.8 + uSemilla);
    float tierra = smoothstep(0.02, 0.08, n);
    vec3 oceano = mix(vec3(0.01, 0.06, 0.25), vec3(0.04, 0.22, 0.5), smoothstep(-0.4, 0.05, n));
    vec3 suelo = mix(vec3(0.1, 0.35, 0.1), vec3(0.45, 0.37, 0.2), smoothstep(0.1, 0.4, fbm(p * 4.0)));
    col = mix(oceano, suelo, tierra);
    float hielo = smoothstep(0.8, 0.88, abs(p.y) + fbm(p * 5.0) * 0.08);
    col = mix(col, vec3(0.95), hielo);
    float nubes = smoothstep(0.1, 0.45, fbm(p * 3.0 + vec3(uTime * 0.015, 0.0, uTime * 0.01)));
    float noche = 1.0 - smoothstep(-0.05, 0.2, dot(N, L));
    float ciudades = step(0.6, snoise(p * 45.0)) * tierra * (1.0 - hielo);
    col *= 0.04 + dif * 1.1;
    col = mix(col, vec3(1.0) * (0.05 + dif), nubes * 0.85);
    col += vec3(1.0, 0.72, 0.32) * ciudades * noche * (1.0 - nubes) * 0.9;
    vec3 V = normalize(cameraPosition - vPosW);
    vec3 H = normalize(L + V);
    col += vec3(1.0, 0.9, 0.8) * pow(max(dot(N, H), 0.0), 40.0) * (1.0 - tierra) * (1.0 - nubes) * 0.6;
    gl_FragColor = vec4(col * uLuz, 1.0);
    return;
  }

  if (uTipo == 1) {
    // ---- gaseoso: bandas con turbulencia ----
    float t = fbm(p * vec3(2.0, 6.0, 2.0) + uSemilla + vec3(uTime * 0.02, 0.0, 0.0));
    float b = sin(p.y * 14.0 + t * 4.0) * 0.5 + 0.5;
    col = mix(uC1, uC2, b);
    col = mix(col, uC3, smoothstep(0.3, 0.8, fbm(p * 4.0 + uSemilla * 2.0)));
  } else {
    // ---- rocoso: manchas y cráteres ----
    float n = fbm(p * 3.0 + uSemilla);
    col = mix(uC1, uC2, smoothstep(-0.3, 0.3, n));
    col = mix(col, uC3, smoothstep(0.35, 0.6, fbm(p * 8.0 + uSemilla)));
    float crater = smoothstep(0.55, 0.6, snoise(p * 7.0 + uSemilla));
    col *= 1.0 - crater * 0.35;
  }
  col *= 0.035 + dif * 1.15;
  gl_FragColor = vec4(col * uLuz, 1.0);
}
`;

/* ---------- Atmósfera: brillo en el borde del planeta ---------- */
export const FRAG_ATMOSFERA = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSol;
uniform float uLuz;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vPosW;
void main(){
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uSol - vPosW);
  float borde = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float lado = 0.25 + max(dot(N, L), 0.0);
  gl_FragColor = vec4(uColor * borde * lado * 0.9 * uLuz, borde);
}
`;

/* ---------- Anillos de Saturno ---------- */
export const VERT_ANILLO = /* glsl */ `
varying vec3 vPos;
void main(){
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
export const FRAG_ANILLO = /* glsl */ `
uniform float uInterior;
uniform float uExterior;
uniform float uLuz;
varying vec3 vPos;
void main(){
  float r = (length(vPos.xy) - uInterior) / (uExterior - uInterior);
  float bandas = 0.55 + 0.45 * sin(r * 60.0) * sin(r * 23.0 + 1.0);
  float hueco = smoothstep(0.52, 0.55, r) * (1.0 - smoothstep(0.58, 0.61, r));   // división de Cassini
  float a = bandas * (1.0 - hueco) * smoothstep(0.0, 0.05, r) * (1.0 - smoothstep(0.95, 1.0, r));
  vec3 col = mix(vec3(0.75, 0.62, 0.42), vec3(0.95, 0.88, 0.7), bandas);
  gl_FragColor = vec4(col * 0.55 * uLuz, a * 0.8);
}
`;

/* ---------- Estrellas de fondo (titilan) ---------- */
export const VERT_ESTRELLAS = /* glsl */ `
uniform float uTime;
uniform float uPixel;
attribute float aTam;
attribute float aFase;
attribute vec3 aColor;
varying vec3 vColor;
varying float vBrillo;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aTam * uPixel;
  vBrillo = 0.55 + 0.45 * sin(uTime * (0.8 + aFase * 0.6) + aFase * 6.28);
  vColor = aColor;
}
`;
export const FRAG_PUNTO = /* glsl */ `
uniform float uOpacidad;
varying vec3 vColor;
varying float vBrillo;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor * vBrillo, a * a * uOpacidad);
}
`;

/* ---------- Onda expansiva de la explosión ---------- */
export const FRAG_ONDA = /* glsl */ `
uniform float uAlpha;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  float anillo = exp(-pow((d - 0.85) / 0.06, 2.0)) + 0.25 * exp(-pow((d - 0.7) / 0.15, 2.0));
  gl_FragColor = vec4(uColor * anillo * 2.0, anillo * uAlpha);
}
`;
export const VERT_UV = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/* ---------- BIG BANG: partículas que explotan y forman una galaxia ---------- */
export const VERT_BIGBANG = /* glsl */ `
uniform float uTime;
uniform float uNombre;
uniform float uFoto;
uniform float uPixel;
attribute vec3 aFoto;
attribute vec3 aFotoCol;
attribute float aEsFoto;
attribute vec3 aGal;
attribute vec3 aDir;
attribute vec3 aNom;
attribute float aEsNom;
attribute vec3 aColor;
attribute float aTam;
attribute float aAzar;
varying vec3 vColor;
varying float vBrillo;

vec3 rotY(vec3 p, float a){
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}

void main(){
  float t = uTime;

  // 1) expansión: sale disparada desde el centro y va frenando
  vec3 pExp = aDir * (1.0 - exp(-t * 1.1)) * 30.0;

  // 2) la galaxia gira (el centro más rápido que los bordes)
  float r = length(aGal.xz);
  vec3 gal = rotY(aGal, t * 0.35 / (1.0 + r * 0.12));

  // 3) la materia se reorganiza en los brazos espirales
  float k = smoothstep(1.5, 9.0, t + aAzar * 1.5);
  vec3 p = mix(pExp, gal, k);
  p += (1.0 - k) * k * 3.0 * vec3(sin(t * 2.0 + aAzar * 30.0), cos(t * 1.7 + aAzar * 20.0), sin(t * 1.3 + aAzar * 10.0));

  // 4) algunas estrellas viajan a escribir el nombre
  float n = uNombre * aEsNom;
  n = n * n * (3.0 - 2.0 * n);
  p = mix(p, aNom, n);

  // 5) y otras viajan a dibujar la FOTO (cada estrella = un pixel)
  float f = clamp(uFoto * 1.25 - aAzar * 0.25, 0.0, 1.0) * aEsFoto;
  f = f * f * (3.0 - 2.0 * f);
  p = mix(p, aFoto, f);
  p += (1.0 - f) * f * 2.5 * vec3(sin(aAzar * 50.0), cos(aAzar * 70.0), sin(aAzar * 90.0));

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float calor = 1.0 - smoothstep(0.0, 3.5, t);
  float tam = aTam * uPixel * (1.0 + calor * 2.0) * (60.0 / -mv.z);
  gl_PointSize = mix(tam, 1.9 * uPixel * (60.0 / -mv.z), f);
  vColor = mix(aColor, vec3(1.0, 0.95, 0.85) * 2.5, calor);
  vColor = mix(vColor, vec3(1.0, 0.72, 0.88) * 1.8, n);
  vColor = mix(vColor, aFotoCol, f);
  vBrillo = 0.8 + 0.2 * sin(t * 3.0 + aAzar * 40.0);
  // la galaxia se atenúa para que la foto resalte
  vBrillo *= 1.0 - 0.75 * uFoto * (1.0 - aEsFoto);
  vBrillo = mix(vBrillo, 1.0, f);
}
`;

/* ---------- Post-proceso: saturación, viñeta y fundido a negro ---------- */
export const POST_COLOR = {
  uniforms: {
    tDiffuse: { value: null },
    uSat: { value: 1 },
    uNegro: { value: 0 },
    uVineta: { value: 1 },
  },
  vertexShader: VERT_UV,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSat;
    uniform float uNegro;
    uniform float uVineta;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float g = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(vec3(g), c.rgb, uSat);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= mix(1.0, smoothstep(0.9, 0.3, d), uVineta * 0.7);
      c.rgb *= 1.0 - uNegro;
      gl_FragColor = c;
    }
  `,
};
