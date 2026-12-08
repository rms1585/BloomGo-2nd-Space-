import { useStore } from '../lib/store.jsx'
import { GoMark, Grid, Logo, MapIcon, PlusCircle, SidePanel } from './Icons.jsx'

export default function Sidebar({ route, open, collapsed, onToggle, aiState, onNewChat, onNav, currentChatId, onOpenChat }) {
  const { db } = useStore()
  const chats = db.chats.slice().reverse()
  // Tooltips only matter when labels are hidden (collapsed rail).
  const tip = (t) => (collapsed ? t : undefined)
  return (
    <aside className={'side' + (open ? ' open' : '') + (collapsed ? ' rail' : '')}>
      <div className="brand">
        <span className="brand-full"><Logo /></span>
        <button className="brand-mark" onClick={onToggle} title="Expand sidebar" aria-label="Expand sidebar"><GoMark size={28} /><SidePanel /></button>
        <button className="collapse" onClick={onToggle} title="Collapse sidebar" aria-label="Collapse sidebar"><SidePanel /></button>
      </div>
      <button className="nav newbtn" onClick={onNewChat} title={tip('New chat')}><PlusCircle /><span className="lbl">New chat</span></button>
      <button className={'nav' + (route === 'artifacts' ? ' on' : '')} onClick={() => onNav('artifacts')} title={tip('Artifacts')}><Grid /><span className="lbl">Artifacts</span></button>
      <button className={'nav' + (route === 'visualize' ? ' on' : '')} onClick={() => onNav('visualize')} title={tip('Visualization')}><MapIcon /><span className="lbl">Visualization</span></button>
      <div className="sub">Recent chats</div>
      <div className="recent">
        {chats.length ? chats.map((c) => (
          <button key={c.id} className={route === 'chat' && currentChatId === c.id ? 'on' : ''} onClick={() => onOpenChat(c.id)}>{c.title}</button>
        )) : <div className="tag" style={{ padding: '4px 12px' }}>No chats yet</div>}
      </div>
      <div className="who" title={tip('BloomGo team · ' + aiState)}>
        <div className="av">BG</div>
        <div className="lbl"><div>BloomGo team</div><div className="tag">{aiState}</div></div>
      </div>
    </aside>
  )
}

export const MenuButton = ({ onClick }) => <button className="menu" aria-label="Menu" onClick={onClick}>☰</button>
