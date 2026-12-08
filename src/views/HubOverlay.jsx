import { useState } from 'react'

const pct = (a, b) => (b ? Math.max(0, Math.min(100, (a / b) * 100)) : 0)
const n = (v) => Math.round(v).toLocaleString('en-IN')

const Ico = {
  pack: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="16" height="12" rx="2" /><path d="M21 11v4M7 11v4M11 11v4M15 11v4M8 4h6" /></svg>,
  swap: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3" /></svg>,
  sale: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>,
  hub: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10l9-6 9 6v10H3z" /><path d="M8 20v-6h8v6" /></svg>,
  track: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="10" r="3" /><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>,
}

const STATUS = { free: ['Available', 'neutral'], arriving: ['Arriving', 'info'], swapping: ['Swapping', 'warn'], leaving: ['Leaving', 'ok'] }

export function HubKpis({ s, spec }) {
  const cards = [
    { ic: Ico.pack, label: 'Packs ready', v: n(s.ready), d: `/ ${n(s.capacity)}`, sub: `${n(s.charging)} charging · ${spec.hub.code}` },
    { ic: Ico.swap, label: 'Swaps today', v: n(s.swaps), d: `+${n(s.swaps - (spec.startSwaps || 0))}`, sub: `avg ${s.avgSwapMin ? s.avgSwapMin.toFixed(1) : '–'} min per swap` },
    { ic: Ico.sale, label: 'Packs sold today', v: n(s.sold), d: `+${n(s.sold - (spec.startSold || 0))}`, sub: `since ${fmt(spec.startMinutes)} · ${spec.hub.code}` },
  ]
  return <div className="hk">{cards.map((c) => (
    <div className="hcard" key={c.label}>
      <span className="hic">{c.ic}</span>
      <div><div className="hl">{c.label}</div><div className="hv">{c.v} <span className={c.d.startsWith('+') ? 'hup' : 'hof'}>{c.d}</span></div><div className="hs">{c.sub}</div></div>
    </div>))}
  </div>
}

const fmt = (m) => `${String(Math.floor((m ?? 0) / 60) % 24).padStart(2, '0')}:${String(Math.floor((m ?? 0) % 60)).padStart(2, '0')}`

export function HubPanel({ s, spec, onClose }) {
  const busy = s.busy
  return (
    <aside className="hpanel">
      <div className="hph">
        <span className="hic big">{Ico.hub}</span>
        <div style={{ flex: 1 }}><div className="eyebrow">Hub · {spec.hub.code}</div><h3>{spec.hub.name}</h3><div className="hs">{spec.hub.area}</div></div>
        <button className="hx" onClick={onClose} aria-label="Close hub details">×</button>
      </div>
      <div className="hrow"><span className="st ok">Operational</span><span className="hs">{busy} of 3 bays busy · {s.waiting} waiting · {s.trucks.length ? '1 truck on site' : 'no trucks'}</span></div>
      <div className="hgrid">
        <div className="hmini"><div className="hs">Packs ready</div><b>{n(s.ready)}</b><span className="hs"> / {n(s.capacity)}</span><i className="bar"><em style={{ width: pct(s.ready, s.capacity) + '%' }} /></i></div>
        <div className="hmini"><div className="hs">Swap bays</div><b>{busy}</b><span className="hs"> / 3 busy</span><i className="bar ok"><em style={{ width: pct(busy, 3) + '%' }} /></i></div>
        <div className="hmini"><div className="hs">Rickshaws on site</div><b>{s.onSite}</b><span className="hs"> now</span></div>
        <div className="hmini"><div className="hs">Restocks today</div><b>{s.deliveries}</b><span className="hs"> trucks</span></div>
      </div>
      <div className="hsec"><b>Inventory</b><span className="hs">count</span></div>
      <div className="hinv">
        {s.inv.map((x) => { const low = x.count < x.threshold; return (
          <div className="hii" key={x.name}><span className="hic sm">{Ico.pack}</span><span className="nm">{x.name}</span><b className="num">{n(x.count)}</b><span className={'st ' + (low ? 'warn' : 'ok')}>{low ? 'Low stock' : 'In stock'}</span></div>
        ) })}
      </div>
      <div className="hsec"><b>Charging</b><span className="hs">{n(s.charging)} packs</span></div>
      <div className="hrow"><span className="hs">Rack A · Rack B</span><i className="bar ok" style={{ flex: 1 }}><em style={{ width: pct(s.ready, s.ready + s.charging) + '%' }} /></i><span className="hs">{Math.round(pct(s.ready, s.ready + s.charging))}% full</span></div>
    </aside>
  )
}

export function HubTracking({ s }) {
  const t = s.track
  if (!t) return <div className="htrack"><div className="hsec"><b>Battery tracking</b></div><p className="hs">Waiting for the first rickshaw.</p></div>
  const cur = t.steps.findIndex((x) => !x.done)
  return (
    <div className="htrack">
      <div className="hsec"><span className="ttl"><span className="hic sm">{Ico.track}</span><b>Battery tracking</b></span><span className="hs">{t.pack} · Bay {t.bay}</span></div>
      <div className="tbody">
        <ol className="steps3">
          {t.steps.map((x, i) => <li key={i} className={x.done ? 'done' : i === cur ? 'now' : ''}><span className="dot">{x.done ? Ico.check : i + 1}</span><span className="sl">{x.label}</span><span className="hs">{x.at || '–'}</span></li>)}
        </ol>
        <div className="tcard">
          <div className="hs">{t.kind === 'swap' ? 'Swap' : 'New pack sale'}</div>
          <b>#{t.pack}</b>
          <div className="hs">To: {t.plate}</div>
          <span className={'st ' + (cur === -1 ? 'ok' : 'warn')}>{cur === -1 ? 'On the road' : t.steps[cur].label}</span>
          {t.kind === 'swap' && <div className="hs">Returned: {t.old}</div>}
        </div>
      </div>
    </div>
  )
}

export function HubBays({ s }) {
  const [tab, setTab] = useState('bays')
  return (
    <div className="hbays">
      <div className="htabs">
        <button className={tab === 'bays' ? 'on' : ''} onClick={() => setTab('bays')}>Bays <span>{s.busy}/3</span></button>
        <button className={tab === 'trucks' ? 'on' : ''} onClick={() => setTab('trucks')}>Trucks <span>{s.trucks.length}</span></button>
      </div>
      {tab === 'bays' ? s.bays.map((b) => { const [lab, cls] = STATUS[b.status]; return (
        <div className="hbr" key={b.n}><div><b>Bay {b.n}</b></div><span className="pl">{b.plate || 'No rickshaw'}</span><span className={'st ' + cls}>{b.status === 'swapping' && b.kind === 'sale' ? 'Selling' : lab}</span><i className="bar sm"><em style={{ width: b.progress * 100 + '%' }} /></i></div>
      ) }) : (s.trucks.length ? s.trucks.map((t) => (
        <div className="hbr" key={t.id}><div><b>{t.id}</b></div><span className="pl">{t.packs} packs</span><span className={'st ' + (t.status === 'Unloading' ? 'warn' : 'info')}>{t.status}</span></div>
      )) : <p className="hs" style={{ margin: '8px 0' }}>No trucks on site. Next restock is scheduled.</p>)}
    </div>
  )
}
