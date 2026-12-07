import type { Rgb, SkyState } from './gl'

const hex = (h: string): Rgb => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

interface Key {
  t: number
  top: Rgb
  mid: Rgb
  hor: Rgb
  hillA: Rgb
  hillB: Rgb
  sunCol: Rgb
  sun: [number, number]
  moon: [number, number]
  stars: number
  tint: Rgb
  glow: number
}

const keys: Key[] = [
  { t: 0, top: hex('#090c24'), mid: hex('#1d1b48'), hor: hex('#4a3364'), hillA: hex('#1b1838'), hillB: hex('#0e0f24'), sunCol: hex('#ffb38a'), sun: [0.12, -0.3], moon: [0.78, 0.8], stars: 0.9, tint: [0.5, 0.48, 0.7], glow: 0.7 },
  { t: 0.25, top: hex('#34407c'), mid: hex('#d4889f'), hor: hex('#f7b48e'), hillA: hex('#77587f'), hillB: hex('#3a2e55'), sunCol: hex('#ffd2a0'), sun: [0.24, 0.2], moon: [0.9, 1.3], stars: 0.15, tint: [0.98, 0.84, 0.86], glow: 0.15 },
  { t: 0.48, top: hex('#4d9bdc'), mid: hex('#9ccdee'), hor: hex('#ecf2da'), hillA: hex('#8cba98'), hillB: hex('#4c8757'), sunCol: hex('#ffe9a8'), sun: [0.78, 0.86], moon: [0.9, 1.3], stars: 0, tint: [1, 1, 1], glow: 0 },
  { t: 0.72, top: hex('#2b245e'), mid: hex('#d25c7a'), hor: hex('#ffa25a'), hillA: hex('#683d6b'), hillB: hex('#311e3d'), sunCol: hex('#ffab6a'), sun: [0.78, 0.17], moon: [0.7, -0.3], stars: 0.1, tint: [1, 0.8, 0.74], glow: 0.2 },
  { t: 0.9, top: hex('#03061a'), mid: hex('#0a1540'), hor: hex('#1e2c64'), hillA: hex('#111b3e'), hillB: hex('#070c22'), sunCol: hex('#ff9a60'), sun: [0.9, -0.35], moon: [0.76, 0.8], stars: 1, tint: [0.46, 0.5, 0.78], glow: 1 },
  { t: 1, top: hex('#03061a'), mid: hex('#0a1540'), hor: hex('#1e2c64'), hillA: hex('#111b3e'), hillB: hex('#070c22'), sunCol: hex('#ff9a60'), sun: [0.9, -0.35], moon: [0.76, 0.8], stars: 1, tint: [0.46, 0.5, 0.78], glow: 1 },
]

const mix = (a: number, b: number, k: number) => a + (b - a) * k
const mix3 = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]

export interface Light {
  tint: Rgb
  night: number
}

export function skyAt(t: number, drift: number, aspect: number): { sky: SkyState; light: Light } {
  t = Math.min(1, Math.max(0, t))
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1].t) i++
  const a = keys[i]
  const b = keys[i + 1]
  const raw = (t - a.t) / (b.t - a.t)
  const k = raw * raw * (3 - 2 * raw)
  const sr = 0.045 * Math.min(1.4, Math.max(0.8, 1 / aspect))
  return {
    sky: {
      top: mix3(a.top, b.top, k),
      mid: mix3(a.mid, b.mid, k),
      hor: mix3(a.hor, b.hor, k),
      hillA: mix3(a.hillA, b.hillA, k),
      hillB: mix3(a.hillB, b.hillB, k),
      sunCol: mix3(a.sunCol, b.sunCol, k),
      sun: [mix(a.sun[0], b.sun[0], k), mix(a.sun[1], b.sun[1], k), sr, 1],
      moon: [mix(a.moon[0], b.moon[0], k), mix(a.moon[1], b.moon[1], k), sr * 0.75, 1],
      stars: mix(a.stars, b.stars, k),
      drift,
    },
    light: { tint: mix3(a.tint, b.tint, k), night: mix(a.glow, b.glow, k) },
  }
}

export function hillY(x: number, w: number, h: number) {
  const u = x / w
  const f = 0.15 + 0.02 * Math.sin(u * 6.2 + 1.3) + 0.012 * Math.sin(u * 13.7 + 0.4)
  return h * (1 - f)
}
