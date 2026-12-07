import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-500-italic.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/caveat/cyrillic-500.css'
import '@fontsource/caveat/latin-500.css'
import './style.css'
import { Renderer, S, type Rgb } from './gl'
import { hillY, skyAt, type Light } from './sky'
import { drawText, fitText, samplePoints } from './textpoints'
import { Music } from './audio'
import { cakeSvg } from './cake'

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const outCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3)
const inOutCubic = (x: number) => {
  x = clamp(x)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const outBack = (x: number) => {
  x = clamp(x)
  const c = 1.9
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const hex = (h: string): Rgb => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]

const FLOWER = ['#ff8fab', '#ffb3c6', '#ff6f91', '#f9c74f', '#ffd6e0', '#c77dff', '#ff9e7a', '#fff4f8', '#e0aaff', '#ffcad4', '#ff85a1', '#ffd0a6'].map(hex)
const HERO = [
  ['#ffb3c6', '#ff8fab', '#ffd6e0', '#ff85a1', '#ffc2d4'],
  ['#ff8fab', '#ff6f91', '#ffb3c6', '#f783ac', '#ffa0b8'],
  ['#ffc078', '#ffd6a5', '#ffb37a', '#ffe0b2', '#ff9e7a'],
].map((l) => l.map(hex))
const BRIGHT = ['#ff6f91', '#ff8fab', '#f9c74f', '#c77dff', '#ff9e7a', '#ff85a1'].map(hex)
const STEM = hex('#4d8f45')
const LEAF = hex('#5ea653')
const GRASS = hex('#3f7a3c')
const FIREFLY: Rgb = [1, 0.92, 0.55]

const canvas = $<HTMLCanvasElement>('#garden')
let R: Renderer | null = null
try {
  R = new Renderer(canvas)
} catch {
  document.documentElement.classList.add('no-gl')
}

$('#cakeBox').innerHTML = cakeSvg()
document.querySelectorAll<HTMLElement>('.paper .ln').forEach((el, i) => el.style.setProperty('--i', String(i)))

let W = 1
let H = 1
let sc = 1
let scrollY = 0
let now = 0
let introAt = -1
let introDone = false
let light: Light = { tint: [1, 1, 1], night: 0 }
let music: Music | null = null

const tinted = (c: Rgb, k = 1): Rgb => {
  const t = light.tint
  return [c[0] * (1 + (t[0] - 1) * k), c[1] * (1 + (t[1] - 1) * k), c[2] * (1 + (t[2] - 1) * k)]
}

function P(x: number, y: number, sx: number, sy: number, rot: number, type: S, p1: number, p2: number, c: Rgb, a: number) {
  R!.push(x, y, sx, sy, rot, type, p1, p2, c[0], c[1], c[2], a)
}

interface Scene {
  el: HTMLElement
  t: number
  top: number
  h: number
}
const scenes: Scene[] = [...document.querySelectorAll<HTMLElement>('.scene')].map((el) => ({ el, t: Number(el.dataset.t), top: 0, h: 0 }))
let skyPts: [number, number][] = []
let docH = 1
let pNight = 0.7
const heroBox = { x: 0, y: 0, w: 0, h: 0 }
const nightBox = { x: 0, y: 0, w: 0, h: 0 }
const wicks: { x: number; y: number }[] = [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
]
let cakeScale = 1

function docRect(el: Element) {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height }
}

function measure() {
  docH = document.documentElement.scrollHeight
  for (const s of scenes) {
    s.top = s.el.offsetTop
    s.h = s.el.offsetHeight
  }
  const vis = scenes.filter((s) => s.h > 0)
  skyPts = [[vis[0].top, vis[0].t]]
  for (let i = 1; i < vis.length; i++) {
    skyPts.push([vis[i].top - H * 0.65, vis[i - 1].t])
    skyPts.push([vis[i].top + H * 0.25, vis[i].t])
  }
  const night = scenes.find((s) => s.el.classList.contains('night'))!
  pNight = clamp((night.top - H * 0.3) / Math.max(1, docH - H), 0.2, 0.95)
  const hb = docRect($('#heroWord'))
  const nb = docRect($('#nightWord'))
  if (heroBox.w > 0) {
    const dx = hb.x - heroBox.x
    const dy = hb.y - heroBox.y
    if (dx || dy) for (const p of hero) {
      p.tx += dx
      p.ty += dy
    }
  }
  if (nightBox.w > 0) {
    const dx = nb.x - nightBox.x
    const dy = nb.y - nightBox.y
    if (dx || dy) for (const f of flies) {
      f.tx += dx
      f.ty += dy
      f.hy += dy
    }
  }
  Object.assign(heroBox, hb)
  Object.assign(nightBox, nb)
  const ws = [...document.querySelectorAll('.wick')]
  ws.forEach((w, i) => {
    const r = docRect(w)
    wicks[i].x = r.x + r.w / 2
    wicks[i].y = r.y + r.h / 2
  })
  cakeScale = $('#cakeBox').getBoundingClientRect().width / 400
}

function dayT() {
  const c = scrollY + H * 0.5
  if (c <= skyPts[0][0]) return skyPts[0][1]
  for (let i = 0; i < skyPts.length - 1; i++) {
    const [a, ta] = skyPts[i]
    const [b, tb] = skyPts[i + 1]
    if (c <= b) return ta + (tb - ta) * smooth(a, b, c)
  }
  return skyPts[skyPts.length - 1][1]
}

interface GroundFlower {
  u: number
  depth: number
  hk: number
  bend: number
  phase: number
  col: Rgb
  n: number
  style: number
  head: number
  start: number
  born: number
  leaves: { t: number; side: number; size: number }[]
}
const ground: GroundFlower[] = []
{
  const order = [...Array(39).keys()].sort(() => Math.random() - 0.5)
  for (let i = 0; i < 39; i++) {
    const style = Math.random() < 0.25 ? 1 : Math.random() < 0.45 ? 2 : 0
    ground.push({
      u: (i + rnd(0.15, 0.85)) / 39,
      depth: Math.random(),
      hk: Math.random(),
      bend: rnd(-0.35, 0.35),
      phase: rnd(0, 6.28),
      col: pick(FLOWER),
      n: style === 1 ? Math.floor(rnd(11, 16)) : style === 2 ? Math.floor(rnd(5, 7)) : Math.floor(rnd(5, 8)),
      style,
      head: rnd(16, 25),
      start: order[i],
      born: -1,
      leaves: [
        { t: rnd(0.22, 0.38), side: Math.random() < 0.5 ? -1 : 1, size: rnd(9, 14) },
        { t: rnd(0.45, 0.62), side: 0, size: rnd(8, 12) },
      ],
    })
  }
  for (const f of ground) f.leaves[1].side = -f.leaves[0].side
  ground.sort((a, b) => a.depth - b.depth)
}

interface Blade {
  u: number
  hk: number
  lean: number
  phase: number
  front: boolean
  shade: number
}
const blades: Blade[] = []
for (let i = 0; i < 170; i++) blades.push({ u: Math.random(), hk: Math.random(), lean: rnd(-0.35, 0.35), phase: rnd(0, 6.28), front: Math.random() < 0.45, shade: rnd(0.75, 1.15) })

function bez(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, t: number) {
  const m = 1 - t
  return [m * m * x0 + 2 * m * t * x1 + t * t * x2, m * m * y0 + 2 * m * t * y1 + t * t * y2]
}
function bezAng(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, t: number) {
  const dx = 2 * (1 - t) * (x1 - x0) + 2 * t * (x2 - x1)
  const dy = 2 * (1 - t) * (y1 - y0) + 2 * t * (y2 - y1)
  return Math.atan2(dy, dx)
}

function stem(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, g: number, w: number, col: Rgb, a: number, segs = 7) {
  let [ax, ay] = bez(x0, y0, x1, y1, x2, y2, 0)
  for (let j = 1; j <= segs; j++) {
    const [bx, by] = bez(x0, y0, x1, y1, x2, y2, (g * j) / segs)
    const len = Math.hypot(bx - ax, by - ay)
    P((ax + bx) / 2, (ay + by) / 2, len / 2 + w, w, Math.atan2(by - ay, bx - ax), S.Stem, 0, 0, col, a)
    ax = bx
    ay = by
  }
}

function leafAt(x: number, y: number, ang: number, len: number, col: Rgb, a: number) {
  P(x + Math.cos(ang) * len, y + Math.sin(ang) * len, len, len * 0.42, ang, S.Leaf, 0, 0, col, a)
}

function drawGround(p: number) {
  const stemC = tinted(STEM)
  const leafC = tinted(LEAF)
  for (const f of ground) {
    if (f.born < 0) {
      const thr = (f.start / 38) * pNight * 0.94
      if (f.start < 5) {
        if (introAt >= 0) f.born = introAt + 3.3 + f.start * 0.45
      } else if (introDone && p >= thr) f.born = now + rnd(0, 0.4)
    }
    if (f.born < 0 || now < f.born) continue
    const age = now - f.born
    const g = outCubic(age / 1.9)
    const k = sc * (0.55 + 0.45 * f.depth)
    const x = f.u * W
    const ry = hillY(x, W, H) + f.depth * H * 0.04 + 8
    const h = (H * 0.055 + f.hk * H * 0.12) * (0.62 + 0.38 * f.depth)
    const sway = Math.sin(now * 0.8 + f.phase) * 0.05 + Math.sin(now * 1.9 + f.phase * 2) * 0.018
    const x1 = x + f.bend * h * 0.12
    const y1 = ry - h * 0.5
    const x2 = x + f.bend * h * 0.3 + sway * h
    const y2 = ry - h
    const dim = 0.72 + 0.28 * f.depth
    const sc3 = (c: Rgb): Rgb => [c[0] * dim, c[1] * dim, c[2] * dim]
    stem(x, ry, x1, y1, x2, y2, g, 1.3 * k, sc3(stemC), 1)
    for (const l of f.leaves) {
      const lg = clamp((g - l.t) / 0.3)
      if (lg <= 0) continue
      const [lx, ly] = bez(x, ry, x1, y1, x2, y2, l.t)
      const ta = bezAng(x, ry, x1, y1, x2, y2, l.t)
      leafAt(lx, ly, ta + l.side * 1.05, l.size * k * outBack(lg), sc3(leafC), 1)
    }
    const b = clamp((age - 1.3) / 1.7)
    if (b <= 0) continue
    const [hx, hy] = bez(x, ry, x1, y1, x2, y2, g)
    const r = f.head * k * outBack(Math.min(1, b * 1.5))
    const open = smooth(0.2, 1, b)
    const c = tinted(f.col, 0.75)
    if (light.night > 0.05) P(hx, hy, r * 2.8, r * 2.8, 0, S.Glow, 0, 0, f.col, light.night * 0.28)
    P(hx, hy, r, r, f.phase + sway * 2, S.Flower, f.n + f.style * 20, open, sc3(c), 1)
  }
}

function drawGrass(front: boolean) {
  const base = tinted(GRASS)
  for (const bl of blades) {
    if (bl.front !== front) continue
    const x = bl.u * W
    const ry = hillY(x, W, H) + (front ? H * 0.045 : H * 0.008) + 6
    const h = (10 + bl.hk * 22) * sc * (front ? 1.25 : 0.9)
    const rot = bl.lean + Math.sin(now * 1.1 + bl.phase + x * 0.01) * 0.12
    const s = Math.sin(rot)
    const c = Math.cos(rot)
    const k = bl.shade * (front ? 0.78 : 1)
    P(x + (s * h) / 2, ry - (c * h) / 2, 2.1 * sc, h / 2, rot, S.Blade, Math.sign(bl.lean), 0, [base[0] * k, base[1] * k, base[2] * k], 1)
  }
}

interface Fx {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  size: number
  age: number
  life: number
  type: S
  col: Rgb
  grav: number
  drag: number
  seed: number
  doc: boolean
}
const fx: Fx[] = []

function spawn(o: Partial<Fx> & { x: number; y: number }) {
  if (fx.length > 1400) fx.shift()
  fx.push({ vx: 0, vy: 0, rot: rnd(0, 6.28), vr: rnd(-3, 3), size: 6, age: 0, life: 3, type: S.Petal, col: pick(FLOWER), grav: 60, drag: 1, seed: rnd(0, 100), doc: true, ...o })
}

function petalBurst(x: number, y: number, n: number, speed: number, cols: Rgb[], size = 6) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2)
    const v = speed * rnd(0.4, 1)
    spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, size: size * rnd(0.7, 1.3), life: rnd(1.8, 3.2), col: pick(cols), grav: 70, drag: 1.8 })
  }
}

function drawFx(dt: number) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]
    if (f.age < 0) {
      f.age += dt
      continue
    }
    f.age += dt
    if (f.age > f.life) {
      fx.splice(i, 1)
      continue
    }
    const d = Math.exp(-f.drag * dt)
    f.vx *= d
    f.vy = f.vy * d + f.grav * dt
    f.x += (f.vx + (f.type === S.Petal ? Math.sin(f.age * 2.6 + f.seed) * 22 : 0)) * dt
    f.y += f.vy * dt
    f.rot += f.vr * dt
    const fade = 1 - smooth(f.life * 0.65, f.life, f.age)
    const y = f.doc ? f.y - scrollY : f.y
    if (f.type === S.Petal) {
      const flip = 0.25 + 0.75 * Math.abs(Math.cos(f.age * 3 + f.seed))
      P(f.x, y, f.size * 0.62 * flip, f.size, f.rot, S.Petal, 0, 0, tinted(f.col, 0.4), fade)
    } else if (f.type === S.Smoke) {
      const s = f.size * (1 + f.age * 1.4)
      P(f.x, y, s, s, 0, S.Smoke, f.seed, 0, [0.82, 0.82, 0.9], fade * 0.32)
    } else if (f.type === S.Sparkle) {
      const tw = 0.6 + 0.4 * Math.sin(f.age * 14 + f.seed)
      P(f.x, y, f.size, f.size, f.rot, S.Sparkle, 0, 0, f.col, fade * tw)
    }
  }
}

interface Ambient {
  x: number
  y: number
  v: number
  rot: number
  seed: number
  size: number
  col: Rgb
}
const ambient: Ambient[] = []
for (let i = 0; i < 16; i++) ambient.push({ x: Math.random(), y: Math.random(), v: rnd(0.025, 0.05), rot: rnd(0, 6.28), seed: rnd(0, 100), size: rnd(4.5, 7), col: pick(FLOWER) })

function drawAmbient(dt: number) {
  if (!introDone) return
  for (const a of ambient) {
    a.y += a.v * dt
    if (a.y > 1.08) {
      a.y = -0.08
      a.x = Math.random()
    }
    a.rot += dt * 0.8
    const x = a.x * W + Math.sin(now * 0.7 + a.seed) * 30
    const flip = 0.25 + 0.75 * Math.abs(Math.cos(now * 1.4 + a.seed))
    P(x, a.y * H, a.size * sc * 0.62 * flip, a.size * sc, a.rot, S.Petal, 0, 0, tinted(a.col, 0.5), 0.85)
  }
}

interface Bloom {
  x: number
  y: number
  r: number
  born: number
  col: Rgb
  n: number
  style: number
  rot: number
}
const blooms: Bloom[] = []

function photoBloom(el: Element) {
  const r = docRect(el)
  const col = pick(BRIGHT)
  blooms.push({ x: r.x + r.w / 2, y: r.y + r.h * 0.45, r: Math.min(r.w, r.h) * 0.55, born: now + 0.05, col, n: Math.floor(rnd(5, 8)), style: Math.random() < 0.5 ? 0 : 2, rot: rnd(0, 6.28) })
  window.setTimeout(() => petalBurst(r.x + r.w / 2, r.y + r.h * 0.45, 22, 420, [col, pick(FLOWER), pick(FLOWER)], 7), 350)
}

function drawBlooms() {
  for (let i = blooms.length - 1; i >= 0; i--) {
    const b = blooms[i]
    const age = now - b.born
    if (age < 0) continue
    if (age > 1.3) {
      blooms.splice(i, 1)
      continue
    }
    const k = clamp(age / 0.7)
    const a = 1 - smooth(0.35, 1.2, age)
    const r = b.r * outCubic(k)
    P(b.x, b.y - scrollY, r, r, b.rot + age * 0.4, S.Flower, b.n + b.style * 20, smooth(0, 0.8, k), tinted(b.col, 0.25), a)
  }
}

interface Tap {
  x: number
  y: number
  born: number
  col: Rgb
  n: number
  style: number
  r: number
  rot: number
}
const taps: Tap[] = []

function drawTaps() {
  for (let i = taps.length - 1; i >= 0; i--) {
    const t = taps[i]
    const age = now - t.born
    if (age > 11) {
      taps.splice(i, 1)
      continue
    }
    const b = clamp(age / 1.1)
    const a = 1 - smooth(9, 11, age)
    const r = t.r * outBack(b) * (1 - 0.3 * smooth(9, 11, age))
    const y = t.y - scrollY
    const leafC = tinted(LEAF, 0.6)
    leafAt(t.x, y, t.rot + 2.2, r * 1.15 * outBack(clamp(age / 0.8)), leafC, a)
    leafAt(t.x, y, t.rot + 0.9, r * 1.0 * outBack(clamp(age / 0.9)), leafC, a)
    if (light.night > 0.05) P(t.x, y, r * 2.8, r * 2.8, 0, S.Glow, 0, 0, t.col, light.night * 0.35 * a)
    P(t.x, y, r, r, t.rot + age * 0.15, S.Flower, t.n + t.style * 20, smooth(0.1, 1, b), tinted(t.col, 0.5), a)
  }
}

interface HeroPetal {
  tx: number
  ty: number
  sx: number
  sy: number
  cx: number
  cy: number
  delay: number
  size: number
  rot: number
  spin: number
  col: Rgb
  seed: number
  ox: number
  oy: number
  vx: number
  vy: number
}
let hero: HeroPetal[] = []
let heroStep = 5

const heroFont = (px: number) => `600 ${px}px "Cormorant Garamond"`

function layoutHero() {
  const box = $('#heroWord')
  const lines = W < 600 ? ['с днём', 'рождения,', 'мам!'] : ['с днём рождения,', 'мам!']
  const lay = fitText(lines, heroFont, Math.min(W * 0.88, box.clientWidth * 0.96), Math.min(H * 0.16, 150), 0.98)
  box.style.height = `${lay.height}px`
  heroStep = Math.max(3, lay.size / 17)
  const pts = samplePoints(lay, heroFont, box.clientWidth, heroStep, heroStep * 0.2, lay.size * 0.045)
  const glow = box.querySelector('canvas') || box.appendChild(document.createElement('canvas'))
  glow.className = 'glowtext'
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const pad = lay.size * 0.3
  glow.width = Math.ceil((box.clientWidth + pad * 2) * dpr)
  glow.height = Math.ceil((lay.height + pad * 2) * dpr)
  glow.style.cssText = `left:${-pad}px;top:${-pad}px;width:${box.clientWidth + pad * 2}px;height:${lay.height + pad * 2}px`
  const gc = glow.getContext('2d')!
  gc.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr)
  gc.shadowColor = 'rgba(255, 110, 160, 0.75)'
  gc.shadowBlur = lay.size * 0.22 * dpr
  gc.fillStyle = 'rgba(255, 196, 214, 0.16)'
  drawText(gc, lay, heroFont, box.clientWidth)
  const r = docRect(box)
  Object.assign(heroBox, r)
  const old = hero
  hero = pts.map((p, i) => {
    const o = old[i]
    return {
      tx: r.x + p.x,
      ty: r.y + p.y,
      sx: 0,
      sy: 0,
      cx: 0,
      cy: 0,
      delay: 0,
      size: heroStep * rnd(0.85, 1.08),
      rot: rnd(-0.75, 0.75),
      spin: rnd(4, 9) * (Math.random() < 0.5 ? -1 : 1),
      col: pick(HERO[p.line % HERO.length]),
      seed: rnd(0, 100),
      ox: o ? o.ox : 0,
      oy: o ? o.oy : 0,
      vx: 0,
      vy: 0,
    }
  })
  const minX = Math.min(...hero.map((h) => h.tx))
  const maxX = Math.max(...hero.map((h) => h.tx))
  for (const h of hero) h.delay = 2.35 + ((h.tx - minX) / Math.max(1, maxX - minX)) * 1.1 + rnd(0, 0.35)
}

function sproutGeom() {
  const x = W / 2
  const ry = hillY(x, W, H) + 10
  const hy = heroBox.y + heroBox.h * 0.55
  return { x, ry, hx: x, hy, r: Math.min(W, H) * 0.13 }
}

function drawIntro() {
  const g = sproutGeom()
  if (introAt < 0) {
    const pulse = 0.6 + 0.4 * Math.sin(now * 2.2)
    P(g.x, g.ry - 6 - scrollY, 50 * sc, 50 * sc, 0, S.Glow, 0, 0.9, [1, 0.7, 0.8], 0.5 * pulse)
    return
  }
  const t = now - introAt
  if (t > 4.6) return
  const grow = inOutCubic((t - 0.3) / 1.7)
  const fade = 1 - smooth(3.0, 4.4, t)
  if (grow > 0) {
    const x1 = g.x - 30 * sc
    const y1 = (g.ry + g.hy) / 2
    const sway = Math.sin(now * 1.2) * 6
    stem(g.x, g.ry - scrollY, x1, y1 - scrollY, g.hx + sway, g.hy - scrollY, grow, 2.6 * sc, tinted(STEM, 0.6), fade, 10)
    for (const [lt, side, ls] of [
      [0.3, -1, 22],
      [0.5, 1, 18],
    ] as const) {
      const lg = clamp((grow - lt) / 0.3)
      if (lg <= 0) continue
      const [lx, ly] = bez(g.x, g.ry, x1, y1, g.hx + sway, g.hy, lt)
      const ta = bezAng(g.x, g.ry, x1, y1, g.hx + sway, g.hy, lt)
      leafAt(lx, ly - scrollY, ta + side * 1.05, ls * sc * outBack(lg), tinted(LEAF, 0.6), fade)
    }
    const hb = clamp((t - 1.6) / 0.6)
    if (hb > 0) {
      const [hx, hy] = bez(g.x, g.ry, x1, y1, g.hx + sway, g.hy, grow)
      const open = smooth(1.9, 2.5, t) * (1 - smooth(2.5, 3.6, t) * 0.6)
      const r = g.r * outBack(hb) * (1 - smooth(2.6, 3.8, t) * 0.7)
      P(hx, hy - scrollY, r * 2.2, r * 2.2, 0, S.Glow, 0, 0.5, [1, 0.6, 0.75], 0.35 * fade)
      P(hx, hy - scrollY, r, r, now * 0.2, S.Flower, 7 + 2 * 20, open, [1, 0.56, 0.68], fade)
    }
  }
}

function drawHero(dt: number) {
  if (introAt < 0) return
  const t = now - introAt
  const g = sproutGeom()
  const tintK = 0.2
  for (const p of hero) {
    const lt = t - p.delay
    if (lt < 0) continue
    if (p.sx === 0) {
      const a = rnd(0, 6.28)
      const rr = g.r * Math.sqrt(Math.random()) * 0.8
      p.sx = g.hx + Math.cos(a) * rr
      p.sy = g.hy + Math.sin(a) * rr
      p.cx = (p.sx + p.tx) / 2 + rnd(-90, 90) * sc
      p.cy = Math.min(p.sy, p.ty) - rnd(40, 140) * sc
    }
    const k = inOutCubic(lt / 1.6)
    const m = 1 - k
    let x = m * m * p.sx + 2 * m * k * p.cx + k * k * p.tx
    let y = m * m * p.sy + 2 * m * k * p.cy + k * k * p.ty
    if (k >= 1) {
      p.vx += (-60 * p.ox - 8 * p.vx) * dt
      p.vy += (-60 * p.oy - 8 * p.vy) * dt
      p.ox += p.vx * dt
      p.oy += p.vy * dt
      x += p.ox + Math.sin(now * 1.1 + p.seed) * 0.6
      y += p.oy + Math.cos(now * 0.9 + p.seed) * 0.6
    }
    const rot = p.rot + m * p.spin + Math.sin(now * 1.3 + p.seed) * 0.12
    const flip = k < 1 ? 0.3 + 0.7 * Math.abs(Math.cos(p.seed + m * 9)) : 0.82 + 0.18 * Math.sin(now * 1.7 + p.seed)
    const sy = y - scrollY
    if (sy < -40 || sy > H + 40) continue
    P(x, sy, p.size * 0.66 * flip, p.size, rot, S.Petal, 0, 0, tinted(p.col, tintK), clamp(lt * 4))
  }
}

function repelHero(x: number, y: number) {
  const R0 = 80 * sc
  for (const p of hero) {
    const dx = p.tx + p.ox - x
    const dy = p.ty + p.oy - y
    const d = Math.hypot(dx, dy)
    if (d < R0 && d > 0.01) {
      const f = (1 - d / R0) * 520
      p.vx += (dx / d) * f
      p.vy += (dy / d) * f
    }
  }
}

interface Fly {
  hx: number
  hy: number
  tx: number
  ty: number
  form: boolean
  delay: number
  ph: number
  f1: number
  f2: number
  size: number
}
let flies: Fly[] = []
let formK = 0

function layoutNight() {
  const box = $('#nightWord')
  const lay = fitText(['39'], heroFont, Math.min(W * 0.66, box.clientWidth * 0.9), Math.min(H * 0.34, 300), 0.9)
  box.style.height = `${lay.height}px`
  const step = Math.max(4.5, lay.size / 26)
  const pts = samplePoints(lay, heroFont, box.clientWidth, step, step * 0.25)
  const r = docRect(box)
  Object.assign(nightBox, r)
  const sec = scenes.find((s) => s.el.classList.contains('night'))!.el
  const sr = docRect(sec)
  flies = pts.map((p) => ({
    hx: rnd(0.05, 0.95) * W,
    hy: sr.y + rnd(0.05, 0.95) * sr.h,
    tx: r.x + p.x,
    ty: r.y + p.y,
    form: true,
    delay: Math.random(),
    ph: rnd(0, 6.28),
    f1: rnd(0.2, 0.5),
    f2: rnd(0.2, 0.5),
    size: step * rnd(0.9, 1.15),
  }))
  for (let i = 0; i < 26; i++) flies.push({ hx: rnd(0, 1) * W, hy: sr.y + rnd(0, 1) * sr.h, tx: 0, ty: 0, form: false, delay: 0, ph: rnd(0, 6.28), f1: rnd(0.2, 0.5), f2: rnd(0.2, 0.5), size: step * rnd(1, 1.5) })
}

const amFlies = Array.from({ length: 24 }, () => ({ x: Math.random(), y: rnd(0.1, 0.85), ph: rnd(0, 6.28), f1: rnd(0.1, 0.3), f2: rnd(0.1, 0.3), s: rnd(5, 9) }))

function drawFlies(dt: number) {
  const vis = clamp((light.night - 0.45) / 0.4)
  if (vis <= 0) return
  const c = nightBox.y + nightBox.h / 2 - scrollY
  const want = Math.abs(c - H * 0.45) < H * 0.4 ? 1 : 0
  formK += (want - formK) * clamp(dt * (want ? 0.9 : 1.6))
  for (const f of flies) {
    const wx = f.hx + Math.sin(now * f.f1 + f.ph) * 50 * sc
    const wy = f.hy + Math.cos(now * f.f2 + f.ph * 1.3) * 40 * sc
    let x = wx
    let y = wy
    let br = 0.5 + 0.5 * Math.sin(now * 2.4 + f.ph)
    if (f.form) {
      const k = inOutCubic(clamp(formK * 1.7 - f.delay * 0.7))
      x = wx + (f.tx + Math.sin(now * 1.7 + f.ph) * 1.2 - wx) * k
      y = wy + (f.ty + Math.cos(now * 1.5 + f.ph) * 1.2 - wy) * k
      br = br + (0.85 + 0.15 * Math.sin(now * 3 + f.ph) - br) * k
    }
    const sy = y - scrollY
    if (sy < -30 || sy > H + 30) continue
    P(x, sy, f.size, f.size, 0, S.Glow, 0, 1.6, FIREFLY, vis * (0.35 + 0.65 * br))
  }
  for (const a of amFlies) {
    const x = (a.x + Math.sin(now * a.f1 + a.ph) * 0.08) * W
    const y = (a.y + Math.cos(now * a.f2 + a.ph) * 0.06) * H
    const br = 0.5 + 0.5 * Math.sin(now * 2 + a.ph * 3)
    P(x, y, a.s * sc, a.s * sc, 0, S.Glow, 0, 0.9, FIREFLY, vis * 0.7 * br)
  }
}

const flames = [
  { s: 1, out: false, lean: 0 },
  { s: 1, out: false, lean: 0 },
]
let blowLevel = 0
let celebrated = false
const cakeSvgEl = $<SVGElement>('.cake-svg')

const wickEls = [...document.querySelectorAll('.wick')]
const cakeScene = scenes.find((s) => s.el.classList.contains('cake'))!

function drawFlames(dt: number) {
  let lit = 0
  const rel = cakeScene.top - scrollY
  if (rel < H * 1.1 && rel + cakeScene.h > -H * 0.1) {
    wickEls.forEach((w, i) => {
      const r = w.getBoundingClientRect()
      wicks[i].x = r.left + r.width / 2
      wicks[i].y = r.top + r.height / 2 + scrollY
    })
  }
  flames.forEach((f, i) => {
    if (!f.out && !celebrated) {
      if (blowLevel > 0.04) f.s -= blowLevel * dt * (i === 0 ? 1.25 : 0.9)
      else f.s = Math.min(1, f.s + dt * 0.12)
      f.lean += (blowLevel * (i === 0 ? 1 : 0.8) - f.lean) * clamp(dt * 8)
      if (f.s < 0.1) {
        f.out = true
        for (let j = 0; j < 12; j++) spawn({ x: wicks[i].x + rnd(-2, 2), y: wicks[i].y - 4, vx: rnd(-10, 10), vy: rnd(-55, -30), size: rnd(5, 8) * cakeScale, life: rnd(2, 3.4), type: S.Smoke, grav: -6, drag: 0.6, age: -j * 0.09, vr: 0 })
        navigator.vibrate?.(25)
      }
    }
    if (f.out) return
    lit += f.s
    const w = wicks[i]
    const y = w.y - scrollY
    if (y < -100 || y > H + 100) return
    const fl = 0.92 + 0.08 * Math.sin(now * 17 + i * 3) + 0.05 * Math.sin(now * 31 + i)
    const s = (0.35 + 0.65 * f.s) * fl * cakeScale
    const hh = 19 * s
    const lean = -f.lean * 0.9 + Math.sin(now * 3 + i) * 0.04
    const cx = w.x + Math.sin(lean) * hh * 0.85
    const cy = y - Math.cos(lean) * hh * 0.85
    P(cx, cy, 70 * s, 70 * s, 0, S.Glow, 0, 0, [1, 0.62, 0.3], 0.42 * f.s)
    P(cx, cy, 22 * s, 22 * s, 0, S.Glow, 0, 0.4, [1, 0.8, 0.5], 0.5 * f.s)
    P(cx, cy, 8 * s, hh, lean, S.Flame, i * 13.7, 0, [1, 1, 1], 1)
  })
  cakeSvgEl.style.setProperty('--lit', (lit / 2).toFixed(2))
  if (!celebrated && flames.every((f) => f.out)) celebrate()
}

let autoBlow = 0
const blowBtn = $<HTMLButtonElement>('#blow')

function onBlow() {
  if (celebrated || autoBlow > 0) return
  autoBlow = now
  blowBtn.disabled = true
}

function celebrate() {
  celebrated = true
  blowLevel = 0
  blowBtn.disabled = true
  $('#done').hidden = false
  music?.birthday()
  navigator.vibrate?.([40, 80, 40, 80, 120])
  const cx = (wicks[0].x + wicks[1].x) / 2
  const cy = wicks[0].y
  for (let i = 0; i < 240; i++) {
    const a = rnd(-Math.PI * 0.92, -Math.PI * 0.08)
    const v = rnd(260, 820) * sc
    spawn({ x: cx + rnd(-30, 30), y: cy + rnd(-10, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(5, 9) * sc, life: rnd(5, 8), col: pick(FLOWER), grav: 260, drag: 1.3 })
  }
  for (let i = 0; i < 60; i++) {
    const a = rnd(0, Math.PI * 2)
    const v = rnd(120, 520) * sc
    spawn({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, size: rnd(7, 14) * sc, life: rnd(1.5, 3), type: S.Sparkle, col: [1, 0.85, 0.55], grav: 60, drag: 1.4 })
  }
  for (let i = 0; i < 90; i++) spawn({ x: rnd(0, W), y: scrollY - rnd(10, H), vy: rnd(40, 90), size: rnd(5, 8) * sc, life: rnd(9, 13), col: pick(FLOWER), grav: 8, drag: 0.2, age: -rnd(0, 1.5) })
  window.setTimeout(() => {
    const letter = $('#letter')
    letter.hidden = false
    measure()
    requestAnimationFrame(() => letter.classList.add('open'))
    window.setTimeout(() => window.scrollTo({ top: letter.offsetTop - H * 0.08, behavior: 'smooth' }), 400)
  }, 3200)
}

blowBtn.addEventListener('click', onBlow)

const ro = new IntersectionObserver(
  (es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue
      e.target.classList.add('in')
      ro.unobserve(e.target)
      if (e.target.classList.contains('ph')) photoBloom(e.target.querySelector('.frame')!)
    }
  },
  { rootMargin: '0px 0px -14% 0px', threshold: 0.12 },
)
document.querySelectorAll('.rv').forEach((el) => {
  if (!el.closest('.hero')) ro.observe(el)
})

const soundBtn = $<HTMLButtonElement>('#sound')
soundBtn.addEventListener('click', (e) => {
  e.stopPropagation()
  if (!music) return
  const on = !music.enabled
  music.setOn(on)
  soundBtn.setAttribute('aria-pressed', String(on))
})

$('#start').addEventListener('click', () => {
  try {
    music = new Music()
    music.start()
  } catch {
    music = null
  }
  introAt = now
  $('#intro').classList.add('gone')
  soundBtn.hidden = !music
})

let hintShown = false
function introClock() {
  if (introAt < 0) return
  const t = now - introAt
  if (!introDone && t > 3.3) {
    document.body.classList.remove('locked')
    introDone = true
    $('.hero .sub').classList.add('in')
    measure()
  }
  if (t > 4.4) $('#heroWord').classList.add('lit')
  if (!hintShown && t > 5.2) {
    hintShown = true
    if (window.scrollY < 40) $('#scrollHint').classList.add('on')
  }
}

document.addEventListener('click', (e) => {
  if (!introDone) return
  const t = e.target as Element
  if (t.closest('button, a, .paper')) return
  const x = e.clientX
  const y = e.clientY + window.scrollY
  const style = Math.random() < 0.3 ? 1 : Math.random() < 0.5 ? 2 : 0
  const col = pick(FLOWER)
  taps.push({ x, y, born: now, col, n: style === 1 ? 13 : Math.floor(rnd(5, 8)), style, r: rnd(20, 30) * sc, rot: rnd(0, 6.28) })
  if (taps.length > 24) taps.shift()
  petalBurst(x, y, 10, 260, [col, pick(FLOWER)], 6 * sc)
  repelHero(x, y)
})

window.addEventListener(
  'scroll',
  () => {
    if (window.scrollY > 40) $('#scrollHint').classList.remove('on')
  },
  { passive: true },
)

let lastW = 0
let lastH = 0
function resize() {
  const w = canvas.clientWidth || window.innerWidth
  const h = canvas.clientHeight || window.innerHeight
  if (w === lastW && Math.abs(h - lastH) < 2) return
  const widthChanged = w !== lastW
  lastW = w
  lastH = h
  W = w
  H = h
  sc = clamp(Math.min(W, H * 0.75) / 400, 0.85, 1.5)
  R?.resize(W, H)
  if (widthChanged) {
    layoutHero()
    layoutNight()
  }
  measure()
}

let ftAcc = 0
let ftN = 0
let last = performance.now()

function frame(ts: number) {
  const dt = Math.min(0.1, (ts - last) / 1000)
  last = ts
  now += dt
  scrollY = window.scrollY
  introClock()
  if (R) {
    const t = dayT()
    const st = skyAt(t, scrollY / H, W / H)
    light = st.light
    R.begin()
    const p = scrollY / Math.max(1, docH - H)
    drawGrass(false)
    drawGround(p)
    drawGrass(true)
    drawAmbient(dt)
    drawBlooms()
    drawIntro()
    drawTaps()
    drawHero(dt)
    drawFx(dt)
    drawFlies(dt)
    drawFlames(dt)
    R.draw(now, st.sky)
    ftAcc += dt
    ftN++
    if (ftN >= 120) {
      if (ftAcc / ftN > 0.026 && R.maxDpr > 1) {
        R.maxDpr = Math.max(1, Math.min(R.dpr, R.maxDpr) - 0.5)
        R.resize(W, H)
      }
      ftAcc = 0
      ftN = 0
    }
  } else {
    drawFlamesNoGl()
  }
  if (autoBlow > 0 && !celebrated) blowLevel = Math.min(1, (now - autoBlow) * 2.5)
  requestAnimationFrame(frame)
}

function drawFlamesNoGl() {
  if (celebrated) return
  flames.forEach((f, i) => {
    if (f.out) return
    if (blowLevel > 0.04) f.s -= blowLevel * 0.016 * (i === 0 ? 1.25 : 0.9)
    if (f.s < 0.1) f.out = true
  })
  if (flames.every((f) => f.out)) celebrate()
}

async function boot() {
  const fonts = Promise.all([
    document.fonts.load('600 80px "Cormorant Garamond"', 'с днём рождения, мам! 39'),
    document.fonts.load('500 20px "Cormorant Garamond"', 'а'),
    document.fonts.load('500 20px "Caveat"', 'а'),
  ]).catch(() => undefined)
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])
  resize()
  document.fonts.addEventListener?.('loadingdone', () => {
    lastW = 0
    resize()
  })
  window.addEventListener('resize', resize)
  window.addEventListener('load', measure)
  document.querySelectorAll('img').forEach((img) => img.addEventListener('load', measure, { once: true }))
  requestAnimationFrame((ts) => {
    last = ts
    frame(ts)
  })
}

boot()
