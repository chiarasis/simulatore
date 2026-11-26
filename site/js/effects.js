// Effetti proiettati dall'alto sul modello (e sulla mini-mappa del pannello).
// Le immagini degli effetti sono disegnate da js/disegno.js a partire dall'OBJ.
//
// Ogni ambito ha 4 tacche (0–3 = scenari 1–4).
// Animazione: P = visibilità (0→1) × (tacca + 1). Un elemento della tacca k compare quando P supera
// k + 0.9·r, dove r è la sua distanza (relativa) dal data center: ogni passaggio parte dal sito e si allarga.
import * as THREE from 'three';

export const CAT_KEYS = ['salute', 'economia', 'energia', 'ambiente']; // = componenti x,y,z,w

// Velocità delle animazioni
const STEP_SPEED = 1.6; // tacche al secondo
const SHOW_SPEED = 0.9; // comparsa di un ambito (0→1) al secondo
const SLOW_UP = 0.45;   // ondata di calore: si forma lentamente (P al secondo)
const SLOW_DOWN = 0.9;  // …e si ritira un po' più in fretta

export function makeEffectTextures(fx, renderer) {
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const tex = {};
  const image = (arr, size, premultiply) => {
    const t = new THREE.DataTexture(arr, size, size, THREE.RGBAFormat);
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.premultiplyAlpha = premultiply;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  };
  CAT_KEYS.forEach((k) => {
    const c = fx[k];
    const t = image(c.atlas, 2 * c.N, true);
    const data = (arr) => {
      const d = new THREE.DataTexture(arr, c.N, c.N, THREE.RGBAFormat);
      d.magFilter = d.minFilter = THREE.NearestFilter;
      d.generateMipmaps = false;
      d.flipY = false;
      d.needsUpdate = true;
      return d;
    };
    tex[k] = { C: t, A: data(c.aux1), B: data(c.aux2) };
  });
  if (fx.basemap) tex.basemap = image(fx.basemap, fx.N, false);
  return tex;
}

export function effectUniforms(tex, origin, effect = -1, town = origin) {
  return {
    uSC: { value: tex.salute.C }, uSA: { value: tex.salute.A }, uSB: { value: tex.salute.B },
    uEC: { value: tex.economia.C }, uEA: { value: tex.economia.A }, uEB: { value: tex.economia.B },
    uNC: { value: tex.energia.C }, uNA: { value: tex.energia.A }, uNB: { value: tex.energia.B },
    uAC: { value: tex.ambiente.C }, uAA: { value: tex.ambiente.A }, uAB: { value: tex.ambiente.B },
    uStep: { value: new THREE.Vector4(0, 0, 0, 0) }, // tacca (0–3), animata
    uShow: { value: new THREE.Vector4(0, 0, 0, 0) }, // visibilità dell'ambito (0–1), animata
    uSlow: { value: new THREE.Vector4(0, 0, 0, 0) }, // P = visibilità × (tacca + 1), che segue lentamente (calore)
    uTime: { value: 0 },
    uEffect: { value: effect },
    uOrigin: { value: new THREE.Vector2(...origin) },
    uTown: { value: new THREE.Vector2(...town) },
  };
}

export const FX_GLSL = /* glsl */`
uniform sampler2D uSC; uniform sampler2D uSA; uniform sampler2D uSB;
uniform sampler2D uEC; uniform sampler2D uEA; uniform sampler2D uEB;
uniform sampler2D uNC; uniform sampler2D uNA; uniform sampler2D uNB;
uniform sampler2D uAC; uniform sampler2D uAA; uniform sampler2D uAB;
uniform vec4 uStep;
uniform vec4 uShow;
uniform vec4 uSlow;
uniform float uTime;
uniform vec2 uTown;
uniform int uEffect;
bool allowsEffect(int effect) { return uEffect < 0 || uEffect == effect; }
uniform vec2 uOrigin;

vec4 fxCol(sampler2D t, vec2 uv, int i) {
  vec2 q = vec2(float(i - (i / 2) * 2), float(i / 2));
  return texture(t, (q + uv) * 0.5);           // premoltiplicato
}
// 0 → 1 quando P supera la soglia codificata (v = 1: mai)
float reach(float v, float P) { return v > 0.985 ? 0.0 : smoothstep(v * 4.0, v * 4.0 + 0.14, P); }
// peso della tacca k (1 sulla tacca, 0 a una tacca di distanza)
float near(float s, float k) { return max(0.0, 1.0 - abs(s - k)); }
// tacca "locale": durante un passaggio, gli elementi vicini al data center cambiano per primi
float locS(float s, float r) {
  if (s >= 3.0) return 3.0;
  float k = floor(s);
  return k + clamp((s - k - r * 0.6) / 0.4, 0.0, 1.0);
}
vec3 tbl3(vec3 a, vec3 b, vec3 c, vec3 d, float s) {
  if (s < 1.0) return mix(a, b, s);
  if (s < 2.0) return mix(b, c, s - 1.0);
  return mix(c, d, min(s - 2.0, 1.0));
}
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// spento a scatti, a caso: rate = cambi al secondo, p = probabilità di essere spento
float off(float seed, float rate, float p) {
  float t = floor(uTime * rate + seed * 17.0);
  return step(hash1(t + seed * 91.7), p);
}
// pulsazione lenta 0–1 diversa per ogni elemento
float puff(float seed, float speed) { return smoothstep(0.25, 0.85, 0.5 + 0.5 * sin(uTime * speed + seed * 40.0)); }
vec3 over(vec3 col, vec4 c, float vis) { return col * (1.0 - c.a * vis) + c.rgb * vis; }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}

vec3 applyEffects(vec3 col, vec2 uv) {
  const float diamondDensity = 40.0;
  float diamondEdge = clamp(diamondDensity * (fwidth(uv.x) + fwidth(uv.y)) * 0.5, 0.001, 0.12);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return col;
  uv = clamp(uv, vec2(0.0006), vec2(0.9994));
  vec4 c;

  vec4 p = uShow * (uStep + 1.0);
  vec4 aa = uShow.w > 0.001 ? texture(uAA, uv) : vec4(1.0);
  vec4 ab = uShow.w > 0.001 ? texture(uAB, uv) : vec4(1.0);

  // Dal livello più basso al più alto.
  if (uShow.x > 0.001) {
    // Calore: retino di pallini su griglia; la dimensione dei pallini disegna le zone più calde.
    // L'ondata si forma lentamente (uSlow) e le macchie calde si spostano e respirano piano.
    if (allowsEffect(0)) {
      const float pitch = 9.0 / 2048.0;
      vec2 cc = (floor(uv / pitch) + 0.5) * pitch;
      float h = texture(uSB, cc).r * 4.5;                    // da che tacca si scalda (sfumato, senza bordi)
      float heat = smoothstep(h - 0.2, h + 1.3, uSlow.x);
      float blobs = fbm(cc * 7.0 + vec2(uTime * 0.012, -uTime * 0.009));
      float swell = 0.5 + 0.5 * sin(uTime * 0.35 - distance(cc, uOrigin) * 9.0);
      float k = heat * (0.45 + 0.95 * blobs + 0.16 * swell);
      float rad = pitch * 0.5 * clamp(k, 0.0, 1.08);
      float soft = max(fwidth(uv.x), fwidth(uv.y)) * 0.7;
      float dotA = 1.0 - smoothstep(rad - soft, rad + soft, length(uv - cc));
      if (rad > pitch * 0.05) col = over(col, vec4(1.0, 0.353, 0.212, 1.0), dotA * 0.95);

      // i 5 edifici del data center diventano rossi incandescenti salendo di livello
      float hall = texture(uSA, uv).a;
      if (hall > 0.5) {
        float t = clamp((uSlow.x - 0.6) / 3.4, 0.0, 1.0);
        vec3 glow = t < 0.5 ? mix(vec3(0.42, 0.09, 0.06), vec3(0.85, 0.12, 0.05), t / 0.5)
                            : mix(vec3(0.85, 0.12, 0.05), vec3(1.0, 0.42, 0.12), (t - 0.5) / 0.5);
        glow *= 0.93 + 0.07 * sin(uTime * (1.5 + 2.5 * t) + uv.x * 300.0);   // brace che tremola
        col = over(col, vec4(glow, 1.0), smoothstep(0.15, 0.6, uSlow.x));
      }
    }
    // Rumore: tratteggio inclinato, più spesso vicino al data center; lo spessore varia con macchie che si spostano piano.
    if (allowsEffect(1)) {
      float hn = texture(uSB, uv).g * 4.5;
      float zone = smoothstep(hn - 0.1, hn + 0.9, p.x);
      if (zone > 0.001) {
        float phase = fract(uTime / 5.0);
        float burst = smoothstep(0.0, 0.08, phase) * (1.0 - smoothstep(0.32, 0.5, phase));
        float loud = mix(1.0, 0.76 + 0.24 * burst, near(uStep.x, 1.0));
        float q = dot(uv * 2048.0, vec2(0.5, 0.8660254)) / 11.0;
        float dist = abs(fract(q) - 0.5) * 11.0;
        float r = distance(uv, uOrigin);
        float prox = clamp(1.0 - r / 0.32, 0.0, 1.0);
        float wave = smoothstep(0.35, 0.72, fbm(uv * 12.0 + vec2(uTime * 0.05, -uTime * 0.03)));
        float w = zone * (3.0 + (2.5 + 9.2 * prox * prox) * wave);
        float soft = fwidth(q) * 11.0;
        float line = 1.0 - smoothstep(w * 0.5 - soft, w * 0.5 + soft, dist);
        col = over(col, vec4(0.596, 0.133, 0.408, 1.0), line * loud);
      }
    }
  }

  if (uShow.y > 0.001 && allowsEffect(8)) {
    // Valore delle case: reticolato di rombi (solo contorno) su centro abitato, zone commerciali e cascine.
    // Tacca 0: rombi piccoli; 1: più grandi; 2: si toccano; 3: una seconda trama sfalsata, più fitta.
    // Il colore passa da baby blue a blu scuro / grigiastro.
    c = fxCol(uEC, uv, 0);
    if (c.a > 0.001) {
      float sv = uStep.y;
      vec2 g = uv * 30.0;
      vec2 q1 = fract(g) - 0.5, q2 = fract(g + vec2(0.5, 0.0)) - 0.5;
      float d1 = abs(q1.x) + abs(q1.y), d2 = abs(q2.x) + abs(q2.y);
      float R = tbl3(vec3(0.13), vec3(0.25), vec3(0.5), vec3(0.5), sv).r;
      float lw = 0.032, e = fwidth(g.x) * 0.9 + 1e-4;
      float l1 = 1.0 - smoothstep(lw - e, lw + e, abs(d1 - R));
      float l2 = (1.0 - smoothstep(lw - e, lw + e, abs(d2 - 0.5))) * clamp(sv - 2.0, 0.0, 1.0);
      vec3 tint = tbl3(vec3(0.62, 0.81, 0.96), vec3(0.45, 0.61, 0.82), vec3(0.30, 0.40, 0.58), vec3(0.20, 0.24, 0.34), sv);
      float opacity = tbl3(vec3(1.0), vec3(0.9), vec3(0.78), vec3(0.66), sv).r;   // più fitto → un po' più trasparente
      col = over(col, vec4(tint * c.a, c.a), max(l1, l2) * opacity * uShow.y);
    }
  }

  if (uShow.w > 0.001) {
    c = fxCol(uAC, uv, 1);                                                   // consumo di suolo
    float start = ab.g * 3.0;
    float brown = smoothstep(start, start + 0.12, uStep.w);
    c.rgb *= mix(vec3(0.21, 0.62, 0.32), vec3(0.46, 0.26, 0.12), brown);
    if (allowsEffect(3)) col = over(col, c, uShow.w * 0.85);

    c = fxCol(uAC, uv, 0);                                                   // falda e pozzi
    float water = 1.0 - aa.a;
    float dirtyRadius = tbl3(vec3(0.0), vec3(0.40), vec3(0.67), vec3(1.02), uStep.w).r;
    float dirt = smoothstep(0.0, 0.075, dirtyRadius - distance(uv, uOrigin));
    float row = uv.y * 220.0;
    float brick = fract(uv.x * 78.0 + mod(floor(row), 2.0) * 0.5);
    bool stripe = fract(row) < 0.70 && brick < 0.87;
    vec3 turquoise = vec3(0.10, 0.76, 0.80);
    vec3 waterColor = stripe ? mix(turquoise, vec3(0.48, 0.25, 0.06), dirt) : turquoise;
    if (fract(row) > 0.90) waterColor = vec3(0.79, 0.96, 0.95);
    vec3 wellColor = mix(turquoise, vec3(0.48, 0.25, 0.06), max(reach(ab.r, p.w), dirt));
    c.rgb *= mix(wellColor, waterColor, water);
    if (allowsEffect(5)) col = over(col, c, mix(reach(aa.r, p.w), uShow.w, water) * 0.95);
  }

  // posti di lavoro e flora e fauna sono pallini animati (js/entita.js)

  if (uShow.z > 0.001) {
    vec4 na = texture(uNA, uv), nb = texture(uNB, uv);
    float s = uStep.z;
    float pLine = near(s, 2.0) * off(nb.g, 1.1, 0.30) + near(s, 3.0) * off(nb.g, 3.0, 0.70);
    c = fxCol(uNC, uv, 1);                                                   // pressione sulle case
    vec3 outlineTint = tbl3(vec3(1.0, 0.85, 0.08), vec3(1.0, 0.77, 0.04), vec3(1.0, 0.69, 0.04), vec3(0.99, 0.61, 0.04), s);
    vec3 litOutline = outlineTint * c.a;
    c.rgb = mix(litOutline, vec3(0.92, 0.88, 0.64) * c.a, pLine);         // blackout: giallo spento, non scuro
    if (allowsEffect(9)) col = over(col, c, reach(na.g, p.z));

    c = fxCol(uNC, uv, 0);                                                   // bollette
    float billStage = locS(s, nb.r) * mix(0.87, 1.0, nb.r);
    c.rgb *= tbl3(vec3(1.0, 0.87, 0.08), vec3(1.0, 0.78, 0.03), vec3(0.99, 0.68, 0.02), vec3(0.97, 0.58, 0.02), billStage);
    if (allowsEffect(10)) col = over(col, c, reach(na.r, p.z));

    c = fxCol(uNC, uv, 2);                                                   // tralicci
    // la corrente scorre lungo le linee verso il data center (nb.b = fase lungo la linea);
    // dalla tacca 2 alcuni tratti di rete si interrompono (blackout), sempre restando nei gialli
    float stretch = floor(na.b * 16.0);
    float blackout = clamp(near(s, 2.0) * off(stretch + 0.4, 0.9, 0.35) + near(s, 3.0) * off(stretch + 0.4, 1.9, 0.6), 0.0, 1.0);
    float flow = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin((nb.b + uTime * 0.5) * 6.2831853));
    vec3 towerTint = tbl3(vec3(0.96, 0.84, 0.08), vec3(1.0, 0.80, 0.05), vec3(1.0, 0.74, 0.05), vec3(1.0, 0.68, 0.04), s);
    vec3 current = mix(towerTint, vec3(1.0, 0.98, 0.62), flow * 0.85);
    vec3 litTowers = mix(c.rgb, current * c.a, 0.86);
    c.rgb = mix(litTowers, vec3(0.90, 0.87, 0.66) * c.a, blackout);
    if (allowsEffect(11)) col = over(col, c, reach(na.b, p.z));
  }

  return col;
}

// Emissioni: nuvole di quadratini trasportate dal vento, dal sito verso il paese e intorno.
// Tante nuvole separate (non un'unica massa); ogni quadratino ha la sua trasparenza: più opaco al centro
// della nuvola, trasparente ai bordi, e cambia nel tempo. Salendo di tacca le nuvole sono di più e vanno
// più lontano. Non coprono il data center.
vec4 emissions(vec2 uv) {
  if (uShow.x <= 0.001 || !allowsEffect(2)) return vec4(0.0);
  float lvl = uShow.x * uStep.x;
  if (lvl < 0.01) return vec4(0.0);
  const float sq = 18.0 / 2048.0;
  vec2 cell = floor(uv / sq);
  vec2 cc = (cell + 0.5) * sq;
  vec2 toTown = uTown - uOrigin;
  float L = max(length(toTown), 0.05);
  vec2 wind = toTown / L;
  vec2 rel = cc - uOrigin;
  float along = dot(rel, wind);
  float side = abs(rel.x * wind.y - rel.y * wind.x);
  float r = length(rel);
  float grow = clamp((lvl - 1.0) / 2.0, 0.0, 1.0);
  float reachL = L * mix(0.4, 1.5, grow);
  float around = 1.0 - smoothstep(0.05 + 0.04 * lvl, 0.1 + 0.07 * lvl, r);
  float a0 = max(along, 0.0);
  float plume = (1.0 - smoothstep(reachL * 0.6, reachL, along)) * smoothstep(-0.06, 0.03, along)
              * (1.0 - smoothstep(0.05 + 0.3 * a0, 0.1 + 0.45 * a0, side));
  float env = max(around, plume * clamp(lvl - 0.4, 0.0, 1.0));
  // forme delle nuvole (grandi, lente) e dettaglio dei bordi
  vec2 drift = wind * uTime * 0.012 + vec2(sin(uTime * 0.07), cos(uTime * 0.05)) * 0.01;
  float shape = fbm((cc - drift) * 9.0);
  float edge = vnoise((cc - drift * 1.6) * 60.0);
  float cloud = smoothstep(0.4, 0.68, shape) * (0.75 + 0.35 * edge);
  float gate = mix(0.55 + 0.45 * smoothstep(0.3, 0.7, vnoise(vec2(uTime * 0.15, 3.1))), 1.0, grow);
  float dcd = texture(uSB, cc).a * 0.5;
  float dens = env * cloud * gate * smoothstep(0.004, 0.02, dcd);
  float th = mix(0.42, 0.16, clamp(lvl / 3.0, 0.0, 1.0));
  if (dens < th) return vec4(0.0);
  float core = smoothstep(th, th + 0.45, dens);
  float flick = hash2(cell + floor(uTime * 0.5 + hash2(cell) * 9.0));
  float a = mix(0.18, 0.92, core) * mix(0.55, 1.0, flick) * min(1.0, uShow.x * 2.0);
  return vec4(vec3(1.0, 0.62, 0.875) * a, a);
}
`;

// Le emissioni sono una passata trasparente sopra i pallini (comunità, lavoro, flora e fauna).
export function createEmissionsLayer(uniforms, { ground = false, lift = 0.01 } = {}) {
  const size = ground ? 0.5 : 1;
  const geometry = new THREE.PlaneGeometry(size, size);
  if (ground) geometry.rotateX(Math.PI / 2);
  else geometry.translate(0.5, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vMap;
      void main() {
        vMap = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vMap;
      ${FX_GLSL}
      void main() {
        gl_FragColor = emissions(vMap);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  if (ground) mesh.position.y = lift;
  else mesh.position.z = lift;
  mesh.renderOrder = 101;
  return mesh;
}

// Avanza tacche e visibilità verso i valori scelti
export function advance(step, stepTarget, show, showTarget, dt, slow = null) {
  for (let i = 0; i < 4; i++) {
    if (slow) {
      const goal = show.getComponent(i) * (step.getComponent(i) + 1), c = slow.getComponent(i);
      const d = (goal > c ? SLOW_UP : SLOW_DOWN) * dt;
      slow.setComponent(i, Math.abs(goal - c) <= d ? goal : c + Math.sign(goal - c) * d);
    }
    const c = step.getComponent(i), t = stepTarget.getComponent(i), d = STEP_SPEED * dt;
    step.setComponent(i, Math.abs(t - c) <= d ? t : c + Math.sign(t - c) * d);
    const sc = show.getComponent(i), st = showTarget.getComponent(i), sd = SHOW_SPEED * dt;
    show.setComponent(i, Math.abs(st - sc) <= sd ? st : sc + Math.sign(st - sc) * sd);
  }
}
