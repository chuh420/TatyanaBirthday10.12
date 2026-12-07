function drips(x0: number, x1: number, cy: number, rx: number, ry: number, seed: number) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const cx = (x0 + x1) / 2
  const edge = (x: number) => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2))
  const bumps: [number, number, number][] = []
  for (let x = x0 + 8; x < x1 - 6; x += 14 + rnd() * 14) bumps.push([x, 6 + rnd() * 26, 6 + rnd() * 4])
  const pts: string[] = []
  for (let x = x0; x <= x1 + 0.01; x += 2) {
    let d = 4
    for (const [c, l, w] of bumps) {
      const k = Math.abs(x - c) / w
      if (k < 1) d = Math.max(d, 4 + l * Math.sqrt(1 - k * k))
    }
    pts.push(`${x.toFixed(1)},${(edge(x) + d).toFixed(1)}`)
  }
  return `M${x0},${cy} L${pts.join(' L')} L${x1},${cy} Z`
}

function pearls(cx: number, cy: number, rx: number, ry: number, n: number, r: number, fill: string) {
  let out = ''
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n)
    out += `<circle cx="${(cx - Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}" fill="${fill}"/>`
  }
  return out
}

function sugarFlower(x: number, y: number, r: number, c: string) {
  let p = ''
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    p += `<circle cx="${(x + Math.cos(a) * r * 0.62).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.42).toFixed(1)}" r="${(r * 0.5).toFixed(1)}" fill="${c}"/>`
  }
  return `<g>${p}<circle cx="${x}" cy="${y}" r="${(r * 0.32).toFixed(1)}" fill="#ffd36b"/></g>`
}

function sprinkles(cx: number, cy: number, rx: number, ry: number, n: number) {
  const cols = ['#ff7aa2', '#7fd1ff', '#ffd36b', '#a98bff', '#7de3b0']
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  let out = ''
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2
    const d = Math.sqrt(rnd()) * 0.86
    const x = cx + Math.cos(a) * rx * d
    const y = cy + Math.sin(a) * ry * d
    if (Math.abs(x - 170) < 18 || Math.abs(x - 230) < 18) continue
    out += `<rect x="${(x - 3).toFixed(1)}" y="${(y - 1).toFixed(1)}" width="6" height="2" rx="1" fill="${cols[i % cols.length]}" transform="rotate(${Math.round(rnd() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`
  }
  return out
}

const three = 'M-19,-36 C-12,-50 20,-50 20,-28 C20,-12 6,-6 -2,-5 C8,-5 24,2 22,20 C20,44 -14,48 -24,30'
const nine = 'M18,-20 A19,19 0 1 0 18,-19 M18,-20 C19,10 12,36 -16,44'

function candle(d: string, x: number, y: number, id: string, wx: number, wy: number) {
  return `<g transform="translate(${x} ${y})">
    <line x1="${wx}" y1="${wy + 14}" x2="${wx}" y2="${wy}" stroke="#3a2a22" stroke-width="2.4" stroke-linecap="round"/>
    <circle class="wick" data-id="${id}" cx="${wx}" cy="${wy - 1}" r="0.5" fill="none"/>
    <path d="${d}" fill="none" stroke="#b94a6c" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="url(#cand)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="22" stroke-dasharray="5 11" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round" transform="translate(-4 -3)"/>
  </g>`
}

export function cakeSvg() {
  return `<svg class="cake-svg" viewBox="0 0 400 420" role="img" aria-label="торт со свечами 3 и 9">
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
  <path d="${drips(60, 340, 250, 140, 18, 11)}" fill="#fff6f2"/>
  <ellipse cx="200" cy="250" rx="140" ry="18" fill="#fff8f5"/>
  ${pearls(200, 356, 138, 18, 22, 4.2, '#fff6fa')}
  <path d="M110,162 L110,246 A90,12 0 0 0 290,246 L290,162 Z" fill="url(#tierB)"/>
  <path d="${drips(110, 290, 162, 90, 12, 5)}" fill="#f07c9c"/>
  <ellipse cx="200" cy="162" rx="90" ry="12" fill="#f58fab"/>
  ${pearls(200, 244, 88, 12, 16, 3.6, '#f7a8c0')}
  ${sprinkles(200, 162, 82, 9, 34)}
  ${sugarFlower(82, 258, 11, '#fff')}
  ${sugarFlower(318, 258, 11, '#fff')}
  ${sugarFlower(96, 270, 8, '#ffd9e6')}
  ${sugarFlower(304, 270, 8, '#ffd9e6')}
  ${sugarFlower(200, 300, 12, '#fff')}
  ${sugarFlower(150, 296, 8, '#ffe9f0')}
  ${sugarFlower(250, 296, 8, '#ffe9f0')}
  ${candle(three, 170, 120, 'a', 1, -68)}
  ${candle(nine, 232, 120, 'b', -1, -64)}
</svg>`
}
