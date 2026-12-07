export interface TextLayout {
  lines: string[]
  size: number
  lineH: number
  height: number
}

export function fitText(lines: string[], font: (px: number) => string, maxW: number, maxSize: number, lineK: number): TextLayout {
  const c = document.createElement('canvas').getContext('2d')!
  c.font = font(100)
  let widest = 1
  for (const l of lines) widest = Math.max(widest, c.measureText(l).width)
  const size = Math.min(maxSize, (100 * maxW) / widest)
  const lineH = size * lineK
  return { lines, size, lineH, height: lineH * lines.length + size * 0.25 }
}

export function drawText(c: CanvasRenderingContext2D, layout: TextLayout, font: (px: number) => string, w: number, stroke = 0) {
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = font(layout.size)
  c.lineJoin = 'round'
  c.lineWidth = stroke
  layout.lines.forEach((l, i) => {
    const y = layout.lineH * i + layout.size * 0.82
    c.fillText(l, w / 2, y)
    if (stroke > 0) c.strokeText(l, w / 2, y)
  })
}

export function samplePoints(layout: TextLayout, font: (px: number) => string, width: number, step: number, jitter: number, stroke = 0) {
  const w = Math.ceil(width)
  const h = Math.ceil(layout.height)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#fff'
  c.strokeStyle = '#fff'
  drawText(c, layout, font, w, stroke)
  const img = c.getImageData(0, 0, w, h).data
  const pts: { x: number; y: number; line: number }[] = []
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step * 0.866) {
      const ox = (Math.round(y / step) % 2) * step * 0.433
      const px = Math.round(x + ox)
      const py = Math.round(y)
      if (px >= w) continue
      if (img[(py * w + px) * 4 + 3] > 110) {
        pts.push({
          x: px + (Math.random() - 0.5) * jitter,
          y: py + (Math.random() - 0.5) * jitter,
          line: Math.min(layout.lines.length - 1, Math.floor(py / layout.lineH)),
        })
      }
    }
  }
  return pts
}
