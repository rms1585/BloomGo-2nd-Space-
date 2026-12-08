import { useEffect, useRef, useState } from 'react'
import { Dots, Filter, KindIcon, List, Plus, Search } from '../components/Icons.jsx'
import { MenuButton } from '../components/Sidebar.jsx'
import { askJSON, isOff } from '../lib/ai.js'
import { fallbackArt, KINDS, PLACEHOLDER, SCHEMA, SHARED, uid, when } from '../lib/artifacts.js'
import { cellVal } from '../lib/sheet.js'
import { useStore } from '../lib/store.jsx'
import Thumb from './artifacts/Thumb.jsx'
import { DataView, DocView, SheetView, SlidesView } from './artifacts/Viewers.jsx'

const BackArrow = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
const one = (k) => KINDS[k].replace(/s$/, '')
const NAME = { doc: 'doc', slides: 'slide deck', sheet: 'sheet', data: 'data view' }

// Two-panel studio: instructions on the left, the generated Doc / Slides / Sheet / Data on the right.
// Used both for new artifacts (a = null, start with a kind) and for existing ones.
function Studio({ a, startKind, onBack, onCreated }) {
  const { mutate, toast } = useStore()
  const [kind, setKind] = useState(a?.kind || startKind || 'doc')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const ta = useRef(null)
  const logRef = useRef(null)
  useEffect(() => { ta.current?.focus() }, [])
  const log = a?.log || []
  useEffect(() => { logRef.current?.scrollTo(0, 1e6) }, [log.length, busy])

  const update = (fn) => mutate((d) => { const x = d.arts.find((y) => y.id === a.id); fn(x.data, x); x.updated = Date.now() })
  const copy = () => {
    const t = a.kind === 'doc' ? a.data.markdown : [a.data.columns, ...a.data.rows.map((r) => r.map((c, j) => cellVal(a.data, r, j)))].map((r) => r.join(',')).join('\n')
    navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Copy blocked by the browser'))
  }

  async function submit(e) {
    e?.preventDefault(); const t = q.trim(); if (!t) { ta.current?.focus(); return }
    setBusy(true)
    if (!a) {
      let data, note
      try { data = await askJSON(`Create a ${one(kind)} artifact for this request: "${t}". JSON shape: ${SCHEMA[kind]}`); note = `Created this ${NAME[kind]}.` }
      catch (err) { data = fallbackArt(kind, t); note = isOff(err) ? 'Demo mode: made a starter template.' : 'AI error, made a starter template.' }
      const id = uid()
      mutate((d) => { d.arts.push({ id, kind, title: data.title || t.slice(0, 50), updated: Date.now(), data, log: [{ role: 'user', text: t }, { role: 'ai', text: note }] }) })
      setQ(''); setBusy(false); onCreated(id); return
    }
    let note
    try {
      const nd = await askJSON(`Here is a ${a.kind} artifact as JSON: ${JSON.stringify({ title: a.title, ...a.data })}\n\nApply this change: "${t}". Return the full updated artifact in the same JSON shape: ${SCHEMA[a.kind]}`)
      update((data, x) => { x.data = nd; if (nd.title) x.title = nd.title }); note = 'Updated.'
    } catch (err) { note = isOff(err) ? 'AI is off in this view, so changes need to be made by hand.' : 'Update failed, try again.' }
    mutate((d) => { const x = d.arts.find((y) => y.id === a.id); x.log = [...(x.log || []), { role: 'user', text: t }, { role: 'ai', text: note }] })
    setQ(''); setBusy(false)
  }

  return (
    <div className="studio">
      <div className="vleft">
        <div className="shead">
          <button className="backbtn" onClick={onBack} aria-label="Back to Artifacts" title="Back to Artifacts"><BackArrow /></button>
          <h2>{a ? a.title : 'New ' + NAME[kind]}</h2>
        </div>
        <div className="tag" style={{ fontSize: 14 }}>{a ? `Tell Selise AI what to change in this ${NAME[a.kind]}.` : 'Pick a type and describe what you need. Selise AI builds it on the right.'}</div>
        {!a && (
          <div className="kpick">
            {Object.keys(KINDS).map((k) => (
              <button type="button" key={k} className={`t-${k}` + (k === kind ? ' on' : '')} onClick={() => setKind(k)}><KindIcon kind={k} />{one(k)}</button>
            ))}
          </div>
        )}
        <div className="vmid" ref={logRef}>
          {log.length > 0 && <ol className="slog">{log.map((m, i) => <li key={i} className={m.role}>{m.text}</li>)}</ol>}
          {busy && <div className="slog-busy"><Dots /> {a ? 'Updating…' : 'Building…'}</div>}
        </div>
        <form className="vbottom" onSubmit={submit}>
          <textarea ref={ta} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Instructions"
            placeholder={a ? 'e.g. Add a section on charging safety' : 'Describe it. ' + PLACEHOLDER[kind]}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit() }} />
          <button className="btn" disabled={busy}>{busy ? (a ? 'Updating…' : 'Creating…') : a ? 'Update' : 'Create ' + NAME[kind]}</button>
        </form>
      </div>
      <div className={`spanel t-${a?.kind || kind}`}>
        {a ? <>
          <div className="stools">
            <span className="st-kind"><KindIcon kind={a.kind} />{one(a.kind)} · {when(a.updated)}</span>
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
        </> : (
          <div className="sempty">
            <div className="tb"><KindIcon kind={kind} className="ic" /></div>
            <b>Your {NAME[kind]} will appear here</b>
            <span className="tag">Describe it on the left and press Create.</span>
          </div>
        )}
        {busy && <div className="sbusy"><Dots /> {a ? 'Updating…' : 'Building your ' + NAME[kind] + '…'}</div>}
      </div>
    </div>
  )
}

export default function Artifacts({ active, onMenu, openId, setOpenId }) {
  const { db } = useStore()
  const [owner, setOwner] = useState('all')
  const [ftype, setFtype] = useState('')
  const [view, setView] = useState(() => { try { return localStorage.getItem('bloomgo.view') || 'grid' } catch { return 'grid' } })
  const [searchOn, setSearchOn] = useState(false)
  const [q, setQ] = useState('')
  const [menuOn, setMenuOn] = useState(false)
  const [maker, setMaker] = useState(null) // kind being created in the studio, or null
  const qRef = useRef(null)

  useEffect(() => {
    const close = (e) => { if (!e.target.closest('.fmenu') && !e.target.closest('[data-filter]')) setMenuOn(false) }
    const esc = (e) => { if (e.key === 'Escape') setMenuOn(false) }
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
      {open ? <Studio key={open.id} a={open} onBack={() => setOpenId(null)} />
        : maker ? <Studio key={'new-' + maker} startKind={maker} onBack={() => setMaker(null)} onCreated={(id) => { setMaker(null); setOpenId(id) }} />
        : (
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
              {Object.entries(KINDS).map(([k, v]) => <button key={k} className={`tile t-${k}`} onClick={() => setMaker(k)}><div className="tb"><KindIcon kind={k} className="ic" /><span className="tl">{v}</span></div></button>)}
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
    </section>
  )
}
