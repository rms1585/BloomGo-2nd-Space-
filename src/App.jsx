import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import { SPRITE } from './components/sprite.js'
import { initAI } from './lib/ai.js'
import { useStore } from './lib/store.jsx'
import Chat from './views/Chat.jsx'
import Artifacts from './views/Artifacts.jsx'
import Visualization from './views/Visualization.jsx'

const ROUTES = ['chat', 'artifacts', 'visualize']
const fromHash = () => (ROUTES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'chat')

const AI_LABEL = { artifact: 'AI connected', endpoint: 'AI connected', demo: 'Demo mode (AI off)' }

export default function App() {
  const { toastMsg } = useStore()
  const [route, setRoute] = useState(fromHash)
  const [sideOpen, setSideOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('bloomgo.nav') === 'rail')
  const toggleNav = () => setCollapsed((c) => { localStorage.setItem('bloomgo.nav', c ? 'full' : 'rail'); return !c })
  const [aiState, setAiState] = useState('Connecting AI…')
  const [chatId, setChatId] = useState(null)
  const [chatKey, setChatKey] = useState(0)
  const [artId, setArtId] = useState(null)

  useEffect(() => { initAI().then((k) => setAiState(AI_LABEL[k])) }, [])
  useEffect(() => {
    const on = () => setRoute(fromHash())
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on)
  }, [])

  const go = (r) => {
    setRoute(r); setSideOpen(false)
    if (location.hash !== '#' + r) history.replaceState(null, '', '#' + r)
  }
  const menu = () => setSideOpen((o) => !o)

  return (
    <>
      <svg className="sprite" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPRITE }} />
      <div className={'app' + (collapsed ? ' collapsed' : '')}>
        <Sidebar
          route={route} open={sideOpen} collapsed={collapsed} onToggle={toggleNav} aiState={aiState} currentChatId={chatId}
          onNewChat={() => { setChatId(null); setChatKey((k) => k + 1); go('chat') }}
          onNav={go}
          onOpenChat={(id) => { setChatId(id); go('chat') }}
        />
        <main>
          {/* Views stay mounted so state (open artifact, running animation) survives switching tabs. */}
          <Chat key={chatKey} active={route === 'chat'} chatId={chatId} setChatId={setChatId} onMenu={menu}
            onOpenArt={(id) => { setArtId(id); go('artifacts') }} onViewAll={() => { setArtId(null); go('artifacts') }} />
          <Artifacts active={route === 'artifacts'} onMenu={menu} openId={artId} setOpenId={setArtId} />
          <Visualization active={route === 'visualize'} onMenu={menu} />
        </main>
      </div>
      <div className={'toast' + (toastMsg ? ' on' : '')}>{toastMsg}</div>
    </>
  )
}
