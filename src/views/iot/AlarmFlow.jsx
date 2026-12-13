// Question 11: an isometric, step-by-step story of a low-battery alarm
// travelling from the rickshaw to a field tech.
import { useEffect, useRef, useState } from 'react'
import { Head } from './common.jsx'

const C30 = 0.866
const P = (x, y, z = 0) => [(x - y) * C30, (x + y) * 0.5 - z]
const pts = (a) => a.map((q) => q.join(',')).join(' ')

const PAL = {
  light: ['#E8EDF6', '#B9C3D8', '#8A96B2'],
  dark: ['#3A4866', '#25304A', '#18203A'],
  green: ['#7EE6AA', '#2FBF71', '#1B8A50'],
  orange: ['#FFC29E', '#FF7729', '#C15C23'],
  red: ['#FF9A90', '#F04438', '#B42318'],
  idle: ['#4A5A7D', '#34415F', '#263049'],
}
const EDGE = '#070B18'

function Box({ x = 0, y = 0, z = 0, w, d, h, col, dash }) {
  const a = x - w / 2, b = x + w / 2, c = y - d / 2, e = y + d / 2, t = z + h
  const s = { stroke: EDGE, strokeWidth: 1.4, strokeLinejoin: 'round', strokeDasharray: dash ? '4 3' : undefined }
  return <g>
    <polygon points={pts([P(a, e, z), P(b, e, z), P(b, e, t), P(a, e, t)])} fill={col[1]} {...s} />
    <polygon points={pts([P(b, c, z), P(b, e, z), P(b, e, t), P(b, c, t)])} fill={col[2]} {...s} />
    <polygon points={pts([P(a, c, t), P(b, c, t), P(b, e, t), P(a, e, t)])} fill={col[0]} {...s} />
  </g>
}

function Person({ x = 0, y = 0, shirt, on }) {
  const [px, py] = P(x, y)
  const c = on ? shirt : PAL.idle[1]
  return <g transform={`translate(${px} ${py})`}>
    <ellipse cx="0" cy="0" rx="15" ry="7.5" fill={on ? '#ffffff22' : '#ffffff10'} stroke={EDGE} strokeWidth="1.4" />
    <path d="M-9 -2 V-26 a9 9 0 0 1 18 0 V-2 Z" fill={c} stroke={EDGE} strokeWidth="1.4" />
    <circle cx="0" cy="-38" r="8.5" fill={on ? '#F2C9A0' : PAL.idle[0]} stroke={EDGE} strokeWidth="1.4" />
    <path d="M-8.5 -40 a8.5 8.5 0 0 1 17 0 Q0 -44 -8.5 -40Z" fill={on ? '#2B2140' : PAL.idle[2]} stroke={EDGE} strokeWidth="1.2" />
  </g>
}

const pal = (on, k) => (on ? PAL[k] : PAL.idle)

// ---------- the seven objects ----------
function Rickshaw({ on }) {
  return <g>
    <ellipse cx={P(-14, 16)[0]} cy={P(-14, 16)[1] + 2} rx="8" ry="5" fill="#0B1022" stroke={EDGE} />
    <ellipse cx={P(16, 16)[0]} cy={P(16, 16)[1] + 2} rx="8" ry="5" fill="#0B1022" stroke={EDGE} />
    <Box w={54} d={30} h={20} z={6} col={pal(on, 'green')} />
    <Box x={-18} w={12} d={30} h={18} z={26} col={pal(on, 'green')} />
    {[[-24, -14], [-24, 14], [24, -14], [24, 14]].map(([a, b]) => { const p1 = P(a, b, 26), p2 = P(a, b, 52); return <line key={a + '' + b} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={on ? '#B9C3D8' : PAL.idle[0]} strokeWidth="2" /> })}
    <Box w={56} d={36} h={4} z={52} col={pal(on, 'light')} />
    <Box x={8} w={16} d={12} h={10} z={26} col={pal(on, 'orange')} />
  </g>
}
function Tower({ on }) {
  const base = [[-12, -12], [12, -12], [12, 12], [-12, 12]]
  const top = P(0, 0, 112)
  return <g>
    <Box x={-30} y={-6} w={28} d={46} h={60} col={pal(on, 'dark')} />
    {on && [16, 28, 40, 52].map((z) => { const a = P(-30 - 6, 17, z), b = P(-30 + 8, 17, z); return <line key={z} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4DDC8C" strokeWidth="2" className="af-led" /> })}
    <Box x={8} y={8} w={30} d={30} h={6} col={pal(on, 'light')} />
    <g transform={`translate(${P(8, 8)[0]} ${P(8, 8)[1]})`}>
      {base.map(([a, b], i) => { const p = P(a, b, 6); return <line key={i} x1={p[0]} y1={p[1]} x2={top[0]} y2={top[1]} stroke={on ? '#B9C3D8' : PAL.idle[0]} strokeWidth="2" /> })}
      {[40, 70, 92].map((z) => { const k = 1 - z / 112; const q = base.map(([a, b]) => P(a * k, b * k, z)); return <polygon key={z} points={pts(q)} fill="none" stroke={on ? '#8A96B2' : PAL.idle[1]} strokeWidth="1.5" /> })}
      <circle cx={top[0]} cy={top[1]} r="4" fill={on ? '#FF7729' : PAL.idle[0]} stroke={EDGE} />
      {on && [0, 1].map((i) => <circle key={i} cx={top[0]} cy={top[1]} r="10" fill="none" stroke="#7EE6AA" strokeWidth="2" className="af-wave" style={{ animationDelay: i * 0.8 + 's' }} />)}
    </g>
  </g>
}
function Engine({ on }) {
  const c = P(0, 0, 40)
  return <g>
    <Box w={66} d={66} h={40} col={pal(on, 'light')} />
    <Box x={-10} y={34} w={30} d={2} h={22} z={9} col={on ? ['#0B1022', '#0B1022', '#0B1022'] : PAL.idle} />
    <g transform={`translate(${c[0]} ${c[1]}) scale(1 .5)`}>
      <g className={on ? 'af-spin' : ''}>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x="-4" y="-25" width="8" height="10" rx="1.5" transform={`rotate(${i * 45})`} fill={on ? '#FF7729' : PAL.idle[2]} stroke={EDGE} strokeWidth="1.6" />)}
        <circle r="17" fill={on ? '#FF7729' : PAL.idle[2]} stroke={EDGE} strokeWidth="2" />
        <circle r="7" fill={on ? '#FFC29E' : PAL.idle[0]} stroke={EDGE} strokeWidth="2" />
      </g>
    </g>
  </g>
}
function Dedup({ on }) {
  return <g>
    <Box w={70} d={70} h={10} col={pal(on, 'light')} dash />
    <Box z={10} w={50} d={50} h={10} col={pal(on, 'light')} dash />
    <Box z={20} w={30} d={30} h={26} col={pal(on, 'orange')} dash />
  </g>
}
function Beacon({ on }) {
  const r = 15, z0 = 16, z1 = 48
  const [, b] = P(0, 0, z0), [, t] = P(0, 0, z1)
  const fill = on ? '#F04438' : PAL.idle[1]
  return <g>
    <Box w={46} d={46} h={16} col={pal(on, 'light')} />
    {on && [0, 1, 2].map((i) => <circle key={i} cx="0" cy={t} r="20" fill="none" stroke="#F04438" strokeWidth="2" className="af-wave" style={{ animationDelay: i * 0.5 + 's' }} />)}
    <path d={`M${-r} ${b} V${t} A${r} ${r / 2} 0 0 0 ${r} ${t} V${b} A${r} ${r / 2} 0 0 1 ${-r} ${b}Z`} fill={on ? '#B42318' : PAL.idle[2]} stroke={EDGE} strokeWidth="1.4" />
    <path d={`M${-r} ${t} A${r} ${r} 0 0 1 ${r} ${t} A${r} ${r / 2} 0 0 1 ${-r} ${t}Z`} fill={fill} stroke={EDGE} strokeWidth="1.4" className={on ? 'af-blink' : ''} />
    <ellipse cx="-5" cy={t - 8} rx="3" ry="5" fill="#fff" opacity={on ? 0.6 : 0.15} />
  </g>
}
function Admin({ on }) {
  return <g>
    <Person x={-34} y={-8} shirt="#A78BFA" on={on} />
    <Box w={64} d={36} h={22} col={pal(on, 'light')} />
    <Box x={-14} w={4} d={32} h={24} z={22} col={pal(on, 'dark')} />
    {on && (() => { const p = P(-16, 0, 36); return <circle cx={p[0]} cy={p[1]} r="4" fill="#F04438" className="af-blink" /> })()}
    <Box x={12} y={4} w={16} d={10} h={2} z={22} col={pal(on, 'dark')} />
  </g>
}
function Tech({ on }) {
  return <g>
    <Box x={22} y={-14} w={20} d={14} h={26} col={pal(on, 'orange')} dash />
    <Box x={22} y={-14} w={8} d={6} h={4} z={26} col={pal(on, 'dark')} dash />
    <Person x={-6} y={6} shirt="#FF7729" on={on} />
  </g>
}

const STEPS = [
  { name: 'Device', obj: Rickshaw, at: [120, 250], tag: 'Signal', title: 'Rickshaw #110 reports 15%',
    text: ['Rickshaw #110 is out on a shift. The tracker on its battery pack sends a reading every minute.', 'Right now the pack reads 15%. Nothing has happened yet: it is just one more reading.'],
    changed: ['Battery 15% reported'], call: ['battery 15%', 'red'] },
  { name: 'Ingest', obj: Tower, at: [330, 185], tag: 'Data', title: 'The platform receives it',
    text: ['The reading travels over the mobile network to the BloomGo platform.', 'The platform receives it and stores it with the rest of this pack’s history.'],
    changed: ['Reading stored'], call: ['telemetry stored', ''] },
  { name: 'Rule engine', obj: Engine, at: [545, 255], tag: 'Rule', title: 'The rule matches',
    text: ['Every new reading is checked against the alarm rules.', 'Battery under 20% for 10 minutes in a row is a match. A short dip on a hill does not count, so the rule waits the full 10 minutes.'],
    changed: ['Under 20% for 10 min'], call: ['15% < 20% · 10 min', 'orange'] },
  { name: 'Dedup', obj: Dedup, at: [705, 395], tag: 'Planned', planned: true, title: 'One alarm per shift',
    text: ['Before raising anything, the platform checks whether this pack already has a low-battery alarm this shift.', 'Only one goes out per shift, so nobody is flooded. This step is not confirmed yet, so it is marked as planned.'],
    changed: ['No earlier alarm this shift'], call: ['1 alarm per shift', 'plan'] },
  { name: 'Alarm', obj: Beacon, at: [520, 505], tag: 'Alert', title: 'A critical alarm is raised',
    text: ['A Critical: Low battery alarm is raised for Rickshaw #110.', 'It appears in the alarm feed with the rickshaw, the reading and the time.'],
    changed: ['Alarm raised: Critical'], call: ['CRITICAL · low battery', 'red'] },
  { name: 'Tenant Admin', obj: Admin, at: [320, 450], tag: 'Escalation', title: 'The garage admin is told',
    text: ['The garage’s admin sees the alarm on their dashboard.', 'If nobody acknowledges it within 30 minutes, it escalates.'],
    changed: ['Escalation timer started'], call: ['timer', 'orange'] },
  { name: 'Field tech', obj: Tech, at: [115, 520], tag: 'Planned', planned: true, title: 'A field tech swaps the pack',
    text: ['The nearest field tech is notified to bring a charged pack and swap it.', 'The channel (SMS or app push) is not chosen yet, so this step is marked as planned.'],
    changed: ['Field tech on the way'], call: ['swap pack for #110', 'plan'] },
]
const N = STEPS.length
const DWELL = 3400

function Label({ s, i, on, now }) {
  const [x, y] = s.at
  const w = s.name.length * 8.4 + 46
  return <g transform={`translate(${x} ${y + 40})`} className={'af-lbl' + (on ? ' on' : '') + (now ? ' now' : '')}>
    <rect x={-w / 2 + 3} y="-11" width={w} height="28" rx="14" fill={EDGE} />
    <rect x={-w / 2} y="-15" width={w} height="28" rx="14" />
    <circle cx={-w / 2 + 14} cy="-1" r="9" className="n" />
    <text x={-w / 2 + 14} y="3" textAnchor="middle" className="nt">{i + 1}</text>
    <text x={-w / 2 + 29} y="4" className="t">{s.name}</text>
  </g>
}

function Callout({ s, txt, tone }) {
  const [x, y] = s.at
  const w = txt.length * 7.4 + 24
  return <g transform={`translate(${x} ${y - 132})`} className={'af-call ' + tone}><g className="af-in">
    <rect x={-w / 2} y="-14" width={w} height="26" rx="7" />
    <path d="M-6 12 L0 19 L6 12" />
    <text y="3" textAnchor="middle">{txt}</text>
  </g></g>
}

const trim = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [[a[0] + dx / l * k, a[1] + dy / l * k], [b[0] - dx / l * k, b[1] - dy / l * k]] }

export default function AlarmFlow() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [prog, setProg] = useState(1)
  const [timer, setTimer] = useState(30 * 60)
  const raf = useRef(0)

  // packet travel into the current stage
  useEffect(() => {
    if (step === 0) { setProg(1); return }
    const t0 = performance.now()
    const tick = (t) => { const p = Math.min(1, (t - t0) / 1100); setProg(p); if (p < 1) raf.current = requestAnimationFrame(tick) }
    setProg(0); raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [step])
  // auto-advance
  useEffect(() => {
    if (!playing) return
    if (step >= N - 1) { setPlaying(false); return }
    const id = setTimeout(() => setStep((s) => s + 1), DWELL + (step === 5 ? 1200 : 0))
    return () => clearTimeout(id)
  }, [step, playing])
  // escalation countdown
  useEffect(() => { if (step < 5) { setTimer(30 * 60); return } const id = setInterval(() => setTimer((x) => Math.max(0, x - 7)), 60); return () => clearInterval(id) }, [step >= 5])
  // keys
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (e.key === 'ArrowRight') { setPlaying(false); setStep((s) => Math.min(N - 1, s + 1)) }
      else if (e.key === 'ArrowLeft') { setPlaying(false); setStep((s) => Math.max(0, s - 1)) }
      else if (e.key === 'r' || e.key === 'R') replay()
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])

  const go = (i) => { setPlaying(false); setStep(Math.max(0, Math.min(N - 1, i))) }
  const replay = () => { setStep(0); setPlaying(true) }
  const s = STEPS[step]
  const clock = `${String(Math.floor(timer / 60)).padStart(2, '0')}:${String(timer % 60).padStart(2, '0')}`
  const who = step >= 6 ? 'Field tech' : step >= 5 ? 'Garage admin' : step >= 1 ? 'Platform' : 'Nobody yet'
  const kpis = [
    ['Battery', '15%', 'bad'],
    ['Under 20% for', step >= 2 ? '10 min' : '–', step >= 2 ? 'warn' : ''],
    ['Alarm', step >= 4 ? 'Critical' : 'None yet', step >= 4 ? 'bad' : ''],
    ['Who knows', who, step >= 5 ? 'warn' : ''],
  ]
  const order = STEPS.map((x, i) => i).sort((a, b) => STEPS[a].at[1] - STEPS[b].at[1])
  let pk = null
  if (step > 0 && prog < 1) {
    const [a, b] = trim(STEPS[step - 1].at.map((v, j) => v - (j ? 30 : 0)), s.at.map((v, j) => v - (j ? 30 : 0)), 50)
    const e = prog < 0.5 ? 2 * prog * prog : 1 - (-2 * prog + 2) ** 2 / 2
    pk = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]
  }

  return <>
    <Head id={11}>
      <button className="btn sm" onClick={() => (step >= N - 1 ? replay() : setPlaying((p) => !p))}>{playing ? '❚❚ Pause' : step >= N - 1 ? '↺ Replay' : '▶ Play'}</button>
      <button className="pill" onClick={replay}>Restart</button>
    </Head>
    <div className="af">
      <div className="af-main">
        <div className="af-kpis">{kpis.map(([k, v, t]) => <div key={k} className={'af-kpi ' + t}><span>{k}</span><b>{v}</b></div>)}</div>
        <div className="af-scene">
          <svg viewBox="10 70 800 520" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Alarm flow, stage ${step + 1} of ${N}: ${s.name}`}>
            <defs>
              <pattern id="afgrid" width="69.28" height="40" patternUnits="userSpaceOnUse"><path d="M0 0 L69.28 40 M69.28 0 L0 40" stroke="#ffffff0c" strokeWidth="1" fill="none" /></pattern>
              <radialGradient id="afglow"><stop offset="0" stopColor="#FF7729" stopOpacity=".28" /><stop offset="1" stopColor="#FF7729" stopOpacity="0" /></radialGradient>
              <marker id="afh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#4A5A7D" /></marker>
              <marker id="afh-on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#FFB485" /></marker>
            </defs>
            <rect x="0" y="60" width="820" height="540" fill="url(#afgrid)" />
            {STEPS.slice(1).map((b, i) => {
              const done = i + 1 < step || (i + 1 === step && prog >= 1)
              const [a2, b2] = trim(STEPS[i].at.map((v, j) => v - (j ? 30 : 0)), b.at.map((v, j) => v - (j ? 30 : 0)), 50)
              return <g key={b.name}>
                <line x1={a2[0]} y1={a2[1]} x2={b2[0]} y2={b2[1]} stroke={done ? '#FF7729' : '#4A5A7D'} strokeWidth={done ? 2.5 : 2} strokeDasharray={done ? undefined : '5 6'} markerEnd={`url(#afh${done ? '-on' : ''})`} />
                {done && <line x1={a2[0]} y1={a2[1]} x2={b2[0]} y2={b2[1]} stroke="#FFD9C2" strokeWidth="3" strokeDasharray="3 22" className="af-flow" />}
              </g>
            })}
            {order.map((i) => {
              const S = STEPS[i], O = S.obj, on = i <= step
              return <g key={S.name} transform={`translate(${S.at[0]} ${S.at[1]})`} className={'af-obj' + (i === step ? ' now' : '')} onClick={() => go(i)}>
                {i === step && <ellipse cx="0" cy="0" rx="110" ry="58" fill="url(#afglow)" />}
                <ellipse cx="0" cy="4" rx="50" ry="25" fill="#00000055" />
                <g className="af-pop"><O on={on} /></g>
              </g>
            })}
            {STEPS.map((S, i) => <Label key={S.name} s={S} i={i} on={i <= step} now={i === step} />)}
            {STEPS.map((S, i) => (i < step || (i === step && prog >= 1)) && <Callout key={S.name} s={S} tone={S.call[1]} txt={S.call[0] === 'timer' ? `escalates in ${clock}` : S.call[0]} />)}
            {pk && <g transform={`translate(${pk[0]} ${pk[1]})`} className="af-pk">
              <rect x="-11" y="-8" width="22" height="16" rx="2.5" fill={step >= 5 ? '#F04438' : '#FFF4EC'} stroke={EDGE} strokeWidth="1.6" />
              <path d="M-11 -8 L0 1 L11 -8" fill="none" stroke={EDGE} strokeWidth="1.6" />
            </g>}
          </svg>
        </div>
        <div className="af-legend">
          <span><i className="env" />reading or alarm in transit</span>
          <span><i className="dash" />planned, not confirmed yet</span>
          <span className="af-keys">← → step · R replay</span>
        </div>
        <ol className="af-steps" style={{ '--p': step / (N - 1) }}>
          {STEPS.map((S, i) => <li key={S.name} className={(i < step ? 'done' : '') + (i === step ? ' on' : '')}>
            <button onClick={() => go(i)} aria-label={`Stage ${i + 1}: ${S.name}`}><span>{i + 1}</span></button><em>{S.name}</em>
          </li>)}
        </ol>
      </div>
      <aside className="af-story" aria-live="polite">
        <div className="af-sh"><span>Stage {step + 1} / {N}</span><em className={'af-tag ' + (s.planned ? 'plan' : s.tag === 'Alert' ? 'bad' : '')}>{s.tag}</em></div>
        <h4>{s.title}</h4>
        {s.text.map((t) => <p key={t}>{t}</p>)}
        <div className="af-ch"><span>What changed</span>{s.changed.map((c) => <div key={c}><i>+</i>{c}</div>)}</div>
        {step === 5 && <div className="af-timer">Escalation in {clock}</div>}
        <div className="af-nav">
          <button className="pill" disabled={step === 0} onClick={() => go(step - 1)}>← Back</button>
          {step < N - 1 ? <button className="btn sm" onClick={() => go(step + 1)}>Next: {STEPS[step + 1].name} →</button>
            : <button className="btn sm" onClick={replay}>↺ Replay</button>}
        </div>
        <div className="af-note">Simulated scenario with sample data. Dedup per shift and the field-tech channel are not confirmed yet.</div>
      </aside>
    </div>
  </>
}
