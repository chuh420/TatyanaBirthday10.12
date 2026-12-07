import { skyFrag, skyVert, spriteFrag, spriteVert } from './shaders'

export const S = {
  Glow: 0,
  Petal: 1,
  Flower: 2,
  Stem: 3,
  Leaf: 4,
  Blade: 5,
  Smoke: 6,
  Flame: 7,
  Sparkle: 8,
} as const
export type S = (typeof S)[keyof typeof S]

export type Rgb = [number, number, number]

export interface SkyState {
  top: Rgb
  mid: Rgb
  hor: Rgb
  hillA: Rgb
  hillB: Rgb
  sunCol: Rgb
  sun: [number, number, number, number]
  moon: [number, number, number, number]
  stars: number
  drift: number
}

const FLOATS = 12
const MAX = 9000

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
  return s
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link')
  return p
}

export class Renderer {
  gl: WebGL2RenderingContext
  canvas: HTMLCanvasElement
  w = 1
  h = 1
  dpr = 1
  maxDpr = 2
  data = new Float32Array(MAX * FLOATS)
  n = 0
  private sky: WebGLProgram
  private spr: WebGLProgram
  private vao: WebGLVertexArrayObject
  private inst: WebGLBuffer
  private skyVao: WebGLVertexArrayObject
  private su: Record<string, WebGLUniformLocation | null> = {}
  private pu: Record<string, WebGLUniformLocation | null> = {}

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('webgl2')
    this.gl = gl
    this.sky = program(gl, skyVert, skyFrag)
    this.spr = program(gl, spriteVert, spriteFrag)
    for (const k of ['uRes', 'uTime', 'uTop', 'uMid', 'uHor', 'uHillA', 'uHillB', 'uSunCol', 'uSun', 'uMoon', 'uStars', 'uDrift']) this.su[k] = gl.getUniformLocation(this.sky, k)
    for (const k of ['uView', 'uTime']) this.pu[k] = gl.getUniformLocation(this.spr, k)
    this.skyVao = gl.createVertexArray()!
    this.vao = gl.createVertexArray()!
    gl.bindVertexArray(this.vao)
    const quad = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.inst = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(1 + i)
      gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, FLOATS * 4, i * 16)
      gl.vertexAttribDivisor(1 + i, 1)
    }
    gl.bindVertexArray(null)
  }

  resize(w: number, h: number) {
    this.w = w
    this.h = h
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr)
    const bw = Math.round(w * this.dpr)
    const bh = Math.round(h * this.dpr)
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw
      this.canvas.height = bh
    }
  }

  begin() {
    this.n = 0
  }

  push(x: number, y: number, sx: number, sy: number, rot: number, type: S, p1: number, p2: number, r: number, g: number, b: number, a: number) {
    if (this.n >= MAX || a <= 0.003) return
    const m = Math.max(sx, sy) * 1.5
    if (y + m < -40 || y - m > this.h + 40 || x + m < -40 || x - m > this.w + 40) return
    const d = this.data
    const o = this.n * FLOATS
    d[o] = x
    d[o + 1] = y
    d[o + 2] = sx
    d[o + 3] = sy
    d[o + 4] = rot
    d[o + 5] = type
    d[o + 6] = p1
    d[o + 7] = p2
    d[o + 8] = r
    d[o + 9] = g
    d[o + 10] = b
    d[o + 11] = a
    this.n++
  }

  draw(time: number, sky: SkyState) {
    const gl = this.gl
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.disable(gl.BLEND)
    gl.useProgram(this.sky)
    const u = this.su
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height)
    gl.uniform1f(u.uTime, time)
    gl.uniform3fv(u.uTop, sky.top)
    gl.uniform3fv(u.uMid, sky.mid)
    gl.uniform3fv(u.uHor, sky.hor)
    gl.uniform3fv(u.uHillA, sky.hillA)
    gl.uniform3fv(u.uHillB, sky.hillB)
    gl.uniform3fv(u.uSunCol, sky.sunCol)
    gl.uniform4fv(u.uSun, sky.sun)
    gl.uniform4fv(u.uMoon, sky.moon)
    gl.uniform1f(u.uStars, sky.stars)
    gl.uniform1f(u.uDrift, sky.drift)
    gl.bindVertexArray(this.skyVao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (this.n > 0) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(this.spr)
      gl.uniform2f(this.pu.uView, this.w, this.h)
      gl.uniform1f(this.pu.uTime, time)
      gl.bindVertexArray(this.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * FLOATS)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n)
    }
    gl.bindVertexArray(null)
  }
}
