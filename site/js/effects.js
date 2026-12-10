// Effetti proiettati dall'alto sul modello (e sulla mini-mappa del pannello).
// Le immagini degli effetti sono disegnate da js/disegno.js a partire dall'OBJ.
//
// Ogni ambito ha 4 tacche (0–3 = scenari 1–4).
// Animazione: P = visibilità (0→1) × (tacca + 1). Un elemento della tacca k compare quando P supera
// k + 0.9·r, dove r è la sua distanza (relativa) dal data center: ogni passaggio parte dal sito e si allarga.
import * as THREE from 'three';

export const CAT_KEYS = ['salute', 'economia', 'energia', 'ambiente']; // = componenti x,y,z,w

// Velocità delle animazioni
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

export function effectUniforms(tex, origin, effect = -1, town = origin) {
  return {
    uSC: { value: tex.salute.C }, uSA: { value: tex.salute.A }, uSB: { value: tex.salute.B },
    uEC: { value: tex.economia.C }, uEA: { value: tex.economia.A }, uEB: { value: tex.economia.B },
    uNC: { value: tex.energia.C }, uNA: { value: tex.energia.A }, uNB: { value: tex.energia.B },
    uAC: { value: tex.ambiente.C }, uAB: { value: tex.ambiente.B },
    uStep: { value: new THREE.Vector4(0, 0, 0, 0) }, // tacca (0–3), animata
    uShow: { value: new THREE.Vector4(0, 0, 0, 0) }, // visibilità dell'ambito (0–1), animata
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
uniform sampler2D uAC; uniform sampler2D uAB;
uniform vec4 uStep;
uniform vec4 uShow;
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
float vnoise0(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
  float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// spento a scatti, a caso: rate = cambi al secondo, p = probabilità di essere spento
float off(float seed, float rate, float p) {
  float t = floor(uTime * rate + seed * 17.0);
  return step(hash1(t + seed * 91.7), p);
}
// blackout "vero": durata irregolare degli stati, e a ogni cambio la luce sfarfalla a scatti
// prima di spegnersi o riaccendersi. 1 = spento.
float blink(float seed, float rate, float p) {
  float t = uTime * rate + 1.6 * vnoise0(vec2(uTime * 0.37, seed * 13.0)) + seed * 17.0;
  float i = floor(t), f = fract(t);
  float st = step(hash1(i + seed * 91.7), p);
  float prev = step(hash1(i - 1.0 + seed * 91.7), p);
  float fast = step(0.45, hash1(floor(uTime * (9.0 + 9.0 * hash1(i + seed))) + seed * 7.3));
  float shake = f < 0.06 + 0.2 * hash1(i * 3.1 + seed) ? fast : st;
  // ogni tanto, anche acceso, un calo improvviso di un istante
  float dip = step(0.985, hash1(floor(uTime * 7.0) + seed * 5.1));
  return st != prev ? shake : max(st, dip);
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

float diamondPattern(vec2 grid, vec2 shift, float width) {
  vec2 offset = abs(fract(grid + shift) - 0.5);
  float edge = max(0.001, fwidth(grid.x) + fwidth(grid.y));
  float outline = abs(offset.x + offset.y - 0.24);
  return clamp((width - outline) / edge + 0.5, 0.0, 1.0) * smoothstep(0.0, edge, width);
}

float heatDot(vec2 offset, float radius, float pitch, float soft) {
  float visible = smoothstep(0.0, pitch * 0.09, radius);
  float disc = 1.0 - smoothstep(radius - soft, radius + soft, length(offset));
  // Quando il retino è troppo fine per il pixel, usa una copertura media stabile.
  float average = min(1.0, 3.14159 * pow(radius / pitch, 2.0));
  return visible * mix(disc, average, smoothstep(0.23, 0.48, soft / pitch));
}

vec3 applyEffects(vec3 col, vec2 uv) {
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return col;
  uv = clamp(uv, vec2(0.0006), vec2(0.9994));
  vec4 c;

  vec4 p = uShow * (uStep + 1.0);
  vec4 ab = uShow.w > 0.001 ? texture(uAB, uv) : vec4(1.0);

  // Dal livello più basso al più alto.
  if (uShow.x > 0.001) {
    // Calore: retino di pallini su griglia; la dimensione dei pallini disegna le zone più calde.
    // L'estensione segue lo slider e le macchie calde si spostano e respirano piano.
    if (allowsEffect(0)) {
      const float pitch = 6.0 / 2048.0;
      vec2 cc = (floor(uv / pitch) + 0.5) * pitch;
      vec4 heatData = texture(uSB, cc);
      float h = heatData.r * 4.5;                    // da che tacca si scalda (sfumato, senza bordi)
      // segue le zone di calore (tacche 2, 3, 4); il bordo è sfumato e un po' irregolare
      float blobs = fbm(cc * 9.0 + vec2(uTime * 0.012, -uTime * 0.009));
      // resta dentro l'area: il bordo si sfuma solo verso l'interno, con un'irregolarità morbida
      float dcd = heatData.a * 0.5;
      float close = 1.0 - smoothstep(0.025, 0.20, dcd);
      float heat = smoothstep(h + 0.03, h + 0.68, p.x - 0.30 * blobs);
      float far = smoothstep(0.15, 0.55, dcd);
      float swell = 0.5 + 0.5 * sin(uTime * 0.35 + blobs * 6.0);
      // più macchie: dentro le zone il retino ha chiazze più piene e più vuote; fuori qualche chiazza isolata
      float spots = vnoise(cc * 16.0 + vec2(-uTime * 0.01, uTime * 0.014));
      heat *= mix(0.85, 1.0, smoothstep(0.35, 0.6, spots));   // solo un po' di variazione dentro l'area
      float k = heat * (0.82 + 0.2 * swell);
      // nelle parti esterne il retino si dirada: le celle dispari si spengono (passo doppio)
      vec2 odd = mod(floor(uv / pitch), 2.0);
      k *= 1.0 - far * max(odd.x, odd.y);
      float rad = pitch * mix(0.50, 0.66, close) * clamp(k, 0.0, 1.02);
      float soft = max(fwidth(uv.x), fwidth(uv.y)) * 0.7;
      float dotA = heatDot(uv - cc, rad, pitch, soft);
      // vicino al data center il retino si infittisce: pallini anche negli spazi tra quelli della griglia
      if (close > 0.01) {
        vec2 c2 = floor(uv / pitch + 0.5) * pitch; // centro sfalsato più vicino
        float h2 = texture(uSB, c2).r * 4.5;
        float heat2 = smoothstep(h2 + 0.03, h2 + 0.68, p.x - 0.30 * blobs);
        float rad2 = pitch * 0.52 * clamp(heat2 * close * (0.7 + 0.4 * blobs), 0.0, 1.0);
        dotA = max(dotA, heatDot(uv - c2, rad2, pitch, soft));
      }
      col = over(col, vec4(1.0, 0.353, 0.212, 1.0), dotA * 0.95);
    }
    // Rumore: tratteggio di linee dritte inclinate, intere e ferme; la traccia è più spessa vicino al
    // data center e si assottiglia allontanandosi. Bordi della zona sfumati.
    if (allowsEffect(1)) {
      float hn = texture(uSB, uv).g * 4.5;
      float zone = smoothstep(hn - 0.4, hn + 0.9, p.x);
      if (zone > 0.001) {
        const float gap = 11.0;                                  // distanza tra le linee (pixel di tavola)
        float q = dot(uv * 2048.0, vec2(0.5, 0.8660254)) / gap;
        float dist = abs(fract(q) - 0.5) * gap;
        float prox = clamp(1.0 - distance(uv, uOrigin) / 0.32, 0.0, 1.0);
        // Il fronte parte dal data center e si deforma durante la propagazione.
        vec2 delta = uv - uOrigin;
        float r = length(delta);
        float irregular = vnoise0(delta * 14.0) - vnoise0(vec2(0.0));
        float wave = sin((r + 0.18 * irregular * smoothstep(0.0, 0.1, r)) * 55.0 - uTime * 3.2);
        float crest = smoothstep(-0.75, 0.85, wave);
        float pulse = mix(0.65, 1.32, crest);
        float w = zone * (3.2 + 7.0 * prox * prox) * pulse;
        float soft = fwidth(q) * gap;
        float line = (1.0 - smoothstep(w * 0.5 - soft, w * 0.5 + soft, dist)) * smoothstep(0.0, 0.5, zone);
        col = over(col, vec4(0.596, 0.133, 0.408, 1.0), line * mix(0.68, 1.0, crest));
      }
    }
  }

  if (uShow.y > 0.001 && allowsEffect(8)) {
    // La campitura resta fissa, i rombi diventano più fitti.
    c = fxCol(uEC, uv, 0);
    if (c.a > 0.001) {
      float stage = uStep.y;
      vec2 grid = uv * 26.0;
      float pattern = diamondPattern(grid, vec2(0.0), 0.045);
      pattern = max(pattern, diamondPattern(grid, vec2(0.5), 0.045 * smoothstep(0.0, 1.0, stage)));
      pattern = max(pattern, diamondPattern(grid, vec2(0.5, 0.0), 0.045 * smoothstep(1.0, 2.0, stage)));
      pattern = max(pattern, diamondPattern(grid, vec2(0.0, 0.5), 0.045 * smoothstep(2.0, 3.0, stage)));
      const vec3 tint = vec3(0.57, 0.67, 0.76);
      const vec3 patternTint = vec3(0.15, 0.27, 0.39);
      vec4 fill = vec4(tint * c.a, c.a);
      col = over(col, fill, 0.5 * uShow.y);
      col = over(col, vec4(patternTint * c.a, c.a), pattern * uShow.y);
    }
  }

  if (uShow.w > 0.001) {
    c = fxCol(uAC, uv, 1);                                                   // consumo di suolo
    float start = ab.g * 3.0;
    float brown = smoothstep(start, start + 0.12, uStep.w);
    c.rgb *= mix(vec3(0.21, 0.62, 0.32), vec3(0.46, 0.26, 0.12), brown);
    if (allowsEffect(3)) col = over(col, c, uShow.w * 0.85);

    c = fxCol(uAC, uv, 0);                                                   // falda
    float dirtyRadius = tbl3(vec3(0.0), vec3(0.40), vec3(0.67), vec3(1.02), uStep.w).r;
    float dirt = smoothstep(0.0, 0.075, dirtyRadius - distance(uv, uOrigin));
    float row = uv.y * 220.0;
    float brick = fract(uv.x * 78.0 + mod(floor(row), 2.0) * 0.5);
    bool stripe = fract(row) < 0.70 && brick < 0.87;
    vec3 turquoise = vec3(0.10, 0.76, 0.80);
    vec3 waterColor = stripe ? mix(turquoise, vec3(0.48, 0.25, 0.06), dirt) : turquoise;
    if (fract(row) > 0.90) waterColor = vec3(0.79, 0.96, 0.95);
    c.rgb *= waterColor;
    if (allowsEffect(5)) col = over(col, c, uShow.w * 0.95);
  }

  // posti di lavoro e flora e fauna sono pallini animati (js/entita.js)

  if (uShow.z > 0.001) {
    vec4 na = texture(uNA, uv), nb = texture(uNB, uv);
    float s = uStep.z;
    float pLine = clamp(near(s, 2.0) * blink(nb.g, 0.7, 0.30) + near(s, 3.0) * blink(nb.g, 1.3, 0.70), 0.0, 1.0);
    c = fxCol(uNC, uv, 1);                                                   // pressione sulle case
    vec3 outlineTint = tbl3(vec3(1.0, 0.85, 0.08), vec3(1.0, 0.77, 0.04), vec3(1.0, 0.69, 0.04), vec3(0.99, 0.61, 0.04), s);
    vec3 litOutline = outlineTint * c.a;
    float facilityOutline = 1.0 - nb.a;
    pLine = mix(pLine, smoothstep(1.45, 2.85, s), facilityOutline);
    c.rgb = mix(litOutline, vec3(0.04, 0.04, 0.05) * c.a, pLine);         // blackout: nero
    if (allowsEffect(9)) col = over(col, c, reach(na.g, p.z));

    c = fxCol(uNC, uv, 0);                                                   // bollette
    float billStage = locS(s, nb.r) * mix(0.87, 1.0, nb.r);
    c.rgb *= tbl3(vec3(1.0, 0.87, 0.08), vec3(1.0, 0.78, 0.03), vec3(0.99, 0.68, 0.02), vec3(0.97, 0.58, 0.02), billStage);
    // Le utenze perdono corrente in un ordine stabile, con una soglia diversa per edificio.
    float cutoff = mix(mix(1.05, 2.63, nb.r), mix(1.05, 5.2, nb.r), na.a);
    float outage = smoothstep(cutoff, cutoff + 0.22, s);
    c.rgb = mix(c.rgb, vec3(0.045, 0.043, 0.038) * c.a, outage);
    if (allowsEffect(10)) col = over(col, c, reach(na.r, p.z));

    c = fxCol(uNC, uv, 2);                                                   // tralicci
    // la corrente scorre lungo le linee dai tralicci vicini al data center verso le case
    // (nb.b = fase lungo la linea, cresce allontanandosi); ben evidente nelle prime due tacche.
    // Dalla tacca 2 alcuni tratti di rete si spengono (blackout, neri).
    float stretch = floor(na.b * 16.0);
    float blackout = clamp(near(s, 2.0) * blink(stretch + 0.4, 0.6, 0.35) + near(s, 3.0) * blink(stretch + 0.4, 1.2, 0.6), 0.0, 1.0);
    float early = 1.0 - smoothstep(1.0, 2.0, s);
    float wave = 0.5 + 0.5 * sin((nb.b - uTime * 0.6) * 6.2831853);
    float flow = smoothstep(mix(0.55, 0.62, early), 1.0, wave);
    vec3 towerTint = tbl3(vec3(0.96, 0.84, 0.08), vec3(1.0, 0.80, 0.05), vec3(1.0, 0.74, 0.05), vec3(1.0, 0.68, 0.04), s);
    vec3 base = mix(towerTint, vec3(0.80, 0.52, 0.03), early * 0.55);       // tra un impulso e l'altro più spento
    vec3 current = mix(base, vec3(1.0, 1.0, 0.86), flow * mix(0.85, 1.0, early));
    vec3 litTowers = mix(c.rgb, current * c.a, mix(0.86, 1.0, early));
    c.rgb = mix(litTowers, vec3(0.04, 0.04, 0.05) * c.a, blackout);
    if (allowsEffect(11)) col = over(col, c, reach(na.b, p.z));
  }

  // I cinque edifici restano sopra il tratteggio del rumore e gli altri effetti.
  if (uShow.x > 0.001 && (allowsEffect(0) || allowsEffect(1) || allowsEffect(2))) {
    float hall = texture(uSA, uv).a;
    float t = uStep.x / 3.0;
    vec3 glow = mix(vec3(0.85, 0.27, 0.22), vec3(0.72, 0.035, 0.025), t);
    glow *= 0.97 + 0.03 * sin(uTime * (1.5 + 2.5 * t) + uv.x * 300.0);
    col = over(col, vec4(glow, 1.0), hall * uShow.x);
  }
  return col;
}

// Emissioni: gruppetti di quadratini che partono dal data center e si allontanano, più verso il paese
// (vento). Tutti i quadratini hanno la stessa opacità; i gruppi sono piccoli e radi, con buchi.
// I gruppi sono più densi vicino al sito e si diffondono man mano che sale lo slider.
// ▼ REGOLAZIONI EMISSIONI
// EMI_CLUMP: grandezza dei gruppi. Numero più BASSO = gruppi più GRANDI (es. 18 grandi, 48 piccoli).
// EMI_SPEED: quanto in fretta i gruppi nascono e svaniscono (cambi al secondo).
const float EMI_CLUMP = 24.0;
const float EMI_SPEED = 0.12;
// EMI_GAP: distanza tra i gruppi alla tacca massima. Più ALTO = più radi (0.6 fitti, 0.75 molto radi).
const float EMI_GAP = 0.73;
vec4 emissions(vec2 uv) {
  if (uShow.x <= 0.001 || !allowsEffect(2)) return vec4(0.0);
  const float sq = 14.0 / 2048.0;
  vec2 cell = floor(uv / sq);
  vec2 cc = (cell + 0.5) * sq;
  float dcd = texture(uSB, cc).a * 0.5;                   // distanza dal bordo del data center
  // Ogni gruppo nasce e svanisce sul posto mentre le due trame si alternano.
  float lv = uStep.x / 3.0;                  // 0 alla tacca 1, 1 alla tacca 4
  float tt = uTime * EMI_SPEED;
  float i0 = floor(tt), f = smoothstep(0.0, 1.0, fract(tt));
  vec2 g = cc * EMI_CLUMP;
  float n0 = 0.7 * vnoise(g + hash1(i0) * 97.0) + 0.3 * vnoise(g * 2.3 + hash1(i0 + 0.5) * 53.0);
  float n1 = 0.7 * vnoise(g + hash1(i0 + 1.0) * 97.0) + 0.3 * vnoise(g * 2.3 + hash1(i0 + 1.5) * 53.0);
  // a metà scambio i due disegni si mediano: si riporta il contrasto, così il numero di gruppi resta costante
  float clump = 0.5 + (mix(n0, n1, f) - 0.5) / sqrt(f * f + (1.0 - f) * (1.0 - f));
  // EMI_GAP alto = gruppi più radi e distanziati; salendo di tacca ce ne sono un po' di più
  float local = 1.0 - smoothstep(0.018, 0.15, dcd);
  float th = EMI_GAP + 0.06 * (1.0 - lv) - 0.16 * local;
  float extent = 1.0 - smoothstep(0.14 + 0.20 * lv, 0.32 + 0.55 * lv, dcd);
  float prob = 0.9 * smoothstep(th - 0.02, th + 0.02, clump);
  float keep = hash2(cell + floor(uTime * 0.5 + hash2(cell * 1.7) * 9.0) * 0.37);
  float coverage = smoothstep(0.0, 0.04, prob - keep);
  float a = 0.68 * uShow.x * (0.65 + 0.35 * max(lv, local)) * coverage * extent;
  return vec4(vec3(1.0, 0.62, 0.875) * a, a);
}
`;

export function createMapLayer(uniforms, basemap, baseVisibility = { value: 1 }) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.translate(0.5, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uBase: { value: basemap }, uBaseVisibility: baseVisibility },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uBase;
      uniform float uBaseVisibility;
      varying vec2 vUv;
      ${FX_GLSL}
      void main() {
        vec3 col = texture(uBase, vUv).rgb * uBaseVisibility;
        gl_FragColor = vec4(applyEffects(col, vUv), 1.0);
      }`,
  });
  return new THREE.Mesh(geometry, material);
}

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

// Il trascinamento è diretto, il tocco sulla barra anima lo spostamento degli effetti.
export function advance(step, stepTarget, show, showTarget, dt, glide) {
  for (let i = 0; i < 4; i++) {
    const target = stepTarget.getComponent(i);
    const current = step.getComponent(i);
    const delta = target - current;
    const stride = 3.5 * dt;
    step.setComponent(i, glide?.getComponent(i) && Math.abs(delta) > stride
      ? current + Math.sign(delta) * stride : target);
    const sc = show.getComponent(i), st = showTarget.getComponent(i), sd = SHOW_SPEED * dt;
    show.setComponent(i, Math.abs(st - sc) <= sd ? st : sc + Math.sign(st - sc) * sd);
  }
}
