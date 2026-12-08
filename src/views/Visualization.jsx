import { useEffect, useRef, useState } from 'react'
import { Dots } from '../components/Icons.jsx'
import { MenuButton } from '../components/Sidebar.jsx'
import { askJSON, isOff } from '../lib/ai.js'
import { useStore } from '../lib/store.jsx'
import { demoSpec, PLACES } from '../viz/data.js'
import { MapEngine } from '../viz/engine.js'
import { demoHubSpec, HUB_PRESETS, HUB_SCHEMA, wantsMap } from '../viz/hub/data.js'
import { HubEngine } from '../viz/hub/scene.js'
import { HubBays, HubKpis, HubPanel, HubTracking } from './HubOverlay.jsx'
import IotView from './iot/Views.jsx'
import { matchQuestion, QUESTIONS } from '../viz/iot/questions.js'

const mmss = (t) => { const s = Math.floor(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

async function saveBlob(blob, filename) {
  // Inside a Claude Artifact, use its download capability; otherwise a normal browser download.
  if (window.claude?.use) {
    try { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename, data: blob }); return } } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(blob); const a = document.createElement('a')
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

const MAP_PROMPT = (q) => `Design an animated map story for this request: "${q}".
Places you may use (exact spelling): ${Object.keys(PLACES).join(', ')}.
JSON shape: {"mode":"map","title":string (short),"metric":string (what the counter counts, e.g. "Batteries sold"),"hubs":string[] (1 to 4 places acting as factory or warehouse),"scenes":[{"caption":string (one sentence narrating this step),"duration":number seconds 4 to 7,"highlight":string[] places,"flows":[{"from":place,"to":place,"count":number of batteries,"kind":"supply"|"sale"|"swap"|"service"}]}]}
Use 4 to 6 scenes that tell the story in order, 3 to 10 flows per scene, realistic illustrative counts. "supply" is stock moving to hubs; "sale" is batteries sold to garages or drivers; "swap" is a battery swap; "service" is a battery returning for repair or warranty.`

const HUB_PROMPT = (q) => `Design a live 3D scene of one BloomGo battery hub for this request: "${q}". Rickshaws arrive at 3 swap bays to swap a battery or buy a new pack; trucks restock the hub.
JSON shape: ${HUB_SCHEMA}
Use realistic illustrative numbers for a Bangladeshi easy-bike battery hub.`

export default function Visualization({ active, onMenu }) {
  const { toast } = useStore()
  const cvRef = useRef(null), mapRef = useRef(null), hubBox = useRef(null), hubRef = useRef(null)
  const scrubRef = useRef(null), clockRef = useRef(null), recRef = useRef(null), sceneRef = useRef(0)
  const [mode, setMode] = useState('hub')
  const [prompt, setPrompt] = useState(HUB_PRESETS[0])
  const [spec, setSpec] = useState(null)
  const [hubSpec, setHubSpec] = useState(() => demoHubSpec(''))
  const [stats, setStats] = useState(null)
  const [feed, setFeed] = useState([])
  const [scene, setScene] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [wide, setWide] = useState(false)
  const [feedOpen, setFeedOpen] = useState(false)
  const [iotId, setIotId] = useState(1)
  const [note, setNote] = useState('Figures are sample data until the BloomGo app is connected.')

  // map engine
  useEffect(() => {
    const eng = new MapEngine(cvRef.current, {
      onFrame: (T, DUR, si) => {
        if (scrubRef.current) scrubRef.current.value = Math.round((T / DUR) * 1000)
        if (clockRef.current) clockRef.current.textContent = `${mmss(T)} / ${mmss(DUR)}`
        if (si !== sceneRef.current) { sceneRef.current = si; setScene(si) }
      },
      onEnd: () => { recRef.current?.stop() },
    })
    mapRef.current = eng
    const s = demoSpec(''); eng.load(s); setSpec(s)
    return () => eng.destroy()
  }, [])

  // hub engine
  useEffect(() => {
    const eng = new HubEngine(hubBox.current, {
      onStats: setStats,
      onEvent: (e) => setFeed((f) => [e, ...f].slice(0, 40)),
    })
    hubRef.current = eng; eng.load(hubSpec)
    return () => eng.destroy()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = mapRef.current, h = hubRef.current
    if (m) { m.active = active && mode === 'map'; if (m.active) m.fit() }
    if (h) { h.active = active && mode === 'hub'; if (h.active) h.fit() }
  }, [active, mode, wide])

  const loadMap = (s) => { mapRef.current.load(s); setSpec({ ...s }); setPlaying(true); sceneRef.current = -1; setMode('map') }
  const loadHub = (s) => { setFeed([]); hubRef.current.load(s); hubRef.current.playing = true; setHubSpec(s); setPlaying(true); setMode('hub') }

  async function visualize(q = prompt) {
    q = q.trim(); if (!q) return
    const iq = matchQuestion(q)
    if (iq) { setIotId(iq); setMode('iot'); setNote('Fleet figures are sample data until live telemetry is connected.'); return }
    const map = wantsMap(q)
    setBusy(true)
    try {
      const s = await askJSON(map ? MAP_PROMPT(q) : HUB_PROMPT(q))
      if (map) { if (!s.scenes?.length) throw Object.assign(new Error('bad shape'), { code: 'shape' }); loadMap(s) }
      else { if (!s.hub?.name) throw Object.assign(new Error('bad shape'), { code: 'shape' }); const d = demoHubSpec(q); loadHub({ ...d, ...s, hub: { ...d.hub, ...s.hub }, stock: { ...d.stock, ...s.stock }, inventory: s.inventory?.length ? s.inventory : d.inventory }) }
      setNote('Figures are illustrative until the BloomGo app is connected.')
    } catch (e) {
      if (map) loadMap(demoSpec(q)); else loadHub(demoHubSpec(q))
      setNote(isOff(e) ? 'Demo mode: showing a built-in scene because the AI is off.' : 'The AI could not build this one, so a built-in scene is showing. Try again.')
    }
    setBusy(false)
  }

  const eng = () => (mode === 'hub' ? hubRef.current : mapRef.current)
  const togglePlay = () => { const e = eng(); e.playing = !e.playing; setPlaying(e.playing) }
  const restart = () => { if (mode === 'hub') { setFeed([]); hubRef.current.reset(); hubRef.current.playing = true } else { mapRef.current.seek(0); mapRef.current.playing = true } setPlaying(true) }
  const setSpd = (v) => { setSpeed(v); hubRef.current.speed = v }

  function record() {
    const cv = mode === 'hub' ? hubRef.current.canvas : cvRef.current
    if (!window.MediaRecorder || !cv.captureStream) { toast('This browser cannot record video'); return }
    if (recRef.current) return
    const chunks = []
    const r = new MediaRecorder(cv.captureStream(30), { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' })
    r.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data)
    r.onstop = async () => {
      recRef.current = null; setRecording(false)
      try { await saveBlob(new Blob(chunks, { type: 'video/webm' }), `bloomgo-${mode}.webm`); toast('Video ready') } catch { toast('Save was cancelled') }
    }
    recRef.current = r; setRecording(true)
    if (mode === 'map') { const e = mapRef.current; e.seek(0); e.playing = true; e.stopAtEnd = true }
    else { hubRef.current.playing = true; setTimeout(() => recRef.current === r && r.stop(), 20000) }
    setPlaying(true); r.start()
  }


  return (
    <section className={'view view-viz' + (active ? ' on' : '') + (wide ? ' wide' : '')}>
      <div className="vleft">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MenuButton onClick={onMenu} /><h2>Visualization</h2></div>
        <div className="tag" style={{ fontSize: 14 }}>Describe what you want to see. Selise AI builds a live 3D hub scene, or an animated map when you ask about places.</div>
        <div className="vmid">
          {mode === 'map' ? <>
            <div className="sub" style={{ paddingLeft: 0 }}>Scenes</div>
            <ol className="steps">
              {(spec?.scenes || []).map((sc, i) => <li key={i} className={i === scene ? 'on' : ''} onClick={() => mapRef.current.seek(mapRef.current.SPEC.scenes[i].start + 0.01)}>{sc.caption}</li>)}
            </ol>
          </> : null}
          <p className="tag" style={{ marginTop: 14 }}>{note}</p>
        </div>
        <div className="vbottom">
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Describe a scene, e.g. the evening swap rush at Mirpur" aria-label="Visualization prompt"
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) visualize() }} />
          <button className="btn" disabled={busy} onClick={() => visualize()}>Visualize</button>
        </div>
      </div>
      <div className={'stage ' + mode}>
        <canvas ref={cvRef} style={{ display: mode === 'map' ? 'block' : 'none' }} />
        <div className="hub3d" ref={hubBox} style={{ display: mode === 'hub' ? 'block' : 'none' }}>
          {mode === 'hub' && stats && <>
            <HubKpis s={stats} spec={hubSpec} />
            <div className="vtools">
              <button aria-label="Zoom in" onClick={() => hubRef.current.zoom(1.2)}>+</button>
              <button aria-label="Zoom out" onClick={() => hubRef.current.zoom(1 / 1.2)}>−</button>
              <button aria-label="Rotate left" onClick={() => hubRef.current.rotate(-30)}>↺</button>
              <button aria-label="Rotate right" onClick={() => hubRef.current.rotate(30)}>↻</button>
              <button aria-label="Reset view" onClick={() => hubRef.current.resetView()}>⌂</button>
              <button aria-label="Hub details" className="only-narrow" onClick={() => setPanelOpen((o) => !o)}>ⓘ</button>
            </div>
            <div className={'hright' + (panelOpen ? ' open' : '')}>
              <HubPanel s={stats} spec={hubSpec} onClose={() => setPanelOpen(false)} />
              <HubBays s={stats} />
            </div>
            <div className="hbottom"><HubTracking s={stats} /></div>
          </>}
          <aside className={'feeddrawer' + (feedOpen ? ' open' : '')} aria-label="Live activity" aria-hidden={!feedOpen}>
            <div className="fdh"><b>Live activity</b><span className="tag">{feed.length} {feed.length === 1 ? 'event' : 'events'}</span><button aria-label="Close live activity" onClick={() => setFeedOpen(false)}>×</button></div>
            <ol className="feed">
              {feed.map((e) => <li key={e.id} className={'k-' + e.kind}><span className="ft">{e.t}</span>{e.text}</li>)}
            </ol>
          </aside>
        </div>
        {mode === 'iot' && <IotView key={iotId} id={iotId} />}
        <div className={'busy' + (busy ? ' on' : '')}><div><Dots /> Building your scene…</div></div>
        <div className="ctrl">
          <div className="seg">
            <button className={mode === 'hub' ? 'on' : ''} onClick={() => setMode('hub')}>3D hub</button>
            <button className={mode === 'map' ? 'on' : ''} onClick={() => setMode('map')}>Map</button>
            <button className={mode === 'iot' ? 'on' : ''} onClick={() => setMode('iot')}>Fleet</button>
          </div>
          {mode === 'iot' ? <>
            <select className="qpick" value={iotId} onChange={(e) => setIotId(+e.target.value)} aria-label="Fleet question">
              {QUESTIONS.map((x) => <option key={x.id} value={x.id}>{x.id}. {x.q}</option>)}
            </select>
            <span style={{ flex: 1 }} />
          </> : <>
          <button aria-label="Play or pause" onClick={togglePlay}>{playing ? '❚❚' : '▶'}</button>
          <button aria-label="Restart" onClick={restart}>↺</button>
          </>}
          {mode === 'iot' ? null : mode === 'map' ? <>
            <input ref={scrubRef} type="range" min="0" max="1000" defaultValue="0" aria-label="Timeline" onInput={(e) => { const g = mapRef.current; g.seek((e.target.value / 1000) * g.DUR) }} />
            <span className="t" ref={clockRef}>0:00</span>
          </> : <>
            <div className="seg sm">{[1, 2, 4].map((v) => <button key={v} className={speed === v ? 'on' : ''} onClick={() => setSpd(v)}>{v}×</button>)}</div>
            <span className="live"><i />Live {stats?.clock || ''}</span>
            <button className={'feedbtn' + (feedOpen ? ' on' : '')} aria-expanded={feedOpen} onClick={() => setFeedOpen((o) => !o)}>Live activity</button>
            <span style={{ flex: 1 }} />
          </>}
          <button className="hide-narrow" onClick={() => setWide((w) => !w)}>{wide ? 'Show prompt' : 'Full width'}</button>
          {mode !== 'iot' && <button onClick={record}>{recording ? 'Recording…' : 'Save video'}</button>}
        </div>
      </div>
    </section>
  )
}
