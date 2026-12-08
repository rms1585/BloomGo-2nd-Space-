import { useStore } from '../lib/store.jsx'
import { Grid, Logo, MapIcon, PlusCircle } from './Icons.jsx'

export default function Sidebar({ route, open, aiState, onNewChat, onNav, currentChatId, onOpenChat }) {
  const { db } = useStore()
  const chats = db.chats.slice().reverse()
  return (
    <aside className={'side' + (open ? ' open' : '')}>
      <div className="brand"><Logo /></div>
      <button className="nav newbtn" onClick={onNewChat}><PlusCircle />New chat</button>
      <button className={'nav' + (route === 'artifacts' ? ' on' : '')} onClick={() => onNav('artifacts')}><Grid />Artifacts</button>
      <button className={'nav' + (route === 'visualize' ? ' on' : '')} onClick={() => onNav('visualize')}><MapIcon />Visualization</button>
      <div className="sub">Recent chats</div>
      <div className="recent">
        {chats.length ? chats.map((c) => (
          <button key={c.id} className={route === 'chat' && currentChatId === c.id ? 'on' : ''} onClick={() => onOpenChat(c.id)}>{c.title}</button>
        )) : <div className="tag" style={{ padding: '4px 12px' }}>No chats yet</div>}
      </div>
      <div className="who">
        <div className="av">BG</div>
        <div><div>BloomGo team</div><div className="tag">{aiState}</div></div>
      </div>
    </aside>
  )
}

export const MenuButton = ({ onClick }) => <button className="menu" aria-label="Menu" onClick={onClick}>☰</button>
