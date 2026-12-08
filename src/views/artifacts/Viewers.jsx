import { useEffect, useRef, useState } from 'react'
import { md, htmlToMd } from '../../lib/markdown.js'
import { cellVal, fmt } from '../../lib/sheet.js'
import Chart, { PAL } from './Chart.jsx'

export function DocView({ a, editing, onSave }) {
  const ref = useRef(null)
  const wasEditing = useRef(false)
  useEffect(() => {
    if (wasEditing.current && !editing && ref.current) onSave(htmlToMd(ref.current))
    wasEditing.current = editing
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps
  return <article ref={ref} className="page md" contentEditable={editing} suppressContentEditableWarning
    dangerouslySetInnerHTML={{ __html: md(a.data.markdown) }} />
}

function Slide({ s, i, n, deck }) {
  const foot = <div className="foot"><span>BloomGo · {deck}</span><span>{i + 1}/{n}</span></div>
  const ul = s.bullets ? <ul>{s.bullets.map((x, k) => <li key={k}>{x}</li>)}</ul> : null
  if (s.layout === 'title') return <div className="slide title"><h3>{s.title}</h3><div className="sub2">{s.subtitle || ''}</div>{foot}</div>
  if (s.layout === 'stat') return <div className="slide stat"><div className="sub2">{s.title}</div><div className="big">{s.stat || ''}</div><div className="sub2">{s.statLabel || ''}</div>{foot}</div>
  if (s.layout === 'split') return <div className="slide split"><div><h3>{s.title}</h3>{ul}</div><div className="side2">{s.aside || ''}</div>{foot}</div>
  return <div className="slide"><h3>{s.title}</h3>{ul}<div className="sub2" style={{ marginTop: '2cqi' }}>{s.subtitle || ''}</div>{foot}</div>
}

export function SlidesView({ a }) {
  const slides = a.data.slides || []; const n = slides.length
  const [idx, setIdx] = useState(0)
  const deck = useRef(null)
  const to = (i) => { const k = Math.max(0, Math.min(n - 1, i)); setIdx(k); deck.current?.children[k]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }) }
  return <>
    <div className="deck" ref={deck} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') to(idx + 1); if (e.key === 'ArrowLeft') to(idx - 1) }}
      onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth + 24)))}>
      {slides.map((s, i) => <Slide key={i} s={s} i={i} n={n} deck={a.title} />)}
    </div>
    <div className="dnav"><button className="ghost" onClick={() => to(idx - 1)}>← Previous</button><span className="tag">{idx + 1} / {n}</span><button className="ghost" onClick={() => to(idx + 1)}>Next →</button></div>
  </>
}

function Cell({ d, r, c, onCommit }) {
  const raw = d.rows[r][c]
  const v = cellVal(d, d.rows[r], c)
  const [focus, setFocus] = useState(false)
  const [val, setVal] = useState('')
  const isNum = typeof v === 'number' || String(raw).startsWith('=')
  return <td className={isNum ? 'num' : ''}>
    <input value={focus ? val : fmt(v ?? '')}
      onFocus={() => { setVal(raw ?? ''); setFocus(true) }}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => { setFocus(false); const t = String(val).trim(); const num = Number(t.replace(/,/g, '')); onCommit(r, c, t === '' ? '' : (!t.startsWith('=') && !isNaN(num) ? num : t)) }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
  </td>
}

export function SheetView({ a, update }) {
  const d = a.data
  const L = (i) => String.fromCharCode(65 + i)
  return <>
    <div className="scroll"><table className="sheet"><tbody>
      <tr><th />{d.columns.map((_, j) => <th key={j}>{L(j)}</th>)}</tr>
      <tr><th>1</th>{d.columns.map((c, j) => <td key={j}><input defaultValue={c} onBlur={(e) => update((x) => { x.columns[j] = e.target.value })} /></td>)}</tr>
      {d.rows.map((_, i) => <tr key={i}><th>{i + 2}</th>{d.columns.map((__, j) => <Cell key={j} d={d} r={i} c={j} onCommit={(r, c, v) => update((x) => { x.rows[r][c] = v })} />)}</tr>)}
    </tbody></table></div>
    <p className="tag" style={{ marginTop: 10 }}>Click a cell to edit. Formulas like =SUM(D2:D6) or =D2*E2 work.</p>
  </>
}

export function DataView({ a }) {
  const d = a.data
  const tableMd = d.table ? ['|' + d.table.columns.join('|') + '|', '|' + d.table.columns.map(() => '---').join('|') + '|', ...d.table.rows.map((r) => '|' + r.join('|') + '|')].join('\n') : ''
  return <div style={{ maxWidth: 1000, margin: '0 auto' }}>
    <p style={{ fontSize: 18, margin: 0 }}>{d.summary || ''}</p>
    <div className="kpis">{(d.kpis || []).map((k, i) => <div key={i} className="kpi"><div className="tag">{k.label}</div><div className="v">{k.value}</div><div className={'d ' + (String(k.delta).trim().startsWith('-') ? 'down' : 'up')}>{k.delta}</div></div>)}</div>
    {(d.charts || []).map((c, i) => <div key={i} className="chart">
      <h3 style={{ fontSize: 16, marginBottom: 6 }}>{c.title}</h3>
      <div className="leg">{c.series.map((s, j) => <span key={j}><i style={{ background: PAL[j % 4] }} />{s.name}</span>)}</div>
      <Chart c={c} />
    </div>)}
    {d.table && <div className="chart md" dangerouslySetInnerHTML={{ __html: md(tableMd) }} />}
  </div>
}
