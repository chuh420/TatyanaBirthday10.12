const A4 = 440
const freq = (midi: number) => A4 * Math.pow(2, (midi - 69) / 12)

export class Music {
  ctx: AudioContext
  master: GainNode
  bus: GainNode
  private verb: ConvolverNode
  private timer = 0
  private nextBeat = 0
  private beat = 0
  private ambient = true
  enabled = true

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(this.ctx.destination)
    this.bus = this.ctx.createGain()
    this.bus.gain.value = 0.9
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 5200
    this.verb = this.ctx.createConvolver()
    this.verb.buffer = this.impulse(3.2)
    const wet = this.ctx.createGain()
    wet.gain.value = 0.42
    this.bus.connect(lp)
    lp.connect(this.master)
    lp.connect(this.verb)
    this.verb.connect(wet)
    wet.connect(this.master)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.ctx.suspend()
      else if (this.enabled) this.ctx.resume()
    })
  }

  private impulse(sec: number) {
    const rate = this.ctx.sampleRate
    const len = Math.floor(rate * sec)
    const buf = this.ctx.createBuffer(2, len, rate)
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6)
    }
    return buf
  }

  start() {
    this.ctx.resume()
    this.setOn(true)
    this.nextBeat = this.ctx.currentTime + 0.3
    if (!this.timer) this.timer = window.setInterval(() => this.schedule(), 90)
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

  private piano(midi: number, t: number, vel: number, len = 3.2) {
    const f = freq(midi)
    const partials = [1, 2.003, 3.01, 4.02, 5.04]
    const amps = [1, 0.42, 0.16, 0.08, 0.035]
    const out = this.ctx.createGain()
    out.gain.value = vel * 0.22
    out.connect(this.bus)
    partials.forEach((p, i) => {
      const o = this.ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * p
      const g = this.ctx.createGain()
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

  private bell(midi: number, t: number, vel: number) {
    const f = freq(midi)
    const parts: [number, number, number][] = [[1, 1, 1.6], [2.0, 0.35, 0.9], [3.0, 0.12, 0.5], [5.4, 0.06, 0.25]]
    const out = this.ctx.createGain()
    out.gain.value = vel * 0.2
    out.connect(this.bus)
    for (const [p, a, d] of parts) {
      const o = this.ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * p
      const g = this.ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(a, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0006, t + d)
      o.connect(g)
      g.connect(out)
      o.start(t)
      o.stop(t + d + 0.05)
    }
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
        this.piano(ch[0], t, 0.55, 5)
        this.piano(ch[1], t + 0.02, 0.3, 5)
      }
      const pattern = [2, 3, 4, 5, 4, 3, 2, 3]
      if (step % 2 === 0 || Math.random() < 0.18) {
        const idx = pattern[Math.floor(step / 2) % pattern.length]
        if (Math.random() > 0.12) this.piano(ch[idx], t, 0.22 + Math.random() * 0.12, 2.6)
      }
      if (step === 8 && Math.random() < 0.6) this.piano(ch[5] + 12, t, 0.16, 3)
      this.beat++
      this.nextBeat += spb
    }
  }

  birthday() {
    this.ambient = false
    const spb = 60 / 108
    const m: [number, number][] = [
      [69, 0.75], [69, 0.25], [71, 1], [69, 1], [74, 1], [73, 2],
      [69, 0.75], [69, 0.25], [71, 1], [69, 1], [76, 1], [74, 2],
      [69, 0.75], [69, 0.25], [81, 1], [78, 1], [74, 1], [73, 1], [71, 2],
      [79, 0.75], [79, 0.25], [78, 1], [74, 1], [76, 1], [74, 3],
    ]
    const bass: [number, number][] = [
      [50, 1], [45, 4], [45, 7], [50, 10], [50, 13], [43, 16], [45, 20], [50, 23],
    ]
    let t = this.ctx.currentTime + 0.4
    const t0 = t
    for (const [n, d] of m) {
      this.bell(n + 12, t, 0.9)
      t += d * spb
    }
    for (const [n, b] of bass) this.piano(n, t0 + b * spb, 0.35, 3)
    const total = (t - this.ctx.currentTime + 1.5) * 1000
    window.setTimeout(() => {
      this.ambient = true
      this.nextBeat = this.ctx.currentTime + 0.3
    }, total)
  }
}
