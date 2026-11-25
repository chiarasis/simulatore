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

export function effectUniforms(tex, fx) {
  return {
    uSC: { value: tex.salute.C }, uSA: { value: tex.salute.A }, uSB: { value: tex.salute.B },
    uEC: { value: tex.economia.C }, uEA: { value: tex.economia.A }, uEB: { value: tex.economia.B },
    uNC: { value: tex.energia.C }, uNA: { value: tex.energia.A }, uNB: { value: tex.energia.B },
    uAC: { value: tex.ambiente.C }, uAA: { value: tex.ambiente.A }, uAB: { value: tex.ambiente.B },
    uStep: { value: new THREE.Vector4(0, 0, 0, 0) }, // tacca (0–3), animata
    uShow: { value: new THREE.Vector4(0, 0, 0, 0) }, // visibilità dell'ambito (0–1), animata
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector2(fx.origin[0], fx.origin[1]) },
  };
}

export const FX_GLSL = /* glsl */`
uniform sampler2D uSC; uniform sampler2D uSA; uniform sampler2D uSB;
uniform sampler2D uEC; uniform sampler2D uEA; uniform sampler2D uEB;
uniform sampler2D uNC; uniform sampler2D uNA; uniform sampler2D uNB;
uniform sampler2D uAC; uniform sampler2D uAA; uniform sampler2D uAB;
uniform vec4 uStep;
uniform vec4 uShow;
uniform float uTime;
uniform vec2 uOrigin;

vec4 fxCol(sampler2D t, vec2 uv, int i) {
  vec2 q = vec2(float(i - (i / 2) * 2), float(i / 2));
  return texture(t, (q + uv) * 0.5);           // premoltiplicato
}
// 0 → 1 quando P supera la soglia codificata (v = 1: mai)
float reach(float v, float P) { return v > 0.985 ? 0.0 : smoothstep(v * 4.0, v * 4.0 + 0.14, P); }
// posizione (0–1) dell'elemento dentro la sua tacca
float rOf(float v) { float t = v * 4.0; return clamp((t - floor(t + 0.001)) / 0.9, 0.0, 1.0); }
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

vec3 applyEffects(vec3 col, vec2 uv) {
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return col;
  uv = clamp(uv, vec2(0.0006), vec2(0.9994));
  vec4 c;

  // ── AMBIENTE: acqua sotto terra · suolo · animali e piante ─────────────────
  if (uShow.w > 0.001) {
    float s = uStep.w, P = uShow.w * (s + 1.0);
    vec4 a = texture(uAA, uv), b = texture(uAB, uv);
    // falda: azzurra, diventa marrone dal data center
    c = fxCol(uAC, uv, 0);
    float dirty = reach(b.r, P);
    c.rgb *= mix(vec3(0.25, 0.58, 0.84), vec3(0.47, 0.30, 0.13), dirty);
    col = over(col, c, reach(a.r, P) * 0.9);
    // suolo: verde → cemento; verde di compensazione solo nello scenario 1
    c = fxCol(uAC, uv, 1);
    float cem = reach(b.g, P);
    c.rgb *= mix(vec3(0.38, 0.75, 0.50), vec3(0.36, 0.17, 0.18), cem);
    col = over(col, c, reach(a.g, P) * (1.0 - reach(a.a, P)));
    // animali e piante
    col = over(col, fxCol(uAC, uv, 2), reach(a.b, P) * (1.0 - reach(b.b, P)));
  }

  // ── ECONOMIA: valore delle case · lavoro (il traffico è in traffic.js) ─────
  if (uShow.y > 0.001) {
    float s = uStep.y, P = uShow.y * (s + 1.0);
    vec4 a = texture(uEA, uv), b = texture(uEB, uv);
    // case: blu intenso (valore che cresce) → grigio-blu
    c = fxCol(uEC, uv, 0);
    c.rgb *= tbl3(vec3(0.16, 0.40, 0.92), vec3(0.36, 0.53, 0.82), vec3(0.50, 0.58, 0.72), vec3(0.58, 0.61, 0.67), locS(s, rOf(a.r)));
    col = over(col, c, reach(a.r, P));
    col = over(col, fxCol(uEC, uv, 1), reach(a.g, P));                       // fessure
    // posti di lavoro: nello scenario 2 non sono stabili (vanno e vengono)
    float flick = mix(1.0, 0.25 + 0.75 * puff(b.g, 1.3), near(s, 1.0));
    col = over(col, fxCol(uEC, uv, 2), reach(a.b, P) * (1.0 - reach(b.r, P)) * flick);
    col = over(col, fxCol(uEC, uv, 3), reach(a.a, P));                       // × e strade rovinate
  }

  // ── ENERGIA: bollette · corrente in casa · tralicci ────────────────────────
  if (uShow.z > 0.001) {
    float s = uStep.z, P = uShow.z * (s + 1.0);
    vec4 a = texture(uNA, uv), b = texture(uNB, uv);
    // corrente: stabile (1–2), qualche calo (3), blackout frequenti (4)
    float pHouse = near(s, 2.0) * off(b.r, 0.6, 0.12) + near(s, 3.0) * off(b.r, 2.2, 0.5);
    float pLine = near(s, 2.0) * off(b.g, 0.7, 0.18) + near(s, 3.0) * off(b.g, 2.6, 0.55);
    // bollette: giallo chiaro → scuro
    c = fxCol(uNC, uv, 0);
    vec3 bill = tbl3(vec3(1.0, 0.96, 0.70), vec3(1.0, 0.87, 0.24), vec3(0.96, 0.70, 0.0), vec3(0.82, 0.48, 0.0), locS(s, rOf(a.r)));
    c.rgb *= mix(bill, vec3(0.56, 0.56, 0.53), pHouse);
    col = over(col, c, reach(a.r, P));
    // contorno del centro abitato
    c = fxCol(uNC, uv, 1);
    float lit = (1.0 - pLine) * (1.0 + 0.15 * near(s, 0.0));
    c.rgb = mix(vec3(0.5, 0.5, 0.47) * c.a, min(c.rgb * lit, vec3(1.0)), 1.0 - pLine);
    col = over(col, c, reach(a.g, P));
    // tralicci
    col = over(col, fxCol(uNC, uv, 2), reach(a.b, P));
  }

  // ── SALUTE: calore · rumore · uccellini · aria ─────────────────────────────
  if (uShow.x > 0.001) {
    float s = uStep.x, P = uShow.x * (s + 1.0);
    vec4 a = texture(uSA, uv), b = texture(uSB, uv);
    col = over(col, fxCol(uSC, uv, 0), reach(a.r, P) * (0.78 + 0.22 * min(s / 3.0, 1.0)));
    col = over(col, fxCol(uSC, uv, 3), reach(a.a, P) * (1.0 - reach(b.a, P)));   // uccellini
    // rumore: onde che si allontanano dal data center; nello scenario 2 solo ogni tanto
    float d = length(uv - uOrigin);
    float wave = 0.55 + 0.45 * sin(d * 240.0 - uTime * 4.0);
    float ph = fract(uTime / 5.0);
    float burst = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.32, 0.5, ph));
    float loud = near(s, 1.0) * (0.12 + 0.88 * burst) + near(s, 2.0) * 0.72 + near(s, 3.0) + near(s, 0.0);
    col = over(col, fxCol(uSC, uv, 1), reach(a.g, P) * loud * wave);
    // aria: nello scenario 2 il fumo va e viene
    float smoke = mix(1.0, 0.15 + 0.85 * puff(b.b, 0.8), near(s, 1.0));
    col = over(col, fxCol(uSC, uv, 2), reach(a.b, P) * smoke);
  }
  return col;
}
`;

// Avanza tacche e visibilità verso i valori scelti
export function advance(step, stepTarget, show, showTarget, dt) {
  for (let i = 0; i < 4; i++) {
    const c = step.getComponent(i), t = stepTarget.getComponent(i), d = STEP_SPEED * dt;
    step.setComponent(i, Math.abs(t - c) <= d ? t : c + Math.sign(t - c) * d);
    const sc = show.getComponent(i), st = showTarget.getComponent(i), sd = SHOW_SPEED * dt;
    show.setComponent(i, Math.abs(st - sc) <= sd ? st : sc + Math.sign(st - sc) * sd);
  }
}
