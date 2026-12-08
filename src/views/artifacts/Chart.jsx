import { useEffect, useRef, useState } from 'react'

export const PAL = ['#FF7729', '#4C66F0', '#00CA5A', '#FFAB00'] // primary, information, success, alert (Figma Style page)

// Simple responsive SVG bar/line chart.
export default function Chart({ c }) {
  const ref = useRef(null)
  const [size, setSize] = useState({ W: 0, H: 0 })
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const { W, H } = size
  let body = null
  if (W && c?.series?.length) {
    const pl = W < 520 ? 36 : 52, pb = 28, pt = 10, pr = 10, iw = W - pl - pr, ih = H - pt - pb
    const mx = Math.max(...c.series.flatMap((x) => x.values), 1) * 1.1
    const y = (v) => pt + ih - (v / mx) * ih, n = c.labels.length, bw = iw / n
    body = <>
      {[0, 1, 2, 3, 4].map((k) => { const v = (mx * k) / 4; return <g key={'g' + k}><line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity=".1" /><text x={pl - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="currentColor" fillOpacity=".6">{Math.round(v).toLocaleString()}</text></g> })}
      {c.labels.map((l, i) => <text key={'l' + i} x={pl + bw * i + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity=".7">{W < 520 ? String(l).slice(0, 4) : l}</text>)}
      {c.series.map((s, j) => c.type === 'line'
        ? <g key={'s' + j}>
            <polyline fill="none" stroke={PAL[j % 4]} strokeWidth="2.5" points={s.values.map((v, i) => `${pl + bw * i + bw / 2},${y(v)}`).join(' ')} />
            {s.values.map((v, i) => <circle key={i} cx={pl + bw * i + bw / 2} cy={y(v)} r="3.5" fill={PAL[j % 4]}><title>{s.name}: {v}</title></circle>)}
          </g>
        : <g key={'s' + j}>{s.values.map((v, i) => { const sw = (bw * 0.7) / c.series.length; return <rect key={i} x={pl + bw * i + bw * 0.15 + sw * j} y={y(v)} width={Math.max(1, sw - 2)} height={pt + ih - y(v)} rx="3" fill={PAL[j % 4]}><title>{c.labels[i]}: {v}</title></rect> })}</g>)}
    </>
  }
  return <div className="svgw" ref={ref}><svg>{body}</svg></div>
}
