import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp, Dots, GoMark } from '../components/Icons.jsx'
import { MenuButton } from '../components/Sidebar.jsx'
import { chat, isOff } from '../lib/ai.js'
import { uid, when } from '../lib/artifacts.js'
import Thumb from './artifacts/Thumb.jsx'
import { md } from '../lib/markdown.js'
import { useStore } from '../lib/store.jsx'


function demoReply(q) {
  return `**Demo mode:** the AI isn't connected in this view, so here is a sample answer.\n\nFor *"${q.slice(-120)}"*, BloomGo AI would answer using battery, garage and driver context. For example:\n\n| Plan | Upfront | Monthly | Best for |\n|---|---|---|---|\n| Buy | ৳95,000 | none | Garage owners with capital |\n| Lease | ৳15,000 | ৳4,500 | Individual drivers |\n\n- Lithium packs last about 3 to 4 times as many cycles as lead-acid.\n- The BloomGo app shows each battery's health and location.\n\n*Figures are illustrative.*`
}

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export default function Chat({ active, chatId, setChatId, onMenu, onOpenArt, onViewAll }) {
  const { db, mutate, toast } = useStore()
  const cur = db.chats.find((c) => c.id === chatId) || null
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(null) // streaming assistant text, or '' while waiting
  const scrollRef = useRef(null)
  const taRef = useRef(null)

  const msgs = cur ? cur.msgs : []
  const busy = pending !== null

  useLayoutEffect(() => { const sc = scrollRef.current; if (sc) sc.scrollTop = sc.scrollHeight }, [msgs.length, pending, active])
  useEffect(() => { if (active) taRef.current?.focus() }, [active, chatId])

  async function runAI(id, history) {
    setPending('')
    let text
    try {
      text = await chat(history.map(({ role, content }) => ({ role, content })), { onText: (t) => setPending(t) })
    } catch (e) {
      text = isOff(e)
        ? demoReply(history.filter((x) => x.role === 'user').pop().content)
        : `${e.text || ''}\n\n*Sorry, that didn't go through (${e.message || e.code || 'error'}). Press Retry.*`
    }
    mutate((d) => { d.chats.find((c) => c.id === id)?.msgs.push({ role: 'assistant', content: text }) })
    setPending(null)
  }

  function send(text = input) {
    const t = text.trim(); if (!t || busy) return
    let id = chatId; let history
    if (!cur) {
      id = uid(); history = [{ role: 'user', content: t }]
      mutate((d) => { d.chats.push({ id, title: t.slice(0, 48), msgs: history }) })
      setChatId(id)
    } else {
      history = [...cur.msgs, { role: 'user', content: t }]
      mutate((d) => { d.chats.find((c) => c.id === id).msgs.push({ role: 'user', content: t }) })
    }
    setInput(''); if (taRef.current) taRef.current.style.height = 'auto'
    runAI(id, history)
  }

  function retry() {
    const history = cur.msgs.slice(0, -1)
    mutate((d) => { d.chats.find((c) => c.id === cur.id).msgs.pop() })
    runAI(cur.id, history)
  }

  function saveDoc(m) {
    mutate((d) => { d.arts.push({ id: uid(), kind: 'doc', title: cur.title, updated: Date.now(), data: { markdown: m.content } }) })
    toast('Saved to Artifacts › Docs')
  }

  const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Copy blocked by the browser'))
  const has = msgs.length > 0

  return (
    <section className={'view view-chat' + (active ? ' on' : '')}>
      <div className="top"><MenuButton onClick={onMenu} /><h2>{has ? cur.title : 'New chat'}</h2></div>
      <div className="scrollv" ref={scrollRef}>
        {!has && (
          <div className="hello">
            <h1>{greeting()}</h1>
            <p className="tag" style={{ fontSize: 16 }}>Ask about batteries, garages, drivers, sales or service.</p>
          </div>
        )}
        {has && (
          <div className="thread">
            {msgs.map((m, i) => m.role === 'user'
              ? <div key={i} className="msg u">{m.content}</div>
              : (
                <div key={i} className="msg a">
                  <GoMark className="mk" />
                  <div>
                    <div className="md" dangerouslySetInnerHTML={{ __html: md(m.content) }} />
                    <div className="acts">
                      <button onClick={() => copy(m.content)}>Copy</button>
                      <button onClick={() => saveDoc(m)}>Save as Doc</button>
                      {i === msgs.length - 1 && !busy && <button onClick={retry}>Retry</button>}
                    </div>
                  </div>
                </div>
              ))}
            {busy && (
              <div className="msg a">
                <GoMark className="mk" />
                <div><div className="md">{pending ? <div dangerouslySetInnerHTML={{ __html: md(pending) }} /> : <Dots />}</div></div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="composer">
        <div className="box">
          <textarea
            ref={taRef} rows={1} value={input} placeholder="How can BloomGo AI help today?"
            onChange={(e) => { setInput(e.target.value); e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px' }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          />
          <div className="boxrow">
            <span className="tag">BloomGo AI</span>
            <button className="send" aria-label="Send" disabled={!input.trim() || busy} onClick={() => send()}><ArrowUp /></button>
          </div>
        </div>
        {!has && db.arts.length > 0 && (
          <div className="recentart">
            <div className="rah"><span>Recent artifacts</span><button onClick={onViewAll}>View all</button></div>
            <div className="ragrid">
              {db.arts.slice().sort((x, y) => y.updated - x.updated).slice(0, 3).map((a) => (
                <button key={a.id} className={`racard t-${a.kind}`} onClick={() => onOpenArt(a.id)}>
                  <div className="thumb"><Thumb a={a} /></div>
                  <div className="rat"><b>{a.title}</b><span>{when(a.updated)}</span></div>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="fine">BloomGo AI can make mistakes. Check figures against the BloomGo app.</div>
      </div>
    </section>
  )
}
