import { useEffect, useRef, useState } from 'react'
import { Filter, KindIcon, List, Plus, Search } from '../components/Icons.jsx'
import { MenuButton } from '../components/Sidebar.jsx'
import { askJSON, isOff } from '../lib/ai.js'
import { fallbackArt, KINDS, PLACEHOLDER, SCHEMA, SHARED, uid, when } from '../lib/artifacts.js'
import { cellVal } from '../lib/sheet.js'
import { useStore } from '../lib/store.jsx'
import Thumb from './artifacts/Thumb.jsx'
import { DataView, DocView, SheetView, SlidesView } from './artifacts/Viewers.jsx'

function Maker({ kind, setKind, onClose, onCreated }) {
  const { mutate, toast } = useStore()
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const ta = useRef(null)
  useEffect(() => { ta.current?.focus() }, [])

  async function submit(e) {
    e.preventDefault(); const t = q.trim(); if (!t) { ta.current?.focus(); return }
    setBusy(true)
    let data
    try { data = await askJSON(`Create a ${KINDS[kind].replace(/s$/, '')} artifact for this request: "${t}". JSON shape: ${SCHEMA[kind]}`) }
    catch (err) { data = fallbackArt(kind, t); toast(isOff(err) ? 'Demo mode: made a starter template' : 'AI error, made a starter template') }
    const a = { id: uid(), kind, title: data.title || t.slice(0, 50), updated: Date.now(), data }
    mutate((d) => { d.arts.push(a) })
    setBusy(false); onCreated(a.id)
  }

  return (
    <div className="dlg on" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit}>
        <h3>New artifact</h3>
        <div className="kpick">
          {Object.entries(KINDS).map(([k, v]) => (
            <button type="button" key={k} className={`t-${k}` + (k === kind ? ' on' : '')} onClick={() => setKind(k)}><KindIcon kind={k} />{v.replace(/s$/, '')}</button>
          ))}
        </div>
        <textarea ref={ta} value={q} onChange={(e) => setQ(e.target.value)} placeholder={'Describe it. ' + PLACEHOLDER[kind]} />
        <div className="drow"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create'}</button></div>
      </form>
    </div>
  )
}

function Viewer({ a, onBack }) {
  const { mutate, toast } = useStore()
  const [editing, setEditing] = useState(false)
  const [rev, setRev] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (fn) => mutate((d) => { const x = d.arts.find((y) => y.id === a.id); fn(x.data, x); x.updated = Date.now() })
  const copy = () => {
    const t = a.kind === 'doc' ? a.data.markdown : [a.data.columns, ...a.data.rows.map((r) => r.map((c, j) => cellVal(a.data, r, j)))].map((r) => r.join(',')).join('\n')
    navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Copy blocked by the browser'))
  }

  async function revise(e) {
    e.preventDefault(); const q = rev.trim(); if (!q) return
    setBusy(true)
    try {
      const nd = await askJSON(`Here is a ${a.kind} artifact as JSON: ${JSON.stringify({ title: a.title, ...a.data })}\n\nApply this change: "${q}". Return the full updated artifact in the same JSON shape: ${SCHEMA[a.kind]}`)
      update((data, x) => { x.data = nd; if (nd.title) x.title = nd.title })
      setRev(''); toast('Updated')
    } catch (err) { toast(isOff(err) ? 'AI is off in this view, so edits need to be made by hand' : 'Update failed, try again') }
    setBusy(false)
  }

  return (
    <div className="viewer on">
      <div className="top" style={{ borderBottomColor: 'var(--line)' }}>
        <button className="backbtn" onClick={onBack} aria-label="Back to Artifacts" title="Back to Artifacts"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
        <h2 style={{ flex: 1 }}>{a.title}</h2>
        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {a.kind === 'doc' && <>
            <button className="pill" onClick={() => setEditing((v) => !v)}>{editing ? 'Done' : 'Edit'}</button>
            <button className="pill" onClick={copy}>Copy</button>
          </>}
          {a.kind === 'sheet' && <>
            <button className="pill" onClick={() => update((d) => { d.rows.push(d.columns.map(() => '')) })}>+ Row</button>
            <button className="pill" onClick={() => update((d) => { d.columns.push('New'); d.rows.forEach((r) => r.push('')) })}>+ Column</button>
            <button className="pill" onClick={copy}>Copy as CSV</button>
          </>}
        </span>
      </div>
      <div className="vbody">
        {a.kind === 'doc' && <DocView a={a} editing={editing} onSave={(m) => { update((d) => { d.markdown = m }); toast('Saved') }} />}
        {a.kind === 'slides' && <SlidesView a={a} />}
        {a.kind === 'sheet' && <SheetView a={a} update={update} />}
        {a.kind === 'data' && <DataView a={a} />}
      </div>
      <form className="revise" onSubmit={revise}>
        <input value={rev} onChange={(e) => setRev(e.target.value)} placeholder="Ask BloomGo AI to change this…" />
        <button className="btn" disabled={busy}>{busy ? 'Updating…' : 'Update'}</button>
      </form>
    </div>
  )
}

export default function Artifacts({ active, onMenu }) {
  const { db } = useStore()
  const [openId, setOpenId] = useState(null)
  const [owner, setOwner] = useState('all')
  const [ftype, setFtype] = useState('')
  const [view, setView] = useState(() => { try { return localStorage.getItem('bloomgo.view') || 'grid' } catch { return 'grid' } })
  const [searchOn, setSearchOn] = useState(false)
  const [q, setQ] = useState('')
  const [menuOn, setMenuOn] = useState(false)
  const [maker, setMaker] = useState(null) // kind or null
  const qRef = useRef(null)

  useEffect(() => {
    const close = (e) => { if (!e.target.closest('.fmenu') && !e.target.closest('[data-filter]')) setMenuOn(false) }
    const esc = (e) => { if (e.key === 'Escape') { setMenuOn(false); setMaker(null) } }
    document.addEventListener('click', close); addEventListener('keydown', esc)
    return () => { document.removeEventListener('click', close); removeEventListener('keydown', esc) }
  }, [])
  useEffect(() => { if (searchOn) qRef.current?.focus() }, [searchOn])

  const open = db.arts.find((a) => a.id === openId)
  const query = q.trim().toLowerCase()
  const list = db.arts
    .filter((a) => (owner === 'all' || (owner === 'shared') === SHARED.has(a.id)) && (!ftype || a.kind === ftype) && (!query || a.title.toLowerCase().includes(query)))
    .sort((a, b) => b.updated - a.updated)

  const toggleView = () => { const v = view === 'grid' ? 'list' : 'grid'; setView(v); try { localStorage.setItem('bloomgo.view', v) } catch { /* ignore */ } }

  return (
    <section className={'view view-arts' + (active ? ' on' : '')}>
      {open ? <Viewer key={open.id} a={open} onBack={() => setOpenId(null)} /> : (
        <div className="viewer on">
          <div className="scrollv"><div className="wrap">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 18 }}><MenuButton onClick={onMenu} /><h1 style={{ fontSize: 'clamp(28px,4vw,38px)' }}>Artifacts</h1></div>
            <div className="lhead">
              <div className="ltabs">
                {[['all', 'All'], ['yours', 'Yours'], ['shared', 'Shared with you']].map(([k, v]) => <button key={k} className={owner === k ? 'on' : ''} onClick={() => setOwner(k)}>{v}</button>)}
              </div>
              <div className="icons" style={{ position: 'relative' }}>
                <button className={'ib' + (searchOn ? ' on' : '')} aria-label="Search" onClick={() => { setSearchOn((s) => !s); if (searchOn) setQ('') }}><Search /></button>
                <button className={'ib' + (ftype ? ' on' : '')} aria-label="Filter by type" data-filter onClick={() => setMenuOn((m) => !m)}><Filter /></button>
                <button className={'ib' + (view === 'list' ? ' on' : '')} aria-label="Switch grid or list view" onClick={toggleView}><List /></button>
                <button className="ib" aria-label="New artifact" onClick={() => setMaker('doc')}><Plus /></button>
                <div className={'fmenu' + (menuOn ? ' on' : '')}>
                  {[['', 'All types'], ...Object.entries(KINDS)].map(([k, v]) => <button key={k} className={ftype === k ? 'on' : ''} onClick={() => { setFtype(k); setMenuOn(false) }}>{v}</button>)}
                </div>
              </div>
            </div>
            <div className={'lsearch' + (searchOn ? ' on' : '')}><input ref={qRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artifacts" /></div>
            <div className="newh">Make something new</div>
            <div className="tiles">
              {Object.entries(KINDS).map(([k, v]) => <button key={k} className={`tile t-${k}`} onClick={() => setMaker(k)}><div className="tb"><KindIcon kind={k} className="ic" /></div>{v}</button>)}
            </div>
            <div className={'grid' + (view === 'list' ? ' list' : '')}>
              {list.length ? list.map((a) => (
                <button key={a.id} className={`card t-${a.kind}`} onClick={() => setOpenId(a.id)}>
                  <div className="thumb"><Thumb a={a} /></div>
                  <span className="lic tb"><KindIcon kind={a.kind} /></span>
                  <div className="ct"><b>{a.title}</b><span className="tag">{KINDS[a.kind]} · {SHARED.has(a.id) ? 'BloomGo team · ' : ''}{when(a.updated)}</span></div>
                </button>
              )) : <div className="empty" style={{ gridColumn: '1/-1' }}>{query || ftype ? 'Nothing matches. Try another search or type.' : owner === 'yours' ? 'You have not made anything yet. Pick a type above to start.' : 'Nothing here yet.'}</div>}
            </div>
          </div></div>
        </div>
      )}
      {maker && <Maker kind={maker} setKind={setMaker} onClose={() => setMaker(null)} onCreated={(id) => { setMaker(null); setOpenId(id) }} />}
    </section>
  )
}
