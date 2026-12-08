import { useEffect, useRef, useState } from 'react'
import { Dots } from '../components/Icons.jsx'
import { MenuButton } from '../components/Sidebar.jsx'
import { askJSON, isOff } from '../lib/ai.js'
import { useStore } from '../lib/store.jsx'
import { demoSpec, PLACES, PRESETS } from '../viz/data.js'
import { MapEngine } from '../viz/engine.js'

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

export default function Visualization({ active, onMenu }) {
  const { toast } = useStore()
  const cvRef = useRef(null), engRef = useRef(null), scrubRef = useRef(null), clockRef = useRef(null), recRef = useRef(null)
  const [prompt, setPrompt] = useState(PRESETS[0])
  const [spec, setSpec] = useState(null)
  const [scene, setScene] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [note, setNote] = useState('Figures are sample data until the BloomGo app is connected.')
  const sceneRef = useRef(0)

  useEffect(() => {
    const eng = new MapEngine(cvRef.current, {
      onFrame: (T, DUR, si) => {
        if (scrubRef.current) scrubRef.current.value = Math.round((T / DUR) * 1000)
        if (clockRef.current) clockRef.current.textContent = `${mmss(T)} / ${mmss(DUR)}`
        if (si !== sceneRef.current) { sceneRef.current = si; setScene(si) }
      },
      onEnd: () => { recRef.current?.stop() },
    })
    engRef.current = eng
    const s = demoSpec(''); eng.load(s); setSpec(s)
    return () => eng.destroy()
  }, [])

  useEffect(() => { const e = engRef.current; if (e) { e.active = active; if (active) e.fit() } }, [active])

  const load = (s) => { engRef.current.load(s); setSpec({ ...s }); setPlaying(true); sceneRef.current = -1 }

  async function visualize(q = prompt) {
    q = q.trim(); if (!q) return
    setBusy(true)
    try {
      const s = await askJSON(`Design an animated map story for this request: "${q}".
Places you may use (exact spelling): ${Object.keys(PLACES).join(', ')}.
JSON shape: {"title":string (short),"metric":string (what the counter counts, e.g. "Batteries sold"),"hubs":string[] (1 to 4 places acting as factory or warehouse),"scenes":[{"caption":string (one sentence narrating this step),"duration":number seconds 4 to 7,"highlight":string[] places,"flows":[{"from":place,"to":place,"count":number of batteries,"kind":"supply"|"sale"|"swap"|"service"}]}]}
Use 4 to 6 scenes that tell the story in order, 3 to 10 flows per scene, realistic illustrative counts. "supply" is stock moving to hubs; "sale" is batteries sold to garages or drivers; "swap" is a battery swap; "service" is a battery returning for repair or warranty.`)
      if (!s.scenes || !s.scenes.length) throw Object.assign(new Error('bad shape'), { code: 'shape' })
      load(s); setNote('Figures are illustrative until the BloomGo app is connected.')
    } catch (e) {
      load(demoSpec(q))
      setNote(isOff(e) ? 'Demo mode: showing a built-in story because the AI is off.' : 'The AI could not build this one, so a built-in story is showing. Try again.')
    }
    setBusy(false)
  }

  const togglePlay = () => { const e = engRef.current; e.playing = !e.playing; setPlaying(e.playing) }
  const restart = () => { const e = engRef.current; e.seek(0); e.playing = true; setPlaying(true) }

  function record() {
    const cv = cvRef.current, e = engRef.current
    if (!window.MediaRecorder || !cv.captureStream) { toast('This browser cannot record video'); return }
    if (recRef.current) return
    const chunks = []
    const r = new MediaRecorder(cv.captureStream(30), { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' })
    r.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data)
    r.onstop = async () => {
      recRef.current = null; setRecording(false)
      try { await saveBlob(new Blob(chunks, { type: 'video/webm' }), 'bloomgo-visualization.webm'); toast('Video ready') } catch { toast('Save was cancelled') }
    }
    recRef.current = r; setRecording(true)
    e.seek(0); e.playing = true; e.stopAtEnd = true; setPlaying(true); r.start()
  }

  return (
    <section className={'view view-viz' + (active ? ' on' : '')}>
      <div className="vleft">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MenuButton onClick={onMenu} /><h2>Visualization</h2></div>
        <div className="tag" style={{ fontSize: 15 }}>Describe what you want to see. BloomGo AI turns it into an animated map.</div>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <button className="btn" disabled={busy} onClick={() => visualize()}>Visualize</button>
        <div className="sub" style={{ paddingLeft: 0 }}>Try</div>
        <div className="pre">{PRESETS.map((p) => <button key={p} onClick={() => { setPrompt(p); visualize(p) }}>{p}</button>)}</div>
        <div className="sub" style={{ paddingLeft: 0 }}>Scenes</div>
        <ol className="steps">
          {(spec?.scenes || []).map((sc, i) => <li key={i} className={i === scene ? 'on' : ''} onClick={() => engRef.current.seek(engRef.current.SPEC.scenes[i].start + 0.01)}>{sc.caption}</li>)}
        </ol>
        <p className="tag" style={{ marginTop: 14 }}>{note}</p>
      </div>
      <div className="stage">
        <canvas ref={cvRef} />
        <div className={'busy' + (busy ? ' on' : '')}><div><Dots /> Building your animation…</div></div>
        <div className="ctrl">
          <button aria-label="Play or pause" onClick={togglePlay}>{playing ? '❚❚' : '▶'}</button>
          <button aria-label="Restart" onClick={restart}>↺</button>
          <input ref={scrubRef} type="range" min="0" max="1000" defaultValue="0" aria-label="Timeline" onInput={(e) => { const g = engRef.current; g.seek((e.target.value / 1000) * g.DUR) }} />
          <span className="t" ref={clockRef}>0:00</span>
          <button onClick={record}>{recording ? 'Recording…' : 'Save video'}</button>
        </div>
      </div>
    </section>
  )
}
