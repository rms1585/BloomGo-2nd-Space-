// Canvas animation engine for the Bangladesh map story. Framework-free; the React view drives it.
import logoUrl from '../assets/bloomgo-logo.svg'
import { KC, KL, OUT, PLACES as P } from './data.js'

const LOGO = new Image(); LOGO.src = logoUrl

function arc(a, b, u) {
  const [x1, y1] = a, [x2, y2] = b; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.28; const v = 1 - u
  return [v * v * x1 + 2 * v * u * mx + u * u * x2, v * v * y1 + 2 * v * u * my + u * u * y2]
}
function wrap(c, t, x, y, w, lh) {
  let line = ''
  for (const word of String(t || '').split(' ')) { const tt = line ? line + ' ' + word : word; if (c.measureText(tt).width > w && line) { c.fillText(line, x, y); line = word; y += lh } else line = tt }
  c.fillText(line, x, y)
}

export class MapEngine {
  constructor(canvas, { onFrame, onEnd } = {}) {
    this.cv = canvas; this.cx = canvas.getContext('2d')
    this.onFrame = onFrame; this.onEnd = onEnd
    this.SPEC = null; this.T = 0; this.DUR = 1; this.playing = true; this.active = true; this.PARTS = []
    this.CW = 0; this.CH = 0; this.DPR = 1; this.last = 0; this.stopAtEnd = false
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(canvas)
    this.raf = requestAnimationFrame(this.loop)
  }
  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect() }
  fit() { const r = this.cv.getBoundingClientRect(); this.DPR = Math.min(2, devicePixelRatio || 1); this.CW = r.width; this.CH = r.height; this.cv.width = this.CW * this.DPR; this.cv.height = this.CH * this.DPR }

  proj(lon, lat) {
    const { CW, CH } = this
    const side = CW > 700 ? 230 : 0, top = CW > 700 ? 70 : 84, bot = CW > 700 ? 30 : 100
    const aw = CW - side - 40, ah = CH - top - bot; const lx = [88.0, 92.75], ly = [20.6, 26.6]; const k = Math.cos((23.7 * Math.PI) / 180)
    const s = Math.min(aw / ((lx[1] - lx[0]) * k), ah / (ly[1] - ly[0]))
    const ox = 20 + (aw - (lx[1] - lx[0]) * k * s) / 2, oy = top + (ah - (ly[1] - ly[0]) * s) / 2
    return [ox + (lon - lx[0]) * k * s, oy + (ly[1] - lat) * s]
  }

  load(s) {
    this.SPEC = s; let t = 0; this.PARTS = []
    s.scenes.forEach((sc) => {
      sc.start = t; sc.dur = Math.max(3, Math.min(9, +sc.duration || 5))
      ;(sc.flows || []).forEach((f, fi) => {
        if (!P[f.from] || !P[f.to]) return
        const cnt = Math.max(1, +f.count || 1); const n = Math.min(16, Math.max(2, Math.round(Math.sqrt(cnt) * 1.6)))
        for (let i = 0; i < n; i++) { const dep = t + 0.2 + (i / n) * sc.dur * 0.65 + fi * 0.08; this.PARTS.push({ f, dep, arr: dep + 1.3, w: cnt / n, kind: KC[f.kind] ? f.kind : 'sale' }) }
      })
      t += sc.dur
    })
    this.DUR = t + 1.5; this.T = 0; this.playing = true
  }
  seek(t) { this.T = Math.max(0, Math.min(this.DUR, t)) }

  state(t) {
    const tot = {}, div = {}, kinds = {}
    for (const p of this.PARTS) {
      if (p.arr > t) continue
      tot[p.f.to] = (tot[p.f.to] || 0) + p.w; kinds[p.kind] = (kinds[p.kind] || 0) + p.w
      if (p.kind !== 'supply') { const d = P[p.f.to][2]; div[d] = (div[d] || 0) + p.w }
    }
    return { tot, div, kinds }
  }

  scene() { const S = this.SPEC; return S.scenes.find((s) => this.T >= s.start && this.T < s.start + s.dur) || S.scenes[S.scenes.length - 1] }

  loop = (ts) => {
    const dt = Math.min(0.1, (ts - this.last) / 1000 || 0); this.last = ts
    if (this.playing && this.SPEC && this.active) {
      this.T += dt
      if (this.T > this.DUR) { if (this.stopAtEnd) { this.T = this.DUR; this.stopAtEnd = false; this.onEnd && this.onEnd() } else this.T = 0 }
    }
    if (this.active) this.render()
    this.raf = requestAnimationFrame(this.loop)
  }

  render() {
    const { SPEC, CW, CH, T } = this
    if (!SPEC || !CW) return
    const c = this.cx; c.setTransform(this.DPR, 0, 0, this.DPR, 0, 0)
    c.fillStyle = '#0F172A'; c.fillRect(0, 0, CW, CH)
    c.fillStyle = '#ffffff08'; for (let x = 10; x < CW; x += 22) for (let y = 10; y < CH; y += 22) c.fillRect(x, y, 1.5, 1.5)
    c.beginPath(); OUT.forEach(([lo, la], i) => { const [x, y] = this.proj(lo, la); i ? c.lineTo(x, y) : c.moveTo(x, y) }); c.closePath()
    c.fillStyle = '#212B36'; c.fill(); c.strokeStyle = '#475569'; c.lineWidth = 1.5; c.stroke()
    const st = this.state(T), hubs = new Set(SPEC.hubs || [])
    const sc = this.scene(); const hl = new Set(sc.highlight || [])
    // places
    for (const [n, [lo, la]] of Object.entries(P)) {
      const [x, y] = this.proj(lo, la), v = st.tot[n] || 0, hub = hubs.has(n)
      if (hub) { c.fillStyle = '#FFAB00'; c.fillRect(x - 6, y - 6, 12, 12); c.strokeStyle = '#FFAB0066'; c.lineWidth = 2; const pr = 8 + ((T * 14) % 14); c.strokeRect(x - pr, y - pr, pr * 2, pr * 2) }
      else { const r = 2.5 + Math.sqrt(v) * 0.55; c.beginPath(); c.arc(x, y, Math.min(r, 22), 0, 7); c.fillStyle = v ? '#FF7729cc' : '#ffffff55'; c.fill() }
      if (hub || v > 0 || hl.has(n)) { c.fillStyle = hl.has(n) ? '#fff' : '#ffffffaa'; c.font = (hl.has(n) ? '600 13px' : '12px') + ' "Public Sans","Hind Siliguri",sans-serif'; c.fillText(n, x + 9, y - 6) }
    }
    // particles (tiny battery shapes travelling along arcs)
    for (const p of this.PARTS) {
      if (T < p.dep || T > p.arr + 0.6) continue
      const a = this.proj(...P[p.f.from]), b = this.proj(...P[p.f.to])
      if (T <= p.arr) {
        const u = (T - p.dep) / (p.arr - p.dep); const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
        c.strokeStyle = KC[p.kind] + '40'; c.lineWidth = 1; c.beginPath()
        for (let k = 0; k <= 12; k++) { const q = arc(a, b, Math.max(0, e - 0.25) + (k / 12) * Math.min(0.25, e)); k ? c.lineTo(...q) : c.moveTo(...q) }
        c.stroke()
        const [x, y] = arc(a, b, e); c.fillStyle = KC[p.kind]; c.fillRect(x - 4, y - 2.5, 8, 5); c.fillRect(x + 4, y - 1, 1.5, 2)
      } else { const g = (T - p.arr) / 0.6; c.strokeStyle = KC[p.kind]; c.globalAlpha = 1 - g; c.beginPath(); c.arc(b[0], b[1], 4 + g * 16, 0, 7); c.stroke(); c.globalAlpha = 1 }
    }
    // title and caption
    const wide = CW > 700; c.fillStyle = '#fff'; c.font = `700 ${wide ? 20 : 16}px "Public Sans",sans-serif`; c.fillText(SPEC.title || '', 18, 30)
    c.font = `${wide ? 16 : 14}px "Public Sans","Hind Siliguri",sans-serif`; c.fillStyle = '#E2E8F0'; wrap(c, sc.caption, 18, 54, wide ? CW - 280 : CW - 36, 20)
    // legend
    const used = [...new Set(this.PARTS.map((p) => p.kind))]; let lx = 18; const ly = CH - 14; c.font = '12px "Public Sans","Hind Siliguri",sans-serif'
    used.forEach((k) => { c.fillStyle = KC[k]; c.fillRect(lx, ly - 8, 10, 6); c.fillStyle = '#E2E8F0'; c.fillText(KL[k], lx + 15, ly - 2); lx += c.measureText(KL[k]).width + 34 })
    // totals panel
    const sold = Object.entries(st.kinds).filter(([k]) => k !== 'supply').reduce((a, [, v]) => a + v, 0)
    const px = wide ? CW - 220 : 18, py = wide ? 80 : CH - 96, pw = wide ? 200 : CW - 36, nd = Object.keys(st.div).length
    c.fillStyle = '#060B16d9'; c.fillRect(px, py, pw, wide ? 64 + Math.min(6, nd) * 28 : 62)
    c.fillStyle = '#8897A7'; c.font = '12px "Public Sans","Hind Siliguri",sans-serif'; c.fillText(SPEC.metric || 'Batteries delivered', px + 12, py + 20)
    c.fillStyle = '#fff'; c.font = '700 26px "Public Sans",sans-serif'; c.fillText(Math.round(sold).toLocaleString('en-IN'), px + 12, py + 50)
    if (wide) {
      const ds = Object.entries(st.div).sort((a, b) => b[1] - a[1]).slice(0, 6); const mx = Math.max(1, ...ds.map((d) => d[1]))
      ds.forEach(([d, v], i) => {
        const y = py + 76 + i * 28; c.fillStyle = '#E2E8F0'; c.font = '12px "Public Sans","Hind Siliguri",sans-serif'; c.fillText(d, px + 12, y)
        c.textAlign = 'right'; c.fillText(Math.round(v).toLocaleString('en-IN'), px + pw - 12, y); c.textAlign = 'left'
        c.fillStyle = '#ffffff1a'; c.fillRect(px + 12, y + 5, pw - 24, 5); c.fillStyle = '#FF7729'; c.fillRect(px + 12, y + 5, ((pw - 24) * v) / mx, 5)
      })
    }
    if (LOGO.complete && LOGO.naturalWidth) { const lw = wide ? 120 : 96; c.globalAlpha = 0.9; c.drawImage(LOGO, wide ? CW - lw - 16 : CW - lw - 30, wide ? CH - 30 : CH - 80, lw, (lw * 64) / 426); c.globalAlpha = 1 }
    this.onFrame && this.onFrame(T, this.DUR, SPEC.scenes.indexOf(sc))
  }
}
