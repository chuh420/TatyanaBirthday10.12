const A4 = 440
const freq = (midi: number) => A4 * Math.pow(2, (midi - 69) / 12)

function piano(ctx: BaseAudioContext, dest: AudioNode, midi: number, t: number, vel: number, len = 3.2) {
  const f = freq(midi)
  const partials = [1, 2.003, 3.01, 4.02, 5.04]
  const amps = [1, 0.42, 0.16, 0.08, 0.035]
  const out = ctx.createGain()
  out.gain.value = vel * 0.22
  out.connect(dest)
  partials.forEach((p, i) => {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f * p
    const g = ctx.createGain()
    const dec = len / (1 + i * 0.9)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(amps[i], t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, t + dec)
    o.connect(g)
    g.connect(out)
    o.start(t)
    o.stop(t + dec + 0.05)
  })
}

function bell(ctx: BaseAudioContext, dest: AudioNode, midi: number, t: number, vel: number) {
  const f = freq(midi)
  const parts: [number, number, number][] = [[1, 1, 1.6], [2.0, 0.35, 0.9], [3.0, 0.12, 0.5], [5.4, 0.06, 0.25]]
  const out = ctx.createGain()
  out.gain.value = vel * 0.2
  out.connect(dest)
  for (const [p, a, d] of parts) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f * p
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(a, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0006, t + d)
    o.connect(g)
    g.connect(out)
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

function impulse(ctx: BaseAudioContext, sec: number) {
  const rate = ctx.sampleRate
  const len = Math.floor(rate * sec)
  const buf = ctx.createBuffer(2, len, rate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6)
  }
  return buf
}

function chain(ctx: BaseAudioContext, out: AudioNode) {
  const bus = ctx.createGain()
  bus.gain.value = 0.9
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 5200
  const verb = ctx.createConvolver()
  verb.buffer = impulse(ctx, 3.2)
  const wet = ctx.createGain()
  wet.gain.value = 0.42
  bus.connect(lp)
  lp.connect(out)
  lp.connect(verb)
  verb.connect(wet)
  wet.connect(out)
  return bus
}

const SPB = 60 / 108
const MELODY: [number, number][] = [
  [69, 0.75], [69, 0.25], [71, 1], [69, 1], [74, 1], [73, 2],
  [69, 0.75], [69, 0.25], [71, 1], [69, 1], [76, 1], [74, 2],
  [69, 0.75], [69, 0.25], [81, 1], [78, 1], [74, 1], [73, 1], [71, 2],
  [79, 0.75], [79, 0.25], [78, 1], [74, 1], [76, 1], [74, 3],
]
const BASS: [number, number][] = [
  [50, 1], [45, 4], [45, 7], [50, 10], [50, 13], [43, 16], [45, 20], [50, 23],
]

async function renderBirthday(rate: number) {
  const beats = MELODY.reduce((a, [, d]) => a + d, 0)
  const sec = 0.2 + beats * SPB + 4
  const OAC = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext
  const ctx = new OAC(2, Math.ceil(sec * rate), rate)
  const bus = chain(ctx, ctx.destination)
  let t = 0.2
  for (const [n, d] of MELODY) {
    bell(ctx, bus, n + 12, t, 0.9)
    t += d * SPB
  }
  for (const [n, b] of BASS) piano(ctx, bus, n, 0.2 + b * SPB, 0.35, 3)
  return ctx.startRendering()
}

export class Music {
  ctx: AudioContext
  master: GainNode
  bus: GainNode
  private timer = 0
  private song: Promise<AudioBuffer | null> | null = null
  private nextBeat = 0
  private beat = 0
  private ambient = true
  enabled = true

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    try {
      this.ctx = new AC({ latencyHint: 'playback' })
    } catch {
      this.ctx = new AC()
    }
    this.master = this.ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(this.ctx.destination)
    this.bus = chain(this.ctx, this.master)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.ctx.suspend()
      else if (this.enabled) this.ctx.resume()
    })
  }

  start() {
    this.ctx.resume()
    this.setOn(true)
    this.nextBeat = this.ctx.currentTime + 0.3
    if (!this.timer) this.timer = window.setInterval(() => this.schedule(), 90)
    window.setTimeout(() => this.prepare(), 4000)
  }

  prepare() {
    if (!this.song) this.song = renderBirthday(this.ctx.sampleRate).catch(() => null)
    return this.song
  }

  setOn(on: boolean) {
    this.enabled = on
    const g = this.master.gain
    const t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(on ? 0.5 : 0, t + (on ? 1.6 : 0.3))
    if (on) this.ctx.resume()
  }

  private schedule() {
    if (!this.ambient) return
    const spb = 60 / 68 / 2
    const chords = [
      [50, 62, 66, 69, 73, 76],
      [47, 59, 62, 66, 69, 74],
      [43, 55, 59, 62, 66, 71],
      [45, 57, 61, 64, 69, 73],
    ]
    while (this.nextBeat < this.ctx.currentTime + 0.4) {
      const bar = Math.floor(this.beat / 16) % chords.length
      const step = this.beat % 16
      const ch = chords[bar]
      const t = this.nextBeat
      if (step === 0) {
        piano(this.ctx, this.bus, ch[0], t, 0.55, 5)
        piano(this.ctx, this.bus, ch[1], t + 0.02, 0.3, 5)
      }
      const pattern = [2, 3, 4, 5, 4, 3, 2, 3]
      if (step % 2 === 0 || Math.random() < 0.18) {
        const idx = pattern[Math.floor(step / 2) % pattern.length]
        if (Math.random() > 0.12) piano(this.ctx, this.bus, ch[idx], t, 0.22 + Math.random() * 0.12, 2.6)
      }
      if (step === 8 && Math.random() < 0.6) piano(this.ctx, this.bus, ch[5] + 12, t, 0.16, 3)
      this.beat++
      this.nextBeat += spb
    }
  }

  async birthday() {
    this.ambient = false
    const buf = await this.prepare()
    let dur = 4
    if (buf) {
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.connect(this.master)
      src.start(this.ctx.currentTime + 0.25)
      dur = buf.duration
    }
    window.setTimeout(() => {
      this.ambient = true
      this.nextBeat = this.ctx.currentTime + 0.3
    }, (dur - 1.5) * 1000)
  }
}
