var e={Glow:0,Petal:1,Flower:2,Stem:3,Leaf:4,Blade:5,Smoke:6,Flame:7,Sparkle:8},t=12,n=9e3;function r(e,t,n){let r=e.createShader(t);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(r)||`shader`);return r}function i(e,t,n){let i=e.createProgram();if(e.attachShader(i,r(e,e.VERTEX_SHADER,t)),e.attachShader(i,r(e,e.FRAGMENT_SHADER,n)),e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))throw Error(e.getProgramInfoLog(i)||`link`);return i}var a=class{gl;canvas;w=1;h=1;dpr=1;maxDpr=2;data=new Float32Array(n*t);n=0;sky;spr;vao;inst;skyVao;su={};pu={};constructor(e){this.canvas=e;let t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:`high-performance`});if(!t)throw Error(`webgl2`);this.gl=t,this.sky=i(t,`#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,`#version 300 es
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
}`),this.spr=i(t,`#version 300 es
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
}`,`#version 300 es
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
}`);for(let e of[`uRes`,`uTime`,`uTop`,`uMid`,`uHor`,`uHillA`,`uHillB`,`uSunCol`,`uSun`,`uMoon`,`uStars`,`uDrift`])this.su[e]=t.getUniformLocation(this.sky,e);for(let e of[`uView`,`uTime`])this.pu[e]=t.getUniformLocation(this.spr,e);this.skyVao=t.createVertexArray(),this.vao=t.createVertexArray(),t.bindVertexArray(this.vao);let n=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.inst=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.inst),t.bufferData(t.ARRAY_BUFFER,this.data.byteLength,t.DYNAMIC_DRAW);for(let e=0;e<3;e++)t.enableVertexAttribArray(1+e),t.vertexAttribPointer(1+e,4,t.FLOAT,!1,48,e*16),t.vertexAttribDivisor(1+e,1);t.bindVertexArray(null)}resize(e,t){this.w=e,this.h=t,this.dpr=Math.min(window.devicePixelRatio||1,this.maxDpr);let n=Math.round(e*this.dpr),r=Math.round(t*this.dpr);(this.canvas.width!==n||this.canvas.height!==r)&&(this.canvas.width=n,this.canvas.height=r)}begin(){this.n=0}push(e,r,i,a,o,s,c,l,u,d,f,p){if(this.n>=n||p<=.003)return;let m=Math.max(i,a)*1.5;if(r+m<-40||r-m>this.h+40||e+m<-40||e-m>this.w+40)return;let h=this.data,g=this.n*t;h[g]=e,h[g+1]=r,h[g+2]=i,h[g+3]=a,h[g+4]=o,h[g+5]=s,h[g+6]=c,h[g+7]=l,h[g+8]=u,h[g+9]=d,h[g+10]=f,h[g+11]=p,this.n++}draw(e,n){let r=this.gl;r.viewport(0,0,this.canvas.width,this.canvas.height),r.disable(r.BLEND),r.useProgram(this.sky);let i=this.su;r.uniform2f(i.uRes,this.canvas.width,this.canvas.height),r.uniform1f(i.uTime,e),r.uniform3fv(i.uTop,n.top),r.uniform3fv(i.uMid,n.mid),r.uniform3fv(i.uHor,n.hor),r.uniform3fv(i.uHillA,n.hillA),r.uniform3fv(i.uHillB,n.hillB),r.uniform3fv(i.uSunCol,n.sunCol),r.uniform4fv(i.uSun,n.sun),r.uniform4fv(i.uMoon,n.moon),r.uniform1f(i.uStars,n.stars),r.uniform1f(i.uDrift,n.drift),r.bindVertexArray(this.skyVao),r.drawArrays(r.TRIANGLES,0,3),this.n>0&&(r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE_MINUS_SRC_ALPHA),r.useProgram(this.spr),r.uniform2f(this.pu.uView,this.w,this.h),r.uniform1f(this.pu.uTime,e),r.bindVertexArray(this.vao),r.bindBuffer(r.ARRAY_BUFFER,this.inst),r.bufferSubData(r.ARRAY_BUFFER,0,this.data,0,this.n*t),r.drawArraysInstanced(r.TRIANGLE_STRIP,0,4,this.n)),r.bindVertexArray(null)}},o=e=>{let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},s=[{t:0,top:o(`#090c24`),mid:o(`#1d1b48`),hor:o(`#4a3364`),hillA:o(`#1b1838`),hillB:o(`#0e0f24`),sunCol:o(`#ffb38a`),sun:[.12,-.3],moon:[.78,.8],stars:.9,tint:[.5,.48,.7],glow:.7},{t:.25,top:o(`#34407c`),mid:o(`#d4889f`),hor:o(`#f7b48e`),hillA:o(`#77587f`),hillB:o(`#3a2e55`),sunCol:o(`#ffd2a0`),sun:[.24,.2],moon:[.9,1.3],stars:.15,tint:[.98,.84,.86],glow:.15},{t:.48,top:o(`#4d9bdc`),mid:o(`#9ccdee`),hor:o(`#ecf2da`),hillA:o(`#8cba98`),hillB:o(`#4c8757`),sunCol:o(`#ffe9a8`),sun:[.78,.86],moon:[.9,1.3],stars:0,tint:[1,1,1],glow:0},{t:.72,top:o(`#2b245e`),mid:o(`#d25c7a`),hor:o(`#ffa25a`),hillA:o(`#683d6b`),hillB:o(`#311e3d`),sunCol:o(`#ffab6a`),sun:[.78,.17],moon:[.7,-.3],stars:.1,tint:[1,.8,.74],glow:.2},{t:.9,top:o(`#03061a`),mid:o(`#0a1540`),hor:o(`#1e2c64`),hillA:o(`#111b3e`),hillB:o(`#070c22`),sunCol:o(`#ff9a60`),sun:[.9,-.35],moon:[.76,.8],stars:1,tint:[.46,.5,.78],glow:1},{t:1,top:o(`#03061a`),mid:o(`#0a1540`),hor:o(`#1e2c64`),hillA:o(`#111b3e`),hillB:o(`#070c22`),sunCol:o(`#ff9a60`),sun:[.9,-.35],moon:[.76,.8],stars:1,tint:[.46,.5,.78],glow:1}],c=(e,t,n)=>e+(t-e)*n,l=(e,t,n)=>[c(e[0],t[0],n),c(e[1],t[1],n),c(e[2],t[2],n)];function u(e,t,n){e=Math.min(1,Math.max(0,e));let r=0;for(;r<s.length-2&&e>s[r+1].t;)r++;let i=s[r],a=s[r+1],o=(e-i.t)/(a.t-i.t),u=o*o*(3-2*o),d=.045*Math.min(1.4,Math.max(.8,1/n));return{sky:{top:l(i.top,a.top,u),mid:l(i.mid,a.mid,u),hor:l(i.hor,a.hor,u),hillA:l(i.hillA,a.hillA,u),hillB:l(i.hillB,a.hillB,u),sunCol:l(i.sunCol,a.sunCol,u),sun:[c(i.sun[0],a.sun[0],u),c(i.sun[1],a.sun[1],u),d,1],moon:[c(i.moon[0],a.moon[0],u),c(i.moon[1],a.moon[1],u),d*.75,1],stars:c(i.stars,a.stars,u),drift:t},light:{tint:l(i.tint,a.tint,u),night:c(i.glow,a.glow,u)}}}function d(e,t,n){let r=e/t;return n*(1-(.15+.02*Math.sin(r*6.2+1.3)+.012*Math.sin(r*13.7+.4)))}function f(e,t,n,r,i){let a=document.createElement(`canvas`).getContext(`2d`);a.font=t(100);let o=1;for(let t of e)o=Math.max(o,a.measureText(t).width);let s=Math.min(r,100*n/o),c=s*i;return{lines:e,size:s,lineH:c,height:c*e.length+s*.25}}function p(e,t,n,r,i=0){e.textAlign=`center`,e.textBaseline=`alphabetic`,e.font=n(t.size),e.lineJoin=`round`,e.lineWidth=i,t.lines.forEach((n,a)=>{let o=t.lineH*a+t.size*.82;e.fillText(n,r/2,o),i>0&&e.strokeText(n,r/2,o)})}function m(e,t,n,r,i,a=0){let o=Math.ceil(n),s=Math.ceil(e.height),c=document.createElement(`canvas`);c.width=o,c.height=s;let l=c.getContext(`2d`,{willReadFrequently:!0});l.fillStyle=`#fff`,l.strokeStyle=`#fff`,p(l,e,t,o,a);let u=l.getImageData(0,0,o,s).data,d=[];for(let t=r/2;t<s;t+=r)for(let n=r/2;n<o;n+=r*.866){let a=Math.round(t/r)%2*r*.433,s=Math.round(n+a),c=Math.round(t);s>=o||u[(c*o+s)*4+3]>110&&d.push({x:s+(Math.random()-.5)*i,y:c+(Math.random()-.5)*i,line:Math.min(e.lines.length-1,Math.floor(c/e.lineH))})}return d}var h=440,g=e=>h*2**((e-69)/12);function _(e,t,n,r,i,a=3.2){let o=g(n),s=[1,2.003,3.01,4.02,5.04],c=[1,.42,.16,.08,.035],l=e.createGain();l.gain.value=i*.22,l.connect(t),s.forEach((t,n)=>{let i=e.createOscillator();i.type=`sine`,i.frequency.value=o*t;let s=e.createGain(),u=a/(1+n*.9);s.gain.setValueAtTime(0,r),s.gain.linearRampToValueAtTime(c[n],r+.006),s.gain.exponentialRampToValueAtTime(8e-4,r+u),i.connect(s),s.connect(l),i.start(r),i.stop(r+u+.05)})}function ee(e,t,n,r,i){let a=g(n),o=[[1,1,1.6],[2,.35,.9],[3,.12,.5],[5.4,.06,.25]],s=e.createGain();s.gain.value=i*.2,s.connect(t);for(let[t,n,i]of o){let o=e.createOscillator();o.type=`sine`,o.frequency.value=a*t;let c=e.createGain();c.gain.setValueAtTime(0,r),c.gain.linearRampToValueAtTime(n,r+.004),c.gain.exponentialRampToValueAtTime(6e-4,r+i),o.connect(c),c.connect(s),o.start(r),o.stop(r+i+.05)}}function te(e,t){let n=e.sampleRate,r=Math.floor(n*t),i=e.createBuffer(2,r,n);for(let e=0;e<2;e++){let t=i.getChannelData(e);for(let e=0;e<r;e++)t[e]=(Math.random()*2-1)*(1-e/r)**2.6}return i}function ne(e,t){let n=e.createGain();n.gain.value=.9;let r=e.createBiquadFilter();r.type=`lowpass`,r.frequency.value=5200;let i=e.createConvolver();i.buffer=te(e,3.2);let a=e.createGain();return a.gain.value=.42,n.connect(r),r.connect(t),r.connect(i),i.connect(a),a.connect(t),n}var v=60/108,y=[[69,.75],[69,.25],[71,1],[69,1],[74,1],[73,2],[69,.75],[69,.25],[71,1],[69,1],[76,1],[74,2],[69,.75],[69,.25],[81,1],[78,1],[74,1],[73,1],[71,2],[79,.75],[79,.25],[78,1],[74,1],[76,1],[74,3]],re=[[50,1],[45,4],[45,7],[50,10],[50,13],[43,16],[45,20],[50,23]];async function ie(e){let t=.2+y.reduce((e,[,t])=>e+t,0)*v+4,n=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,Math.ceil(t*e),e),r=ne(n,n.destination),i=.2;for(let[e,t]of y)ee(n,r,e+12,i,.9),i+=t*v;for(let[e,t]of re)_(n,r,e,.2+t*v,.35,3);return n.startRendering()}var ae=class{ctx;master;bus;timer=0;song=null;nextBeat=0;beat=0;ambient=!0;enabled=!0;constructor(){let e=window.AudioContext||window.webkitAudioContext;try{this.ctx=new e({latencyHint:`playback`})}catch{this.ctx=new e}this.master=this.ctx.createGain(),this.master.gain.value=0,this.master.connect(this.ctx.destination),this.bus=ne(this.ctx,this.master),document.addEventListener(`visibilitychange`,()=>{document.hidden?this.ctx.suspend():this.enabled&&this.ctx.resume()})}start(){this.ctx.resume(),this.setOn(!0),this.nextBeat=this.ctx.currentTime+.3,this.timer||=window.setInterval(()=>this.schedule(),90),window.setTimeout(()=>this.prepare(),4e3)}prepare(){return this.song||=ie(this.ctx.sampleRate).catch(()=>null),this.song}setOn(e){this.enabled=e;let t=this.master.gain,n=this.ctx.currentTime;t.cancelScheduledValues(n),t.setValueAtTime(t.value,n),t.linearRampToValueAtTime(e?.5:0,n+(e?1.6:.3)),e&&this.ctx.resume()}schedule(){if(!this.ambient)return;let e=[[50,62,66,69,73,76],[47,59,62,66,69,74],[43,55,59,62,66,71],[45,57,61,64,69,73]];for(;this.nextBeat<this.ctx.currentTime+.4;){let t=Math.floor(this.beat/16)%e.length,n=this.beat%16,r=e[t],i=this.nextBeat;n===0&&(_(this.ctx,this.bus,r[0],i,.55,5),_(this.ctx,this.bus,r[1],i+.02,.3,5));let a=[2,3,4,5,4,3,2,3];if(n%2==0||Math.random()<.18){let e=a[Math.floor(n/2)%a.length];Math.random()>.12&&_(this.ctx,this.bus,r[e],i,.22+Math.random()*.12,2.6)}n===8&&Math.random()<.6&&_(this.ctx,this.bus,r[5]+12,i,.16,3),this.beat++,this.nextBeat+=.4411764705882353}}async birthday(){this.ambient=!1;let e=await this.prepare(),t=4;if(e){let n=this.ctx.createBufferSource();n.buffer=e,n.connect(this.master),n.start(this.ctx.currentTime+.25),t=e.duration}window.setTimeout(()=>{this.ambient=!0,this.nextBeat=this.ctx.currentTime+.3},(t-1.5)*1e3)}};function oe(e,t,n,r,i,a){let o=a,s=()=>(o=o*16807%0x7fffffff)/0x7fffffff,c=(e+t)/2,l=e=>n+i*Math.sqrt(Math.max(0,1-((e-c)/r)**2)),u=[];for(let n=e+8;n<t-6;n+=14+s()*14)u.push([n,6+s()*26,6+s()*4]);let d=[];for(let n=e;n<=t+.01;n+=2){let e=4;for(let[t,r,i]of u){let a=Math.abs(n-t)/i;a<1&&(e=Math.max(e,4+r*Math.sqrt(1-a*a)))}d.push(`${n.toFixed(1)},${(l(n)+e).toFixed(1)}`)}return`M${e},${n} L${d.join(` L`)} L${t},${n} Z`}function se(e,t,n,r,i,a,o){let s=``;for(let c=0;c<=i;c++){let l=c/i*Math.PI;s+=`<circle cx="${(e-Math.cos(l)*n).toFixed(1)}" cy="${(t+Math.sin(l)*r).toFixed(1)}" r="${a}" fill="${o}"/>`}return s}function b(e,t,n,r){let i=``;for(let a=0;a<5;a++){let o=a/5*Math.PI*2;i+=`<circle cx="${(e+Math.cos(o)*n*.62).toFixed(1)}" cy="${(t+Math.sin(o)*n*.42).toFixed(1)}" r="${(n*.5).toFixed(1)}" fill="${r}"/>`}return`<g>${i}<circle cx="${e}" cy="${t}" r="${(n*.32).toFixed(1)}" fill="#ffd36b"/></g>`}function ce(e,t,n,r,i){let a=[`#ff7aa2`,`#7fd1ff`,`#ffd36b`,`#a98bff`,`#7de3b0`],o=7,s=()=>(o=o*16807%0x7fffffff)/0x7fffffff,c=``;for(let o=0;o<i;o++){let i=s()*Math.PI*2,l=Math.sqrt(s())*.86,u=e+Math.cos(i)*n*l,d=t+Math.sin(i)*r*l;Math.abs(u-170)<18||Math.abs(u-230)<18||(c+=`<rect x="${(u-3).toFixed(1)}" y="${(d-1).toFixed(1)}" width="6" height="2" rx="1" fill="${a[o%a.length]}" transform="rotate(${Math.round(s()*180)} ${u.toFixed(1)} ${d.toFixed(1)})"/>`)}return c}var le=`M-19,-36 C-12,-50 20,-50 20,-28 C20,-12 6,-6 -2,-5 C8,-5 24,2 22,20 C20,44 -14,48 -24,30`,ue=`M18,-20 A19,19 0 1 0 18,-19 M18,-20 C19,10 12,36 -16,44`;function de(e,t,n,r,i,a){return`<g transform="translate(${t} ${n})">
    <line x1="${i}" y1="${a+14}" x2="${i}" y2="${a}" stroke="#3a2a22" stroke-width="2.4" stroke-linecap="round"/>
    <circle class="wick" data-id="${r}" cx="${i}" cy="${a-1}" r="0.5" fill="none"/>
    <path d="${e}" fill="none" stroke="#b94a6c" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${e}" fill="none" stroke="url(#cand)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${e}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="22" stroke-dasharray="5 11" stroke-linejoin="round"/>
    <path d="${e}" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round" transform="translate(-4 -3)"/>
  </g>`}function fe(){return`<svg class="cake-svg" viewBox="0 0 400 420" role="img" aria-label="торт со свечами 3 и 9">
  <defs>
    <linearGradient id="tierA" x1="0" x2="1">
      <stop offset="0" stop-color="#d9718f"/><stop offset="0.35" stop-color="#f6a9bd"/><stop offset="0.7" stop-color="#f2a0b5"/><stop offset="1" stop-color="#c85f80"/>
    </linearGradient>
    <linearGradient id="tierB" x1="0" x2="1">
      <stop offset="0" stop-color="#e8cdb0"/><stop offset="0.38" stop-color="#fff4e6"/><stop offset="0.7" stop-color="#fbead6"/><stop offset="1" stop-color="#dcbd9c"/>
    </linearGradient>
    <linearGradient id="cand" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#ffd1e0"/><stop offset="1" stop-color="#ff8fb3"/>
    </linearGradient>
    <radialGradient id="litGlow">
      <stop offset="0" stop-color="#ffcf7a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse class="lit" cx="200" cy="150" rx="200" ry="170" fill="url(#litGlow)"/>
  <ellipse cx="200" cy="384" rx="178" ry="22" fill="#000" opacity="0.28"/>
  <ellipse cx="200" cy="374" rx="170" ry="24" fill="#e9e4f0"/>
  <ellipse cx="200" cy="370" rx="162" ry="19" fill="#f7f4fb"/>
  <path d="M60,250 L60,358 A140,18 0 0 0 340,358 L340,250 Z" fill="url(#tierA)"/>
  <path d="${oe(60,340,250,140,18,11)}" fill="#fff6f2"/>
  <ellipse cx="200" cy="250" rx="140" ry="18" fill="#fff8f5"/>
  ${se(200,356,138,18,22,4.2,`#fff6fa`)}
  <path d="M110,162 L110,246 A90,12 0 0 0 290,246 L290,162 Z" fill="url(#tierB)"/>
  <path d="${oe(110,290,162,90,12,5)}" fill="#f07c9c"/>
  <ellipse cx="200" cy="162" rx="90" ry="12" fill="#f58fab"/>
  ${se(200,244,88,12,16,3.6,`#f7a8c0`)}
  ${ce(200,162,82,9,34)}
  ${b(82,258,11,`#fff`)}
  ${b(318,258,11,`#fff`)}
  ${b(96,270,8,`#ffd9e6`)}
  ${b(304,270,8,`#ffd9e6`)}
  ${b(200,300,12,`#fff`)}
  ${b(150,296,8,`#ffe9f0`)}
  ${b(250,296,8,`#ffe9f0`)}
  ${de(le,170,120,`a`,1,-68)}
  ${de(ue,232,120,`b`,-1,-64)}
</svg>`}var x=e=>document.querySelector(e),S=(e,t)=>e+Math.random()*(t-e),C=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),pe=e=>1-(1-C(e))**3,me=e=>(e=C(e),e<.5?4*e*e*e:1-(-2*e+2)**3/2),w=e=>(e=C(e),1+2.9*(e-1)**3+1.9*(e-1)**2),T=(e,t,n)=>{let r=C((n-e)/(t-e));return r*r*(3-2*r)},E=e=>{let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},D=e=>e[Math.floor(Math.random()*e.length)],O=[`#ff8fab`,`#ffb3c6`,`#ff6f91`,`#f9c74f`,`#ffd6e0`,`#c77dff`,`#ff9e7a`,`#fff4f8`,`#e0aaff`,`#ffcad4`,`#ff85a1`,`#ffd0a6`].map(E),he=[[`#ffb3c6`,`#ff8fab`,`#ffd6e0`,`#ff85a1`,`#ffc2d4`],[`#ff8fab`,`#ff6f91`,`#ffb3c6`,`#f783ac`,`#ffa0b8`],[`#ffc078`,`#ffd6a5`,`#ffb37a`,`#ffe0b2`,`#ff9e7a`]].map(e=>e.map(E)),ge=[`#ff6f91`,`#ff8fab`,`#f9c74f`,`#c77dff`,`#ff9e7a`,`#ff85a1`].map(E),_e=E(`#4d8f45`),ve=E(`#5ea653`),ye=E(`#3f7a3c`),be=[1,.92,.55],xe=x(`#garden`),k=null;try{k=new a(xe)}catch{document.documentElement.classList.add(`no-gl`)}x(`#cakeBox`).innerHTML=fe(),document.querySelectorAll(`.paper .ln`).forEach((e,t)=>e.style.setProperty(`--i`,String(t)));var A=1,j=1,M=1,N=0,P=0,F=-1,I=!1,L={tint:[1,1,1],night:0},R=null,z=(e,t=1)=>{let n=L.tint;return[e[0]*(1+(n[0]-1)*t),e[1]*(1+(n[1]-1)*t),e[2]*(1+(n[2]-1)*t)]};function B(e,t,n,r,i,a,o,s,c,l){k.push(e,t,n,r,i,a,o,s,c[0],c[1],c[2],l)}var V=[...document.querySelectorAll(`.scene`)].map(e=>({el:e,t:Number(e.dataset.t),top:0,h:0})),H=[],Se=1,Ce=.7,U={x:0,y:0,w:0,h:0},W={x:0,y:0,w:0,h:0},G=[{x:0,y:0},{x:0,y:0}],we=1;function K(e){let t=e.getBoundingClientRect();return{x:t.left,y:t.top+window.scrollY,w:t.width,h:t.height}}function q(){Se=document.documentElement.scrollHeight;for(let e of V)e.top=e.el.offsetTop,e.h=e.el.offsetHeight;let e=V.filter(e=>e.h>0);H=[[e[0].top,e[0].t]];for(let t=1;t<e.length;t++)H.push([e[t].top-j*.65,e[t-1].t]),H.push([e[t].top+j*.25,e[t].t]);Ce=C((V.find(e=>e.el.classList.contains(`night`)).top-j*.3)/Math.max(1,Se-j),.2,.95);let t=K(x(`#heroWord`)),n=K(x(`#nightWord`));if(U.w>0){let e=t.x-U.x,n=t.y-U.y;if(e||n)for(let t of Z)t.tx+=e,t.ty+=n}if(W.w>0){let e=n.x-W.x,t=n.y-W.y;if(e||t)for(let n of Ye)n.tx+=e,n.ty+=t,n.hy+=t}Object.assign(U,t),Object.assign(W,n),[...document.querySelectorAll(`.wick`)].forEach((e,t)=>{let n=K(e);G[t].x=n.x+n.w/2,G[t].y=n.y+n.h/2}),we=x(`#cakeBox`).getBoundingClientRect().width/400}function Te(){let e=N+j*.5;if(e<=H[0][0])return H[0][1];for(let t=0;t<H.length-1;t++){let[n,r]=H[t],[i,a]=H[t+1];if(e<=i)return r+(a-r)*T(n,i,e)}return H[H.length-1][1]}var Ee=[];{let e=[...Array(39).keys()].sort(()=>Math.random()-.5);for(let t=0;t<39;t++){let n=Math.random()<.25?1:Math.random()<.45?2:0;Ee.push({u:(t+S(.15,.85))/39,depth:Math.random(),hk:Math.random(),bend:S(-.35,.35),phase:S(0,6.28),col:D(O),n:Math.floor(n===1?S(11,16):n===2?S(5,7):S(5,8)),style:n,head:S(16,25),start:e[t],born:-1,leaves:[{t:S(.22,.38),side:Math.random()<.5?-1:1,size:S(9,14)},{t:S(.45,.62),side:0,size:S(8,12)}]})}for(let e of Ee)e.leaves[1].side=-e.leaves[0].side;Ee.sort((e,t)=>e.depth-t.depth)}var De=[];for(let e=0;e<170;e++)De.push({u:Math.random(),hk:Math.random(),lean:S(-.35,.35),phase:S(0,6.28),front:Math.random()<.45,shade:S(.75,1.15)});function J(e,t,n,r,i,a,o){let s=1-o;return[s*s*e+2*s*o*n+o*o*i,s*s*t+2*s*o*r+o*o*a]}function Oe(e,t,n,r,i,a,o){let s=2*(1-o)*(n-e)+2*o*(i-n),c=2*(1-o)*(r-t)+2*o*(a-r);return Math.atan2(c,s)}function ke(t,n,r,i,a,o,s,c,l,u,d=7){let[f,p]=J(t,n,r,i,a,o,0);for(let m=1;m<=d;m++){let[h,g]=J(t,n,r,i,a,o,s*m/d),_=Math.hypot(h-f,g-p);B((f+h)/2,(p+g)/2,_/2+c,c,Math.atan2(g-p,h-f),e.Stem,0,0,l,u),f=h,p=g}}function Ae(t,n,r,i,a,o){B(t+Math.cos(r)*i,n+Math.sin(r)*i,i,i*.42,r,e.Leaf,0,0,a,o)}function je(t){let n=z(_e),r=z(ve);for(let i of Ee){if(i.born<0){let e=i.start/38*Ce*.94;i.start<5?F>=0&&(i.born=F+3.3+i.start*.45):I&&t>=e&&(i.born=P+S(0,.4))}if(i.born<0||P<i.born)continue;let a=P-i.born,o=pe(a/1.9),s=M*(.55+.45*i.depth),c=i.u*A,l=d(c,A,j)+i.depth*j*.04+8,u=(j*.055+i.hk*j*.12)*(.62+.38*i.depth),f=Math.sin(P*.8+i.phase)*.05+Math.sin(P*1.9+i.phase*2)*.018,p=c+i.bend*u*.12,m=l-u*.5,h=c+i.bend*u*.3+f*u,g=l-u,_=.72+.28*i.depth,ee=e=>[e[0]*_,e[1]*_,e[2]*_];ke(c,l,p,m,h,g,o,1.3*s,ee(n),1);for(let e of i.leaves){let t=C((o-e.t)/.3);if(t<=0)continue;let[n,i]=J(c,l,p,m,h,g,e.t);Ae(n,i,Oe(c,l,p,m,h,g,e.t)+e.side*1.05,e.size*s*w(t),ee(r),1)}let te=C((a-1.3)/1.7);if(te<=0)continue;let[ne,v]=J(c,l,p,m,h,g,o),y=i.head*s*w(Math.min(1,te*1.5)),re=T(.2,1,te),ie=z(i.col,.75);L.night>.05&&B(ne,v,y*2.8,y*2.8,0,e.Glow,0,0,i.col,L.night*.28),B(ne,v,y,y,i.phase+f*2,e.Flower,i.n+i.style*20,re,ee(ie),1)}}function Me(t){let n=z(ye);for(let r of De){if(r.front!==t)continue;let i=r.u*A,a=d(i,A,j)+(t?j*.045:j*.008)+6,o=(10+r.hk*22)*M*(t?1.25:.9),s=r.lean+Math.sin(P*1.1+r.phase+i*.01)*.12,c=Math.sin(s),l=Math.cos(s),u=r.shade*(t?.78:1);B(i+c*o/2,a-l*o/2,2.1*M,o/2,s,e.Blade,Math.sign(r.lean),0,[n[0]*u,n[1]*u,n[2]*u],1)}}var Y=[];function Ne(t){Y.length>1400&&Y.shift(),Y.push({vx:0,vy:0,rot:S(0,6.28),vr:S(-3,3),size:6,age:0,life:3,type:e.Petal,col:D(O),grav:60,drag:1,seed:S(0,100),doc:!0,...t})}function Pe(e,t,n,r,i,a=6){for(let o=0;o<n;o++){let n=S(0,Math.PI*2),o=r*S(.4,1);Ne({x:e,y:t,vx:Math.cos(n)*o,vy:Math.sin(n)*o-r*.25,size:a*S(.7,1.3),life:S(1.8,3.2),col:D(i),grav:70,drag:1.8})}}function Fe(t){for(let n=Y.length-1;n>=0;n--){let r=Y[n];if(r.age<0){r.age+=t;continue}if(r.age+=t,r.age>r.life){Y.splice(n,1);continue}let i=Math.exp(-r.drag*t);r.vx*=i,r.vy=r.vy*i+r.grav*t,r.x+=(r.vx+(r.type===e.Petal?Math.sin(r.age*2.6+r.seed)*22:0))*t,r.y+=r.vy*t,r.rot+=r.vr*t;let a=1-T(r.life*.65,r.life,r.age),o=r.doc?r.y-N:r.y;if(r.type===e.Petal){let t=.25+.75*Math.abs(Math.cos(r.age*3+r.seed));B(r.x,o,r.size*.62*t,r.size,r.rot,e.Petal,0,0,z(r.col,.4),a)}else if(r.type===e.Smoke){let t=r.size*(1+r.age*1.4);B(r.x,o,t,t,0,e.Smoke,r.seed,0,[.82,.82,.9],a*.32)}else if(r.type===e.Sparkle){let t=.6+.4*Math.sin(r.age*14+r.seed);B(r.x,o,r.size,r.size,r.rot,e.Sparkle,0,0,r.col,a*t)}}}var Ie=[];for(let e=0;e<16;e++)Ie.push({x:Math.random(),y:Math.random(),v:S(.025,.05),rot:S(0,6.28),seed:S(0,100),size:S(4.5,7),col:D(O)});function Le(t){if(I)for(let n of Ie){n.y+=n.v*t,n.y>1.08&&(n.y=-.08,n.x=Math.random()),n.rot+=t*.8;let r=n.x*A+Math.sin(P*.7+n.seed)*30,i=.25+.75*Math.abs(Math.cos(P*1.4+n.seed));B(r,n.y*j,n.size*M*.62*i,n.size*M,n.rot,e.Petal,0,0,z(n.col,.5),.85)}}var Re=[];function ze(e){let t=K(e),n=D(ge);Re.push({x:t.x+t.w/2,y:t.y+t.h*.45,r:Math.min(t.w,t.h)*.55,born:P+.05,col:n,n:Math.floor(S(5,8)),style:Math.random()<.5?0:2,rot:S(0,6.28)}),window.setTimeout(()=>Pe(t.x+t.w/2,t.y+t.h*.45,22,420,[n,D(O),D(O)],7),350)}function Be(){for(let t=Re.length-1;t>=0;t--){let n=Re[t],r=P-n.born;if(r<0)continue;if(r>1.3){Re.splice(t,1);continue}let i=C(r/.7),a=1-T(.35,1.2,r),o=n.r*pe(i);B(n.x,n.y-N,o,o,n.rot+r*.4,e.Flower,n.n+n.style*20,T(0,.8,i),z(n.col,.25),a)}}var X=[];function Ve(){for(let t=X.length-1;t>=0;t--){let n=X[t],r=P-n.born;if(r>11){X.splice(t,1);continue}let i=C(r/1.1),a=1-T(9,11,r),o=n.r*w(i)*(1-.3*T(9,11,r)),s=n.y-N,c=z(ve,.6);Ae(n.x,s,n.rot+2.2,o*1.15*w(C(r/.8)),c,a),Ae(n.x,s,n.rot+.9,+o*w(C(r/.9)),c,a),L.night>.05&&B(n.x,s,o*2.8,o*2.8,0,e.Glow,0,0,n.col,L.night*.35*a),B(n.x,s,o,o,n.rot+r*.15,e.Flower,n.n+n.style*20,T(.1,1,i),z(n.col,.5),a)}}var Z=[],He=5,Ue=e=>`600 ${e}px "Cormorant Garamond"`;function We(){let e=x(`#heroWord`),t=f(A<600?[`с днём`,`рождения,`,`мам!`]:[`с днём рождения,`,`мам!`],Ue,Math.min(A*.88,e.clientWidth*.96),Math.min(j*.16,150),.98);e.style.height=`${t.height}px`,He=Math.max(3,t.size/17);let n=m(t,Ue,e.clientWidth,He,He*.2,t.size*.045),r=e.querySelector(`canvas`)||e.appendChild(document.createElement(`canvas`));r.className=`glowtext`;let i=Math.min(2,window.devicePixelRatio||1),a=t.size*.3;r.width=Math.ceil((e.clientWidth+a*2)*i),r.height=Math.ceil((t.height+a*2)*i),r.style.cssText=`left:${-a}px;top:${-a}px;width:${e.clientWidth+a*2}px;height:${t.height+a*2}px`;let o=r.getContext(`2d`);o.setTransform(i,0,0,i,a*i,a*i),o.shadowColor=`rgba(255, 110, 160, 0.75)`,o.shadowBlur=t.size*.22*i,o.fillStyle=`rgba(255, 196, 214, 0.16)`,p(o,t,Ue,e.clientWidth);let s=K(e);Object.assign(U,s);let c=Z;Z=n.map((e,t)=>{let n=c[t];return{tx:s.x+e.x,ty:s.y+e.y,sx:0,sy:0,cx:0,cy:0,delay:0,size:He*S(.85,1.08),rot:S(-.75,.75),spin:S(4,9)*(Math.random()<.5?-1:1),col:D(he[e.line%he.length]),seed:S(0,100),ox:n?n.ox:0,oy:n?n.oy:0,vx:0,vy:0}});let l=Math.min(...Z.map(e=>e.tx)),u=Math.max(...Z.map(e=>e.tx));for(let e of Z)e.delay=2.35+(e.tx-l)/Math.max(1,u-l)*1.1+S(0,.35)}function Ge(){let e=A/2;return{x:e,ry:d(e,A,j)+10,hx:e,hy:U.y+U.h*.55,r:Math.min(A,j)*.13}}function Ke(){let t=Ge();if(F<0){let n=.6+.4*Math.sin(P*2.2);B(t.x,t.ry-6-N,50*M,50*M,0,e.Glow,0,.9,[1,.7,.8],.5*n);return}let n=P-F;if(n>4.6)return;let r=me((n-.3)/1.7),i=1-T(3,4.4,n);if(r>0){let a=t.x-30*M,o=(t.ry+t.hy)/2,s=Math.sin(P*1.2)*6;ke(t.x,t.ry-N,a,o-N,t.hx+s,t.hy-N,r,2.6*M,z(_e,.6),i,10);for(let[e,n,c]of[[.3,-1,22],[.5,1,18]]){let l=C((r-e)/.3);if(l<=0)continue;let[u,d]=J(t.x,t.ry,a,o,t.hx+s,t.hy,e),f=Oe(t.x,t.ry,a,o,t.hx+s,t.hy,e);Ae(u,d-N,f+n*1.05,c*M*w(l),z(ve,.6),i)}let c=C((n-1.6)/.6);if(c>0){let[l,u]=J(t.x,t.ry,a,o,t.hx+s,t.hy,r),d=T(1.9,2.5,n)*(1-T(2.5,3.6,n)*.6),f=t.r*w(c)*(1-T(2.6,3.8,n)*.7);B(l,u-N,f*2.2,f*2.2,0,e.Glow,0,.5,[1,.6,.75],.35*i),B(l,u-N,f,f,P*.2,e.Flower,47,d,[1,.56,.68],i)}}}function qe(t){if(F<0)return;let n=P-F,r=Ge();for(let i of Z){let a=n-i.delay;if(a<0)continue;if(i.sx===0){let e=S(0,6.28),t=r.r*Math.sqrt(Math.random())*.8;i.sx=r.hx+Math.cos(e)*t,i.sy=r.hy+Math.sin(e)*t,i.cx=(i.sx+i.tx)/2+S(-90,90)*M,i.cy=Math.min(i.sy,i.ty)-S(40,140)*M}let o=me(a/1.6),s=1-o,c=s*s*i.sx+2*s*o*i.cx+o*o*i.tx,l=s*s*i.sy+2*s*o*i.cy+o*o*i.ty;o>=1&&(i.vx+=(-60*i.ox-8*i.vx)*t,i.vy+=(-60*i.oy-8*i.vy)*t,i.ox+=i.vx*t,i.oy+=i.vy*t,c+=i.ox+Math.sin(P*1.1+i.seed)*.6,l+=i.oy+Math.cos(P*.9+i.seed)*.6);let u=i.rot+s*i.spin+Math.sin(P*1.3+i.seed)*.12,d=o<1?.3+.7*Math.abs(Math.cos(i.seed+s*9)):.82+.18*Math.sin(P*1.7+i.seed),f=l-N;f<-40||f>j+40||B(c,f,i.size*.66*d,i.size,u,e.Petal,0,0,z(i.col,.2),C(a*4))}}function Je(e,t){let n=80*M;for(let r of Z){let i=r.tx+r.ox-e,a=r.ty+r.oy-t,o=Math.hypot(i,a);if(o<n&&o>.01){let e=(1-o/n)*520;r.vx+=i/o*e,r.vy+=a/o*e}}}var Ye=[],Xe=0;function Ze(){let e=x(`#nightWord`),t=f([`39`],Ue,Math.min(A*.66,e.clientWidth*.9),Math.min(j*.34,300),.9);e.style.height=`${t.height}px`;let n=Math.max(4.5,t.size/26),r=m(t,Ue,e.clientWidth,n,n*.25),i=K(e);Object.assign(W,i);let a=K(V.find(e=>e.el.classList.contains(`night`)).el);Ye=r.map(e=>({hx:S(.05,.95)*A,hy:a.y+S(.05,.95)*a.h,tx:i.x+e.x,ty:i.y+e.y,form:!0,delay:Math.random(),ph:S(0,6.28),f1:S(.2,.5),f2:S(.2,.5),size:n*S(.9,1.15)}));for(let e=0;e<26;e++)Ye.push({hx:S(0,1)*A,hy:a.y+S(0,1)*a.h,tx:0,ty:0,form:!1,delay:0,ph:S(0,6.28),f1:S(.2,.5),f2:S(.2,.5),size:n*S(1,1.5)})}var Qe=Array.from({length:24},()=>({x:Math.random(),y:S(.1,.85),ph:S(0,6.28),f1:S(.1,.3),f2:S(.1,.3),s:S(5,9)}));function $e(t){let n=C((L.night-.45)/.4);if(n<=0)return;let r=W.y+W.h/2-N,i=+(Math.abs(r-j*.45)<j*.4);Xe+=(i-Xe)*C(t*(i?.9:1.6));for(let t of Ye){let r=t.hx+Math.sin(P*t.f1+t.ph)*50*M,i=t.hy+Math.cos(P*t.f2+t.ph*1.3)*40*M,a=r,o=i,s=.5+.5*Math.sin(P*2.4+t.ph);if(t.form){let e=me(C(Xe*1.7-t.delay*.7));a=r+(t.tx+Math.sin(P*1.7+t.ph)*1.2-r)*e,o=i+(t.ty+Math.cos(P*1.5+t.ph)*1.2-i)*e,s+=(.85+.15*Math.sin(P*3+t.ph)-s)*e}let c=o-N;c<-30||c>j+30||B(a,c,t.size,t.size,0,e.Glow,0,1.6,be,n*(.35+.65*s))}for(let t of Qe){let r=(t.x+Math.sin(P*t.f1+t.ph)*.08)*A,i=(t.y+Math.cos(P*t.f2+t.ph)*.06)*j,a=.5+.5*Math.sin(P*2+t.ph*3);B(r,i,t.s*M,t.s*M,0,e.Glow,0,.9,be,n*.7*a)}}var et=[{s:1,out:!1,lean:0},{s:1,out:!1,lean:0}],Q=0,$=!1,tt=x(`.cake-svg`),nt=[...document.querySelectorAll(`.wick`)],rt=V.find(e=>e.el.classList.contains(`cake`));function it(t){let n=0,r=rt.top-N;r<j*1.1&&r+rt.h>-j*.1&&nt.forEach((e,t)=>{let n=e.getBoundingClientRect();G[t].x=n.left+n.width/2,G[t].y=n.top+n.height/2+N}),et.forEach((r,i)=>{if(!r.out&&!$&&(Q>.04?r.s-=Q*t*(i===0?1.25:.9):r.s=Math.min(1,r.s+t*.12),r.lean+=(Q*(i===0?1:.8)-r.lean)*C(t*8),r.s<.1)){r.out=!0;for(let t=0;t<12;t++)Ne({x:G[i].x+S(-2,2),y:G[i].y-4,vx:S(-10,10),vy:S(-55,-30),size:S(5,8)*we,life:S(2,3.4),type:e.Smoke,grav:-6,drag:.6,age:-t*.09,vr:0});navigator.vibrate?.(25)}if(r.out)return;n+=r.s;let a=G[i],o=a.y-N;if(o<-100||o>j+100)return;let s=.92+.08*Math.sin(P*17+i*3)+.05*Math.sin(P*31+i),c=(.35+.65*r.s)*s*we,l=19*c,u=-r.lean*.9+Math.sin(P*3+i)*.04,d=a.x+Math.sin(u)*l*.85,f=o-Math.cos(u)*l*.85;B(d,f,70*c,70*c,0,e.Glow,0,0,[1,.62,.3],.42*r.s),B(d,f,22*c,22*c,0,e.Glow,0,.4,[1,.8,.5],.5*r.s),B(d,f,8*c,l,u,e.Flame,i*13.7,0,[1,1,1],1)}),tt.style.setProperty(`--lit`,(n/2).toFixed(2)),!$&&et.every(e=>e.out)&&ct()}var at=0,ot=x(`#blow`);function st(){$||at>0||(at=P,ot.disabled=!0)}function ct(){$=!0,Q=0,ot.disabled=!0,x(`#done`).hidden=!1,R?.birthday(),navigator.vibrate?.([40,80,40,80,120]);let t=(G[0].x+G[1].x)/2,n=G[0].y;for(let e=0;e<170;e++){let e=S(-Math.PI*.92,-Math.PI*.08),r=S(260,820)*M;Ne({x:t+S(-30,30),y:n+S(-10,20),vx:Math.cos(e)*r,vy:Math.sin(e)*r,size:S(5,9)*M,life:S(5,8),col:D(O),grav:260,drag:1.3})}for(let r=0;r<40;r++){let r=S(0,Math.PI*2),i=S(120,520)*M;Ne({x:t,y:n,vx:Math.cos(r)*i,vy:Math.sin(r)*i-160,size:S(7,14)*M,life:S(1.5,3),type:e.Sparkle,col:[1,.85,.55],grav:60,drag:1.4})}for(let e=0;e<60;e++)Ne({x:S(0,A),y:N-S(10,j),vy:S(40,90),size:S(5,8)*M,life:S(9,13),col:D(O),grav:8,drag:.2,age:-S(0,1.5)});window.setTimeout(()=>{let e=x(`#letter`);e.hidden=!1,q(),requestAnimationFrame(()=>e.classList.add(`open`)),window.setTimeout(()=>window.scrollTo({top:e.offsetTop-j*.08,behavior:`smooth`}),400)},3200)}ot.addEventListener(`click`,st);var lt=new IntersectionObserver(e=>{for(let t of e)t.isIntersecting&&(t.target.classList.add(`in`),lt.unobserve(t.target),t.target.classList.contains(`ph`)&&ze(t.target.querySelector(`.frame`)))},{rootMargin:`0px 0px -14% 0px`,threshold:.12});document.querySelectorAll(`.rv`).forEach(e=>{e.closest(`.hero`)||lt.observe(e)});var ut=x(`#sound`);ut.addEventListener(`click`,e=>{if(e.stopPropagation(),!R)return;let t=!R.enabled;R.setOn(t),ut.setAttribute(`aria-pressed`,String(t))}),x(`#start`).addEventListener(`click`,()=>{try{R=new ae,R.start()}catch{R=null}F=P,x(`#intro`).classList.add(`gone`),ut.hidden=!R});var dt=!1;function ft(){if(F<0)return;let e=P-F;!I&&e>3.3&&(document.body.classList.remove(`locked`),I=!0,x(`.hero .sub`).classList.add(`in`),q()),e>4.4&&x(`#heroWord`).classList.add(`lit`),!dt&&e>5.2&&(dt=!0,window.scrollY<40&&x(`#scrollHint`).classList.add(`on`))}document.addEventListener(`click`,e=>{if(!I||e.target.closest(`button, a, .paper`))return;let t=e.clientX,n=e.clientY+window.scrollY,r=Math.random()<.3?1:Math.random()<.5?2:0,i=D(O);X.push({x:t,y:n,born:P,col:i,n:r===1?13:Math.floor(S(5,8)),style:r,r:S(20,30)*M,rot:S(0,6.28)}),X.length>24&&X.shift(),Pe(t,n,10,260,[i,D(O)],6*M),Je(t,n)}),window.addEventListener(`scroll`,()=>{window.scrollY>40&&x(`#scrollHint`).classList.remove(`on`)},{passive:!0});var pt=0,mt=0;function ht(){let e=xe.clientWidth||window.innerWidth,t=xe.clientHeight||window.innerHeight;if(e===pt&&Math.abs(t-mt)<2)return;let n=e!==pt;pt=e,mt=t,A=e,j=t,M=C(Math.min(A,j*.75)/400,.85,1.5),k?.resize(A,j),n&&(We(),Ze()),q()}var gt=0,_t=0,vt=performance.now();function yt(e){let t=Math.min(.1,(e-vt)/1e3);if(vt=e,P+=t,N=window.scrollY,ft(),k){let e=u(Te(),N/j,A/j);L=e.light,k.begin();let n=N/Math.max(1,Se-j);Me(!1),je(n),Me(!0),Le(t),Be(),Ke(),Ve(),qe(t),Fe(t),$e(t),it(t),k.draw(P,e.sky),gt+=t,_t++,_t>=120&&(gt/_t>.026&&k.maxDpr>1&&(k.maxDpr=Math.max(1,Math.min(k.dpr,k.maxDpr)-.5),k.resize(A,j)),gt=0,_t=0)}else bt();at>0&&!$&&(Q=Math.min(1,(P-at)*2.5)),requestAnimationFrame(yt)}function bt(){$||(et.forEach((e,t)=>{e.out||(Q>.04&&(e.s-=Q*.016*(t===0?1.25:.9)),e.s<.1&&(e.out=!0))}),et.every(e=>e.out)&&ct())}async function xt(){let e=Promise.all([document.fonts.load(`600 80px "Cormorant Garamond"`,`с днём рождения, мам! 39`),document.fonts.load(`500 20px "Cormorant Garamond"`,`а`),document.fonts.load(`500 20px "Caveat"`,`а`)]).catch(()=>void 0);await Promise.race([e,new Promise(e=>setTimeout(e,2500))]),ht(),document.fonts.addEventListener?.(`loadingdone`,()=>{pt=0,ht()}),window.addEventListener(`resize`,ht),window.addEventListener(`load`,q),document.querySelectorAll(`img`).forEach(e=>e.addEventListener(`load`,q,{once:!0})),requestAnimationFrame(e=>{vt=e,yt(e)})}xt();