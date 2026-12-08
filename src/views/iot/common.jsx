import { useEffect, useMemo, useState } from 'react'
import { ago, alarmsFor, KEY_LABEL, KEYS, series, ZONES } from '../../viz/iot/data.js'
import { QUESTIONS } from '../../viz/iot/questions.js'

export function Head({ id, children }) {
  const q = QUESTIONS.find((x) => x.id === id)
  return (
    <div className="ihead">
      <div style={{ minWidth: 0 }}>
        <div className="ieyebrow">Fleet question {id} of 11 · {q.visual}</div>
        <h3>{q.q}</h3>
        <div className="ichips">
          <span className={'ichip p-' + q.priority.split(' ')[0].toLowerCase()}>{q.priority}</span>
          <span className={'ichip ' + (q.ready === 'Ready' ? 'ok' : 'warn')}>{q.ready}</span>
          <span className="ichip">Sample data</span>
        </div>
      </div>
      {children && <div className="istate">{children}</div>}
    </div>
  )
}

export function Seg({ value, options, onChange, label }) {
  return (
    <div className="iseg" role="group" aria-label={label}>
      {options.map(([k, v]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{v}</button>)}
    </div>
  )
}

export const StateSwitch = ({ value, options, onChange }) => (
  <label className="istatepick"><span>Preview state</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
  </label>
)

// ---------- map ----------
const B = { minLat: 23.765, maxLat: 23.905, minLng: 90.335, maxLng: 90.45 }
const W = 640, H = 520
export const px = (lat, lng) => [((lng - B.minLng) / (B.maxLng - B.minLng)) * W, H - ((lat - B.minLat) / (B.maxLat - B.minLat)) * H]
const kmPx = (km) => (km / 111) / (B.maxLat - B.minLat) * H

export function FleetMap({ vehicles, pin, onPick, zones = true, selected, legend }) {
  return (
    <div className="imap">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="igrid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#ffffff08" /></pattern>
          <radialGradient id="iglow"><stop offset="0" stopColor="#FF7729" stopOpacity=".18" /><stop offset="1" stopColor="#FF7729" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#igrid)" />
        <path d="M-10 380 C 90 350 150 420 250 400 S 420 300 520 330 S 640 300 660 290" fill="none" stroke="#1E3A5F" strokeWidth="16" strokeLinecap="round" opacity=".7" />
        <path d="M60 -10 L 120 540 M 0 210 L 660 170 M 300 -10 L 330 540 M 470 -10 L 520 540 M 0 470 L 660 420" stroke="#243058" strokeWidth="3" fill="none" />
        {zones && ZONES.map((z) => { const [x, y] = px(z.lat, z.lng); const r = kmPx(z.radius); return (
          <g key={z.id}><circle cx={x} cy={y} r={r * 1.6} fill="url(#iglow)" /><circle cx={x} cy={y} r={r} fill="#FF772910" stroke="#FF7729" strokeOpacity=".6" strokeDasharray="6 5" />
            <text x={x} y={y - r - 8} textAnchor="middle" className="izl">{z.name} zone · {z.radius} (units to confirm)</text></g>) })}
        {vehicles.map((v) => { const [x, y] = px(v.lat, v.lng); const p = pin(v); return (
          <g key={v.id} className={'ipin' + (selected === v.id ? ' sel' : '') + (onPick ? ' click' : '')} transform={`translate(${x} ${y})`} onClick={() => onPick?.(v)} opacity={p.dim ? 0.35 : 1}>
            <title>{v.name}{p.title ? ' · ' + p.title : ''}</title>
            {p.pulse && <circle r="9" fill="none" stroke={p.color} className="ipulse" />}
            {p.cube ? <g><path d="M0 -9 L8 -4.5 L8 4.5 L0 9 L-8 4.5 L-8 -4.5Z" fill="#33415566" stroke="#8D97B5" strokeDasharray="3 2" /><path d="M-8 -4.5 L0 0 L8 -4.5 M0 0 V9" stroke="#8D97B5" strokeDasharray="3 2" fill="none" /></g>
              : <circle r={selected === v.id ? 8 : 6} fill={p.color} stroke="#070B18" strokeWidth="2" />}
            {selected === v.id && <circle r="12" fill="none" stroke="#fff" strokeOpacity=".7" />}
          </g>) })}
      </svg>
      {legend && <div className="ilegend">{legend.map(([c, t, cls]) => <span key={t}><i className={cls} style={{ background: c }} />{t}</span>)}</div>}
    </div>
  )
}

// ---------- line chart with hover ----------
export function LineChart({ data, height = 160, color = '#FF7729', fmt = (x) => x }) {
  const [hov, setHov] = useState(null)
  if (!data.length) return <div className="iempty sm">No data in this range</div>
  const w = 520, h = height, pad = 6
  const vs = data.map((d) => d.v), min = Math.min(...vs), max = Math.max(...vs), span = max - min || 1
  const X = (i) => pad + (i / (data.length - 1)) * (w - pad * 2), Y = (v) => h - pad - ((v - min) / span) * (h - pad * 2)
  const path = data.map((d, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(d.v).toFixed(1)).join(' ')
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1)); setHov(Math.max(0, Math.min(data.length - 1, i))) }
  const d = hov != null ? data[hov] : null
  return (
    <div className="iline">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" onMouseMove={move} onMouseLeave={() => setHov(null)}>
        <path d={path + ` L${X(data.length - 1)} ${h} L${X(0)} ${h}Z`} fill={color} opacity=".12" />
        <path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {d && <><line x1={X(hov)} x2={X(hov)} y1="0" y2={h} stroke="#ffffff40" vectorEffect="non-scaling-stroke" /><circle cx={X(hov)} cy={Y(d.v)} r="4" fill={color} /></>}
      </svg>
      <div className="iaxis"><span>{fmt(max)}</span><span>{fmt(min)}</span></div>
      {d && <div className="itip" style={{ left: `${(hov / (data.length - 1)) * 100}%` }}><b>{fmt(d.v)}</b>{new Date(d.t).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>}
    </div>
  )
}

// ---------- vehicle side panel (drill-down) ----------
export function VehiclePanel({ v, onClose, startKey = 'battery_level', extra }) {
  const [key, setKey] = useState(startKey)
  const [range, setRange] = useState('24h')
  const [loading, setLoading] = useState(true)
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 550); return () => clearTimeout(t) }, [v?.id, key, range])
  useEffect(() => { setKey(startKey) }, [v?.id, startKey])
  const data = useMemo(() => (v ? series(v, key, range) : []), [v, key, range])
  const alarms = v ? alarmsFor(v) : []
  return (
    <aside className={'ipanel' + (v ? ' open' : '')} aria-hidden={!v}>
      {v && <>
        <div className="iph">
          <div><b>{v.name}</b><span className="tag">{v.id} · {v.zone} zone · last seen {ago(v.lastSeenMin)}</span></div>
          <button aria-label="Close vehicle panel" onClick={onClose}>×</button>
        </div>
        {extra}
        <div className="iprow">
          <select value={key} onChange={(e) => setKey(e.target.value)} aria-label="Telemetry key">{KEYS.map((k) => <option key={k} value={k}>{KEY_LABEL[k]}</option>)}</select>
          <Seg value={range} options={[['24h', '24h'], ['7d', '7d']]} onChange={setRange} label="Range" />
        </div>
        {loading ? <div className="iskel"><i /><i /><i /></div>
          : v.noHistory ? <div className="iempty sm">No data in this range{v.lastData ? ` · no data since ${v.lastData}` : ''}</div>
          : <LineChart data={data} fmt={(x) => (Math.abs(x) > 1000 ? Math.round(x).toLocaleString() : Math.round(x * 10) / 10)} />}
        <div className="isub">Alarm timeline</div>
        {alarms.length ? <ol className="itimeline">{alarms.map((a) => <li key={a.id} className={'sev-' + a.sev.toLowerCase()}><b>{a.type}</b><span>{a.sev} · {ago(a.min)} · {a.status}</span></li>)}</ol>
          : <div className="iempty sm">No alarms for this vehicle in this range</div>}
      </>}
    </aside>
  )
}

export const batColor = (b) => (b == null ? '#475569' : b < 20 ? '#F04438' : b < 40 ? '#FFAB00' : '#00CA5A')
