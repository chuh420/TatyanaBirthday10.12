export const skyVert = `#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

export const skyFrag = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uTop, uMid, uHor, uHillA, uHillB, uSunCol;
uniform vec4 uSun;
uniform vec4 uMoon;
uniform float uStars;
uniform float uDrift;
out vec4 o;

float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n1(float x){ float i = floor(x), f = fract(x); float u = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), u); }

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float e = 1.5 / uRes.y;

  vec3 col = mix(uHor, uMid, smoothstep(0.08, 0.52, uv.y));
  col = mix(col, uTop, smoothstep(0.45, 1.0, uv.y));

  float sv = uSun.w;
  vec2 sp = vec2(uSun.x * asp, uSun.y);
  float sd = length(p - sp);
  float sr = uSun.z;
  col += uSunCol * exp(-sd * sd / (sr * sr * 14.0)) * 0.3 * sv;
  col += uSunCol * exp(-sd / (sr * 6.0)) * 0.1 * sv;
  col = mix(col, uSunCol * 1.15 + 0.1, smoothstep(sr + e, sr - e, sd) * sv);

  if (uStars > 0.0) {
    vec2 g = p * 70.0;
    vec2 c = floor(g);
    float h = h21(c);
    if (h > 0.972) {
      vec2 off = vec2(h21(c + 3.1), h21(c + 7.7)) * 0.6 + 0.2;
      float d = length(fract(g) - off);
      float tw = 0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 60.0);
      float s = smoothstep(0.11, 0.0, d) * tw + exp(-d * d * 60.0) * 0.25 * tw;
      col += vec3(1.0, 0.95, 0.88) * s * uStars * smoothstep(0.22, 0.5, uv.y) * (0.5 + (h - 0.972) * 18.0);
    }
  }

  float mv = uMoon.w;
  if (mv > 0.0) {
    vec2 mp = vec2(uMoon.x * asp, uMoon.y);
    float md = length(p - mp);
    float mr = uMoon.z;
    float disc = smoothstep(mr + e, mr - e, md);
    float cut = smoothstep(mr + e, mr - e, length(p - mp - vec2(mr * 0.42, mr * 0.22)));
    col += vec3(0.75, 0.8, 1.0) * exp(-md * md / (mr * mr * 22.0)) * 0.22 * mv;
    col = mix(col, vec3(1.0, 0.96, 0.86), disc * (1.0 - cut) * mv);
  }

  float hb = 0.27 + 0.05 * n1(uv.x * 4.0 + 3.0 + uDrift * 0.15) + 0.025 * sin(uv.x * 7.0 + 1.0);
  float hm = smoothstep(hb + e, hb - e, uv.y);
  vec3 hillA = mix(uHillA, uHor, 0.25 * smoothstep(hb - 0.12, hb, uv.y));
  col = mix(col, hillA, hm);

  float hf = 0.15 + 0.02 * sin(uv.x * 6.2 + 1.3) + 0.012 * sin(uv.x * 13.7 + 0.4);
  float fm = smoothstep(hf + e, hf - e, uv.y);
  vec3 hillB = uHillB * (0.82 + 0.18 * smoothstep(0.0, hf, uv.y));
  col = mix(col, hillB, fm);

  col += (h21(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 128.0;
  o = vec4(col, 1.0);
}`

export const spriteVert = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aA;
layout(location = 2) in vec4 aB;
layout(location = 3) in vec4 aC;
uniform vec2 uView;
out vec2 vUv;
out vec4 vCol;
out vec2 vP;
out vec2 vSize;
flat out int vType;
void main(){
  float c = cos(aB.x), s = sin(aB.x);
  vec2 q = aCorner * aA.zw;
  vec2 pos = aA.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  gl_Position = vec4(pos.x / uView.x * 2.0 - 1.0, 1.0 - pos.y / uView.y * 2.0, 0.0, 1.0);
  vUv = aCorner;
  vCol = aC;
  vP = aB.zw;
  vSize = aA.zw;
  vType = int(aB.y + 0.5);
}`

export const spriteFrag = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vCol;
in vec2 vP;
in vec2 vSize;
flat in int vType;
uniform float uTime;
out vec4 o;

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

vec4 glow(){
  float d = dot(vUv, vUv);
  float g = exp(-d * 4.5) * (1.0 - smoothstep(0.6, 1.0, d));
  g += exp(-d * 40.0) * vP.y;
  return vec4(vCol.rgb * g * vCol.a, g * vCol.a * vP.x);
}

vec4 petal(){
  float t = (1.0 - vUv.y) * 0.5;
  float w = 0.92 * pow(sin(3.14159 * pow(clamp(t, 0.0, 1.0), 0.72)), 0.85);
  float notch = 0.08 * exp(-vUv.x * vUv.x * 40.0) * smoothstep(0.82, 1.0, t);
  float d = abs(vUv.x) - w;
  float aa = fwidth(d) * 1.2 + 0.001;
  float m = smoothstep(aa, -aa, d) * step(t + notch, 1.0) * step(0.0, t);
  vec3 c = vCol.rgb * mix(0.72, 1.12, smoothstep(0.0, 0.85, t));
  c *= 1.0 - 0.16 * exp(-vUv.x * vUv.x * 90.0) * (1.0 - t);
  c += 0.1 * smoothstep(-0.28, 0.0, d);
  float a = m * vCol.a;
  return vec4(c * a, a);
}

vec4 flower(){
  vec2 u = vUv;
  float r = length(u);
  float ang = atan(u.y, u.x);
  float n = mod(vP.x, 20.0);
  float st = floor(vP.x / 20.0 + 0.001);
  float open = vP.y;
  float pc = abs(cos(n * ang * 0.5));
  float R;
  float cr = 0.17;
  if (st < 0.5) {
    R = mix(0.5, 1.0, pow(pc, 0.55));
  } else if (st < 1.5) {
    R = mix(0.28, 1.0, pow(pc, 5.0));
    cr = 0.27;
  } else {
    R = mix(0.62, 1.0, pow(pc, 0.7));
  }
  R *= mix(0.42, 1.0, open);
  float d = r - R;
  float aa = fwidth(r) * 1.3 + 0.002;
  float m = smoothstep(aa, -aa, d);
  float f = clamp(r / R, 0.0, 1.0);
  vec3 c = vCol.rgb * (0.6 + 0.5 * smoothstep(0.0, 0.95, f));
  c *= 0.8 + 0.2 * pow(pc, 0.35);
  c += 0.07 * smoothstep(0.7, 1.0, f);
  if (st > 1.5) {
    float pc2 = abs(cos(n * (ang + 3.14159 / n) * 0.5));
    float R2 = mix(0.4, 0.66, pow(pc2, 0.7)) * mix(0.42, 1.0, open);
    float m2 = smoothstep(aa, -aa, r - R2);
    vec3 c2 = vCol.rgb * (0.78 + 0.45 * smoothstep(0.0, R2, r)) * (0.85 + 0.15 * pow(pc2, 0.35));
    c = mix(c, c2, m2);
    float R3 = 0.3 * mix(0.42, 1.0, open);
    float m3 = smoothstep(aa, -aa, r - R3 * (0.85 + 0.15 * abs(cos(n * ang * 0.5 + 1.0))));
    c = mix(c, vCol.rgb * (0.62 + 0.6 * r / R3), m3);
  }
  float crr = cr * mix(0.6, 1.0, open);
  float cm = smoothstep(aa, -aa, r - crr);
  float dots = step(0.55, h21(floor(u * 22.0) + n));
  vec3 cc = mix(vec3(0.78, 0.45, 0.12), vec3(1.0, 0.84, 0.35), smoothstep(crr, 0.0, r) * 0.7 + dots * 0.3);
  if (st > 1.5) cc = vCol.rgb * 0.55;
  float lum = max(vCol.r, max(vCol.g, vCol.b));
  c = mix(c, cc * clamp(lum * 1.05, 0.3, 1.0), cm);
  float a = m * vCol.a;
  return vec4(c * a, a);
}

vec4 capsule(){
  vec2 q = vUv * vSize;
  float hl = max(vSize.x - vSize.y, 0.0);
  float d = length(vec2(max(abs(q.x) - hl, 0.0), q.y)) - vSize.y * 0.8;
  float m = smoothstep(0.7, -0.7, d);
  float k = q.y / vSize.y;
  vec3 c = vCol.rgb * (0.82 + 0.3 * (1.0 - abs(k + 0.25)));
  float a = m * vCol.a;
  return vec4(c * a, a);
}

vec4 leaf(){
  float t = (vUv.x + 1.0) * 0.5;
  float w = 0.9 * pow(sin(3.14159 * pow(t, 0.8)), 0.9) * (1.0 - 0.15 * t);
  float y = vUv.y - 0.12 * sin(t * 3.14159);
  float d = abs(y) - w;
  float aa = fwidth(d) * 1.2 + 0.001;
  float m = smoothstep(aa, -aa, d);
  vec3 c = vCol.rgb * (0.78 + 0.32 * smoothstep(-w, w, y));
  c *= 1.0 - 0.25 * exp(-y * y * 300.0) * (1.0 - t * 0.6);
  float a = m * vCol.a;
  return vec4(c * a, a);
}

vec4 blade(){
  float t = (1.0 - vUv.y) * 0.5;
  float w = pow(1.0 - t, 0.8) * 0.95;
  float x = vUv.x - 0.3 * t * t * vP.x;
  float d = abs(x) - w;
  float aa = fwidth(d) * 1.2 + 0.001;
  float m = smoothstep(aa, -aa, d);
  vec3 c = vCol.rgb * mix(0.55, 1.15, t);
  float a = m * vCol.a;
  return vec4(c * a, a);
}

vec4 smoke(){
  float d = dot(vUv, vUv);
  float n = h21(floor((vUv + vP.x) * 3.0)) * 0.3;
  float g = exp(-d * (3.0 + n)) * (1.0 - smoothstep(0.55, 1.0, d));
  float a = g * vCol.a;
  return vec4(vCol.rgb * a, a);
}

vec4 flame(){
  float seed = vP.x;
  float y = (1.0 - vUv.y) * 0.5;
  float wob = sin(uTime * 13.0 + seed * 7.0 + y * 6.0) * 0.07 + sin(uTime * 23.0 + seed) * 0.03;
  float x = vUv.x - wob * y * y * 2.0;
  float w = 0.62 * sin(3.14159 * pow(clamp(1.0 - y, 0.0, 1.0), 1.7));
  float d = abs(x) - w;
  float aa = fwidth(d) * 1.2 + 0.002;
  float m = smoothstep(aa, -aa, d);
  float inner = smoothstep(0.0, -w * 0.9 - 0.001, d * 1.0 + 0.12 * y);
  vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.82, 0.32), inner);
  c = mix(c, vec3(1.0, 0.98, 0.88), smoothstep(0.3, 1.0, inner) * smoothstep(0.75, 0.25, y));
  c = mix(c, vec3(0.35, 0.45, 1.0), smoothstep(0.18, 0.0, y) * 0.6);
  float a = m * vCol.a;
  return vec4(c * a * 1.1, a * 0.85);
}

vec4 sparkle(){
  vec2 u = abs(vUv);
  float g = exp(-u.y * 14.0) * (1.0 - u.x) + exp(-u.x * 14.0) * (1.0 - u.y);
  g = clamp(g, 0.0, 1.0) + exp(-dot(vUv, vUv) * 30.0);
  return vec4(vCol.rgb * g * vCol.a, 0.0);
}

void main(){
  vec4 c;
  if (vType == 0) c = glow();
  else if (vType == 1) c = petal();
  else if (vType == 2) c = flower();
  else if (vType == 3) c = capsule();
  else if (vType == 4) c = leaf();
  else if (vType == 5) c = blade();
  else if (vType == 6) c = smoke();
  else if (vType == 7) c = flame();
  else c = sparkle();
  if (c.a <= 0.0 && dot(c.rgb, c.rgb) <= 0.0) discard;
  o = c;
}`
