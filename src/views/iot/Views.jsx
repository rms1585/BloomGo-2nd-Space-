import { useEffect, useMemo, useRef, useState } from 'react'
import { ago, FLEET, hourly, SAMPLE_ALARMS, SEVERITIES, SWAP_STAGES, weekly } from '../../viz/iot/data.js'
import { batColor, FleetMap, Head, Seg, StateSwitch, VehiclePanel } from './common.jsx'

const fmtN = (n) => n.toLocaleString('en-IN')

// 1. Online / offline / never reported
function Online({ open }) {
  const [state, setState] = useState('normal')
  const [filter, setFilter] = useState(null)
  const fleet = state === 'all' ? FLEET.map((v) => ({ ...v, status: 'online', lastSeenMin: v.lastSeenMin ?? 1 })) : FLEET
  const cnt = (s) => fleet.filter((v) => v.status === s).length
  const list = fleet.filter((v) => !filter || v.status === filter)
  const cards = [['online', 'Online', 'ok'], ['offline', 'Offline', 'warn'], ['never', 'Never reported', 'neutral']]
  return <>
    <Head id={1}><StateSwitch value={state} onChange={(s) => { setState(s); setFilter(null) }} options={[['normal', 'Live sample'], ['all', 'All online']]} /></Head>
    {state === 'all' && <div className="ibanner ok">All {fleet.length} devices are online.</div>}
    <div className="ikpis">
      {cards.map(([k, t, c]) => <button key={k} className={'ikpi ' + c + (filter === k ? ' on' : '')} onClick={() => setFilter(filter === k ? null : k)}><span>{t}</span><b>{cnt(k)}</b><em>{filter === k ? 'Filtered · click to clear' : 'Click to filter'}</em></button>)}
    </div>
    <div className="isplit">
      <FleetMap vehicles={list} onPick={open} pin={(v) => v.status === 'never' ? { cube: true, title: 'never reported' } : v.status === 'offline' ? { color: '#8D97B5', dim: true, title: 'offline' } : { color: '#00CA5A', title: 'online' }}
        legend={[['#00CA5A', 'Online'], ['#8D97B5', 'Offline (greyed)'], ['transparent', 'Never reported', 'dash']]} />
      <div className="ilist">
        <div className="ilh"><span>Device</span><span>Last seen</span></div>
        {list.slice().sort((a, b) => (b.lastSeenMin ?? 1e9) - (a.lastSeenMin ?? 1e9)).map((v) => (
          <button key={v.id} onClick={() => open(v)} className="ilr"><span><i className={'dot ' + v.status} />{v.name}</span><span className={v.status !== 'online' ? 'mute' : ''}>{ago(v.lastSeenMin)}</span></button>))}
      </div>
    </div>
  </>
}

// 2. Geofence map
function Geofence({ open, sel }) {
  const [zones, setZones] = useState(true)
  const out = FLEET.filter((v) => v.geofence === 'Outside').length
  const shown = FLEET.filter((v) => v.status !== 'never')
  return <>
    <Head id={2}><Seg value={zones ? 'on' : 'off'} options={[['on', 'Zones on'], ['off', 'Zones off']]} onChange={(k) => setZones(k === 'on')} label="Zone outline" /></Head>
    <div className="istrip"><span><b>{FLEET.filter((v) => v.geofence === 'Inside').length}</b> inside zone</span><span className="bad"><b>{out}</b> outside zone</span><span className="mute"><b>{shown.filter((v) => !v.gps).length}</b> no GPS (last known position)</span><span className="mute"><b>{FLEET.length - shown.length}</b> never reported (not on the map)</span></div>
    <FleetMap vehicles={shown} zones={zones} onPick={open} selected={sel}
      pin={(v) => !v.gps ? { color: '#64748B', title: 'no GPS, last known position' } : v.geofence === 'Outside' ? { color: '#F04438', pulse: true, title: 'outside zone' } : { color: '#00CA5A', title: 'inside zone' }}
      legend={[['#00CA5A', 'Inside zone'], ['#F04438', 'Outside zone (pulsing)'], ['#64748B', 'No GPS: last known position']]} />
  </>
}

// 3. Low batteries: heat strip + swap stepper
function Batteries({ open }) {
  const [sort, setSort] = useState('low')
  const [pick, setPick] = useState(FLEET.find((v) => v.n === 103))
  const list = sort === 'low' ? FLEET.slice().sort((a, b) => (a.battery ?? 999) - (b.battery ?? 999)) : FLEET
  return <>
    <Head id={3}><Seg value={sort} options={[['low', 'Lowest first'], ['id', 'By vehicle']]} onChange={setSort} label="Sort" /></Head>
    <div className="istrip"><span className="bad"><b>{FLEET.filter((v) => v.battery != null && v.battery < 20).length}</b> below 20%</span><span className="amber"><b>{FLEET.filter((v) => v.battery >= 20 && v.battery < 40).length}</b> 20 to 40%</span><span className="mute"><b>{FLEET.filter((v) => v.battery == null).length}</b> no reading</span></div>
    <div className="iheat">
      {list.map((v) => (
        <button key={v.id} className={'ihc' + (pick?.id === v.id ? ' on' : '')} style={{ '--c': batColor(v.battery) }} onClick={() => setPick(v)} title={`${v.name}: ${v.battery == null ? 'no reading' : v.battery + '%'} · ${v.cycles ?? '?'} cycles`}>
          <i style={{ height: (v.battery ?? 100) + '%' }} /><b>{v.battery == null ? '–' : v.battery + '%'}</b><span>#{v.n}</span>
        </button>))}
    </div>
    <div className="ilegend inline"><span><i style={{ background: '#F04438' }} />Below 20%</span><span><i style={{ background: '#FFAB00' }} />20 to 40%</span><span><i style={{ background: '#00CA5A' }} />40% and up</span><span><i style={{ background: '#475569' }} />No reading</span></div>
    {pick && <div className="icard">
      <div className="icardh"><b>{pick.name}</b><span className="tag">Battery {pick.battery == null ? 'no reading' : pick.battery + '%'} · {pick.cycles == null ? 'cycles not reported' : pick.cycles + ' charge cycles'}</span><button className="ilink" onClick={() => open(pick)}>Open vehicle</button></div>
      {pick.swapStage == null ? <div className="iempty sm">{pick.battery == null ? 'No battery reading, so no swap is queued.' : 'Battery is healthy. No swap queued.'}</div> : (
        <ol className="isteps">{SWAP_STAGES.map((s, i) => <li key={s} className={i < pick.swapStage ? 'done' : i === pick.swapStage ? 'now' : ''}><span className="dot">{i < pick.swapStage ? '✓' : i + 1}</span><span className="sl">{s}</span></li>)}</ol>)}
    </div>}
  </>
}

// 4. Gauges
function Gauge({ label, value, max, warn, unit, minmax, hot, onClick }) {
  const a = Math.min(1, (value ?? 0) / max), r = 52
  const arc = (f) => { const t = Math.PI * (1 - f); return [60 + r * Math.cos(t), 64 - r * Math.sin(t)] }
  const [x, y] = arc(a), [wx, wy] = arc(warn / max)
  return (
    <button className={'igauge' + (hot ? ' hot' : '')} onClick={onClick} title={`24h min ${minmax[0]} · max ${minmax[1]} ${unit}`}>
      <svg viewBox="0 0 120 74"><path d="M8 64 A52 52 0 0 1 112 64" stroke="#1E2847" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d={`M8 64 A52 52 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} stroke={hot ? '#F04438' : '#FF7729'} strokeWidth="10" fill="none" strokeLinecap="round" />
        <circle cx={wx} cy={wy} r="3" fill="#FFAB00" /></svg>
      <b>{value ?? '–'}<small>{unit}</small></b><span>{label}</span>
      <em className="ihover">24h min {minmax[0]} · max {minmax[1]}</em>
      {hot && <i className="ialarm">Alarm</i>}
    </button>
  )
}
function Gauges({ open }) {
  const live = FLEET.filter((v) => v.motorTemp != null)
  const [pick, setPick] = useState(live.find((v) => v.n === 106))
  const T = { motor: 85, engine: 80, power: 3000, current: 60 }
  const out = (v) => v.motorTemp > T.motor || v.engineTemp > T.engine || v.power > T.power || v.current > T.current
  const mm = (k) => { const s = live.map((v) => v[k]); return [Math.min(...s), Math.max(...s)] }
  return <>
    <Head id={4} />
    <div className="ibanner warn">Threshold values are placeholders until they are set (motor 85 °C, engine 80 °C, power 3,000, current 60). Power and current units are to be confirmed.</div>
    <div className="isub">Selected: {pick.name} · hover a gauge for the 24h min and max, click to open history</div>
    <div className="igauges">
      <Gauge label="Motor temp" unit="°C" value={pick.motorTemp} max={120} warn={T.motor} minmax={[pick.motorTemp - 14, pick.motorTemp + 3]} hot={pick.motorTemp > T.motor} onClick={() => open(pick, 'motor_temp')} />
      <Gauge label="Engine temp" unit="°C" value={pick.engineTemp} max={120} warn={T.engine} minmax={[pick.engineTemp - 12, pick.engineTemp + 2]} hot={pick.engineTemp > T.engine} onClick={() => open(pick, 'engine_temp')} />
      <Gauge label="Power" unit="" value={pick.power} max={4000} warn={T.power} minmax={[Math.round(pick.power * 0.6), Math.round(pick.power * 1.05)]} hot={pick.power > T.power} onClick={() => open(pick, 'power_consumption')} />
      <Gauge label="Current" unit="" value={pick.current} max={80} warn={T.current} minmax={[Math.round(pick.current * 0.5), Math.round(pick.current * 1.1)]} hot={pick.current > T.current} onClick={() => open(pick, 'current')} />
    </div>
    <div className="isub">Fleet (outliers highlighted) · fleet range motor {mm('motorTemp').join('–')} °C</div>
    <div className="ivgrid">
      {live.slice().sort((a, b) => out(b) - out(a) || b.motorTemp - a.motorTemp).map((v) => (
        <button key={v.id} className={'ivc' + (out(v) ? ' hot' : '') + (pick.id === v.id ? ' on' : '')} onClick={() => setPick(v)}>
          <b>#{v.n}</b><span>{v.motorTemp}°C · {v.engineTemp}°C</span><span>{fmtN(v.power)} · {v.current}</span>{out(v) && <i className="ialarm">Alarm</i>}
        </button>))}
    </div>
  </>
}

// 5. Alarm feed
function Alarms({ open }) {
  const [state, setState] = useState('sample')
  const [sev, setSev] = useState('')
  const [acked, setAcked] = useState({})
  const many = useMemo(() => Array.from({ length: 4 }, (_, k) => SAMPLE_ALARMS.map((a) => ({ ...a, id: a.id + k, min: a.min + k * 37 }))).flat(), [])
  const all = state === 'none' ? [] : state === 'many' ? many : SAMPLE_ALARMS
  const list = all.filter((a) => !sev || a.sev === sev).map((a) => ({ ...a, status: acked[a.id] ? 'acknowledged' : a.status }))
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, all.filter((a) => a.sev === s && a.status !== 'cleared').length]))
  const row = (a) => (
    <li key={a.id} className={'ial sev-' + a.sev.toLowerCase()}>
      <span className="isev">{a.sev}</span>
      <button className="ialb" onClick={() => open(a.dev)}><b>{a.type}</b><span>{a.dev.name} · {ago(a.min)}</span></button>
      <span className={'ist ' + a.status}>{a.status}</span>
      {a.status === 'active' ? <button className="pill sm" onClick={() => setAcked((x) => ({ ...x, [a.id]: true }))}>Acknowledge</button> : <span className="pill sm ghosty">{a.status === 'cleared' ? 'Cleared' : 'Acked'}</span>}
    </li>)
  return <>
    <Head id={5}><StateSwitch value={state} onChange={setState} options={[['sample', 'Simulated alarms'], ['none', 'No alarms (today’s real data)'], ['many', 'Many alarms (grouped)']]} /></Head>
    <div className="ibanner warn">No alarms were raised in the last 30 days, so alarm rules are needed first. The alarms below are simulated.</div>
    {all.length > 0 && <div className="isevs">
      <button className={!sev ? 'on' : ''} onClick={() => setSev('')}>All <b>{all.length}</b></button>
      {SEVERITIES.map((s) => <button key={s} className={'sev-' + s.toLowerCase() + (sev === s ? ' on' : '')} onClick={() => setSev(sev === s ? '' : s)}>{s} <b>{counts[s]}</b></button>)}
    </div>}
    {!all.length ? <div className="iempty big"><b>All clear</b>No active alarms right now.</div>
      : state === 'many' ? SEVERITIES.filter((s) => list.some((a) => a.sev === s)).map((s) => (
        <details key={s} className="igroup" open={s === 'Critical'}><summary><span className={'isev sev-' + s.toLowerCase()}>{s}</span>{list.filter((a) => a.sev === s).length} alarms</summary><ol className="ialist">{list.filter((a) => a.sev === s).map(row)}</ol></details>))
      : <ol className="ialist">{list.map(row)}</ol>}
  </>
}

// 6. Trend cards
function Spark({ data, labels }) {
  const [h, setH] = useState(null); const max = Math.max(...data, 1)
  return <div className="ispark" onMouseLeave={() => setH(null)}>
    {data.map((d, i) => <i key={i} style={{ height: (d / max) * 100 + '%' }} className={h === i ? 'on' : ''} onMouseEnter={() => setH(i)} />)}
    {h != null && <em style={{ left: ((h + 0.5) / data.length) * 100 + '%' }}>{labels[h]}: {fmtN(data[h])}</em>}
  </div>
}
function Trends() {
  const [range, setRange] = useState('today')
  const [state, setState] = useState('data')
  const M = [['distance', 'Distance today', 'km (to confirm)'], ['fare', 'Fare / earnings today', '৳ (currency to confirm)'], ['passengers', 'Passengers today', 'count']]
  const hrs = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00')
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('en-GB', { weekday: 'short' }))
  return <>
    <Head id={6}><Seg value={range} options={[['today', 'Today'], ['7d', '7 days']]} onChange={setRange} label="Range" /><StateSwitch value={state} onChange={setState} options={[['data', 'With data'], ['none', 'No data today']]} /></Head>
    <div className="itrends">
      {M.map(([k, t, u]) => {
        const today = hourly(k).reduce((a, b) => a + b, 0), yest = hourly(k, 1).reduce((a, b) => a + b, 0), d = today - yest
        const wk = weekly(k)
        return <div key={k} className="itrend">
          <span>{t}</span>
          {state === 'none' ? <><b>–</b><em className="mute">Last updated 23 Nov, 18:40</em></> : <>
            <b>{fmtN(range === 'today' ? today : wk.reduce((a, b) => a + b, 0))} <small>{u}</small></b>
            {range === 'today' ? <em className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? '+' : '−'}{fmtN(Math.abs(d))} vs yesterday</em> : <em className="mute">Last 7 days</em>}
            <Spark data={range === 'today' ? hourly(k) : wk} labels={range === 'today' ? hrs : days} />
            <small className="mute">Hover the bars for the {range === 'today' ? 'hourly' : 'daily'} breakdown</small>
          </>}
        </div>
      })}
    </div>
  </>
}

// 7. Idle bars
function Idle({ open }) {
  const [min, setMin] = useState(60)
  const [state, setState] = useState('data')
  const list = state === 'none' ? [] : FLEET.filter((v) => v.idleMin >= min).sort((a, b) => b.idleMin - a.idleMin)
  const max = Math.max(...FLEET.map((v) => v.idleMin))
  return <>
    <Head id={7}><StateSwitch value={state} onChange={setState} options={[['data', 'Live sample'], ['none', 'Nothing idle']]} /></Head>
    <label className="irange">Minimum idle time <b>{min} min</b><input type="range" min="0" max="180" step="10" value={min} onChange={(e) => setMin(+e.target.value)} /></label>
    {!list.length ? <div className="iempty big"><b>Nothing idle</b>No vehicle has been idle for {min} minutes or more.</div> : (
      <ol className="ibars">{list.map((v, i) => (
        <li key={v.id}><button onClick={() => open(v)}><span className="ir">{i + 1}</span><span className="in">{v.name}</span><span className="ibar"><i style={{ width: (v.idleMin / max) * 100 + '%' }} /></span><b>{v.idleMin} min</b><span className="mute">{v.avgSpeed} km/h avg</span></button></li>))}</ol>)}
  </>
}

// 8. Charge-cycle histogram + top 10
function EndOfLife({ open }) {
  const rep = FLEET.filter((v) => v.cycles != null)
  const buckets = [[0, 300], [300, 600], [600, 900], [900, 1200], [1200, 1500]]
  const [b, setB] = useState(null)
  const max = Math.max(...buckets.map(([a, z]) => rep.filter((v) => v.cycles >= a && v.cycles < z).length))
  const list = rep.filter((v) => !b || (v.cycles >= b[0] && v.cycles < b[1])).sort((x, y) => y.cycles - x.cycles).slice(0, 10)
  return <>
    <Head id={8} />
    <div className="ibanner warn">Only {rep.length} of {FLEET.length} devices report charge cycles. Rated pack life is assumed at 1,500 cycles for this demo.</div>
    <div className="isplit">
      <div className="ihist">
        {buckets.map((bk) => { const n = rep.filter((v) => v.cycles >= bk[0] && v.cycles < bk[1]).length; const on = b && b[0] === bk[0]; return (
          <button key={bk[0]} className={(on ? 'on ' : '') + (bk[0] >= 1200 ? 'bad' : bk[0] >= 900 ? 'amber' : '')} onClick={() => setB(on ? null : bk)}><b>{n}</b><i style={{ height: (n / max) * 100 + '%' }} /><span>{bk[0]}–{bk[1]}</span></button>) })}
        <div className="ihx">Charge cycles per pack · click a bucket to filter</div>
      </div>
      <div className="ilist">
        <div className="ilh"><span>Top {list.length} worst packs{b ? ` (${b[0]}–${b[1]})` : ''}</span><span>Cycles · battery</span></div>
        {list.map((v) => <button key={v.id} className="ilr" onClick={() => open(v, 'charge_cycles')}><span>{v.name}</span><span><b className={v.cycles >= 1200 ? 'badt' : ''}>{fmtN(v.cycles)}</b> · {v.battery == null ? '–' : v.battery + '%'}</span></button>)}
      </div>
    </div>
  </>
}

// 9. Data health
function Health() {
  const [state, setState] = useState('data')
  const [pick, setPick] = useState(null)
  const fleet = state === 'healthy' ? FLEET.map((v) => ({ ...v, lastSeenMin: 2, missing: [], dup: [], status: 'online' })) : FLEET
  const st = (v) => v.lastSeenMin == null ? 'never' : v.lastSeenMin > 1440 ? 'stale' : v.missing.length || v.dup.length ? 'gaps' : 'ok'
  const c = (s) => fleet.filter((v) => st(v) === s).length
  return <>
    <Head id={9}><StateSwitch value={state} onChange={(s) => { setState(s); setPick(null) }} options={[['data', 'Live sample'], ['healthy', 'All healthy']]} /></Head>
    {c('ok') === fleet.length ? <div className="ibanner ok">All {fleet.length} devices reported in the last 24 hours with every key present.</div> : (
      <div className="istrip"><span className="good"><b>{c('ok')}</b> healthy</span><span className="amber"><b>{c('gaps')}</b> missing or duplicate keys</span><span className="amber"><b>{c('stale')}</b> stale over 24h</span><span className="mute"><b>{c('never')}</b> never reported</span></div>)}
    <div className="isplit">
      <div className="ilist tall">
        <div className="ilh"><span>Device</span><span>Last seen · keys</span></div>
        {fleet.map((v) => <button key={v.id} className={'ilr' + (pick?.id === v.id ? ' on' : '')} onClick={() => setPick(v)}>
          <span><i className={'dot h-' + st(v)} />{v.name}</span>
          <span className={st(v) === 'ok' ? '' : st(v) === 'never' ? 'mute' : 'amt'}>{ago(v.lastSeenMin)}{v.missing.length ? ` · ${v.missing.length} missing` : ''}{v.dup.length ? ' · dup' : ''}</span></button>)}
      </div>
      <div className="icard">
        {!pick ? <div className="iempty sm">Click a device to see its missing and duplicate keys.</div> : <>
          <div className="icardh"><b>{pick.name}</b><span className="tag">Last seen {ago(pick.lastSeenMin)}</span></div>
          <div className="isub">Missing keys</div>
          {pick.missing.length ? <div className="ikeys">{pick.missing.map((k) => <code key={k} className="miss">{k}</code>)}</div> : <div className="mute">None</div>}
          <div className="isub">Duplicate keys</div>
          {pick.dup.length ? <><div className="ikeys">{pick.dup.map((k) => <code key={k} className="dupk">{k}</code>)}</div><p className="mute">Both keys carry the battery reading, so charts may double count it.</p></> : <div className="mute">None</div>}
        </>}
      </div>
    </div>
  </>
}

// 10. Drill-down
function Drill({ open, sel }) {
  return <>
    <Head id={10} />
    <div className="isub">Click any vehicle to open its panel with 24h or 7d charts and an alarm timeline.</div>
    <div className="isplit">
      <FleetMap vehicles={FLEET} onPick={open} selected={sel} pin={(v) => ({ color: v.status === 'online' ? '#FF7729' : v.status === 'offline' ? '#8D97B5' : '#475569', title: v.status })} />
      <div className="ilist tall">
        <div className="ilh"><span>Vehicle</span><span>Battery · last seen</span></div>
        {FLEET.map((v) => <button key={v.id} className={'ilr' + (sel === v.id ? ' on' : '')} onClick={() => open(v)}><span>{v.name}</span><span>{v.battery == null ? '–' : v.battery + '%'} · {ago(v.lastSeenMin)}</span></button>)}
      </div>
    </div>
  </>
}

// 11. Isometric alarm flow
const FLOW = [
  ['Device', 'Rickshaw #110 reports battery 15%', ''],
  ['Ingest', 'Telemetry received and stored', ''],
  ['Rule engine', 'Battery under 20% for 10 min', ''],
  ['Dedup', '1 alarm per shift', 'planned'],
  ['Alarm', 'Critical: Low battery raised', ''],
  ['Tenant Admin', 'Escalates after 30 min unacknowledged', ''],
  ['Field tech', 'Notified to swap the pack (channel planned)', 'planned'],
]
function Flow() {
  const [step, setStep] = useState(-1)
  const [all, setAll] = useState(false)
  const [timer, setTimer] = useState(30 * 60)
  const t = useRef(null)
  const play = () => { setAll(false); setStep(0); setTimer(30 * 60) }
  useEffect(() => {
    if (all || step < 0 || step >= FLOW.length - 1) return
    t.current = setTimeout(() => setStep((s) => s + 1), step === 4 ? 2600 : 1100)
    return () => clearTimeout(t.current)
  }, [step, all])
  useEffect(() => { if (step !== 5 || all) return; const id = setInterval(() => setTimer((x) => Math.max(0, x - 37)), 50); return () => clearInterval(id) }, [step, all])
  const reached = (i) => all || i <= step
  return <>
    <Head id={11}><button className="btn sm" onClick={play}>{step < 0 ? '▶ Play' : '↺ Replay'}</button><button className="pill" onClick={() => { setAll(true); setStep(FLOW.length - 1) }}>Show all</button></Head>
    <div className="ibanner warn">Simulated scenario: Rickshaw #110 has sent no data since 23 Nov. Dedup per shift and the field-tech notification channel are unconfirmed, so they are labelled as planned.</div>
    <div className="iflowwrap">
      <div className="iflow">
        {FLOW.map(([name, desc, tag], i) => (
          <div key={name} className={'iblk' + (reached(i) ? ' on' : '') + (i === step && !all ? ' now' : '')}>
            <div className="icube"><i className="top" /><i className="l" /><i className="r" /><span>{i + 1}</span></div>
            {i < FLOW.length - 1 && <span className={'iarrow' + (reached(i + 1) ? ' on' : '')} />}
            <div className="icard2">
              <b>{name}</b>
              <span>{desc}</span>
              {tag && <em className="iplan">{tag}</em>}
              {name === 'Tenant Admin' && reached(i) && !all && <span className="itimer">Escalation in {String(Math.floor(timer / 60)).padStart(2, '0')}:{String(timer % 60).padStart(2, '0')}</span>}
            </div>
          </div>))}
      </div>
      <div className="isub center">{step < 0 && !all ? 'Press Play to send the alarm through each stage, or Show all to light every stage.' : all || step >= FLOW.length - 1 ? 'The alarm reached the field tech in 7 stages.' : `Stage ${step + 1} of ${FLOW.length}: ${FLOW[step][0]}`}</div>
    </div>
  </>
}

const VIEWS = { 1: Online, 2: Geofence, 3: Batteries, 4: Gauges, 5: Alarms, 6: Trends, 7: Idle, 8: EndOfLife, 9: Health, 10: Drill, 11: Flow }

export default function IotView({ id }) {
  const [veh, setVeh] = useState(null)
  const [key, setKey] = useState('battery_level')
  useEffect(() => { setVeh(null) }, [id])
  const open = (v, k = 'battery_level') => { setVeh(v); setKey(k) }
  const V = VIEWS[id]
  const extra = veh && id === 2 ? <div className="ipx">Geofence: <b className={veh.geofence === 'Outside' ? 'badt' : ''}>{veh.geofence ?? 'unknown'}</b> · {veh.gps ? `${veh.lat.toFixed(4)}, ${veh.lng.toFixed(4)}` : 'No GPS · last known position'}</div> : null
  return (
    <div className="iot">
      <div className="iscroll"><V open={open} sel={veh?.id} /></div>
      <VehiclePanel v={veh} startKey={key} onClose={() => setVeh(null)} extra={extra} />
    </div>
  )
}
