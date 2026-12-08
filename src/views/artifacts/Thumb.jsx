import { cellVal, fmt } from '../../lib/sheet.js'

export default function Thumb({ a }) {
  const d = a.data || {}
  let inner
  if (a.kind === 'doc') {
    const txt = (d.markdown || '').split('\n').filter((l) => l.trim() && !/^#/.test(l) && !/^\|/.test(l)).slice(0, 3).join(' ').replace(/[*`]/g, '')
    inner = <><h4>{a.title}</h4><div>{txt.slice(0, 170)}</div><div className="ln" style={{ width: '80%' }} /><div className="ln" style={{ width: '65%' }} /></>
  } else if (a.kind === 'slides') {
    inner = <div className="ms">{d.slides?.[0]?.title || a.title}<span style={{ font: "400 10px 'Hind Siliguri'", opacity: 0.85, marginTop: 4 }}>{(d.slides || []).length} slides</span></div>
  } else if (a.kind === 'sheet') {
    const rows = [d.columns || []].concat((d.rows || []).slice(0, 6))
    inner = <table><tbody>{rows.map((r, i) => <tr key={i}>{r.slice(0, 4).map((c, j) => <td key={j} style={i ? undefined : { fontWeight: 600 }}>{i ? fmt(cellVal(d, r, j)) : c}</td>)}</tr>)}</tbody></table>
  } else {
    const v = d.charts?.[0]?.series?.[0]?.values || [1, 2, 3]; const mx = Math.max(...v, 1)
    inner = <><h4>{a.title}</h4><div style={{ color: '#6b6a66' }}>{d.kpis?.[0]?.label || ''} <b style={{ color: '#1b1c1f' }}>{d.kpis?.[0]?.value || ''}</b></div>
      <div className="bars">{v.map((x, i) => <i key={i} style={{ height: Math.max(4, (x / mx) * 100) + '%' }} />)}</div></>
  }
  return <><div className="paper back" /><div className="paper">{inner}</div></>
}
