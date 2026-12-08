const KIND_PATHS = {
  doc: <><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M14 3v5h5" /></>,
  slides: <><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M12 16v3M8 21l4-2 4 2" /></>,
  sheet: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16" /></>,
  data: <path d="M5 20V12M10 20V6M15 20v-9M20 20V9M3 20h18" />,
}

export function KindIcon({ kind, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {KIND_PATHS[kind]}
    </svg>
  )
}

const Base = ({ children, w = 1.5 }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}>{children}</svg>
export const PlusCircle = () => <Base><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></Base>
export const Grid = () => <Base><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Base>
export const MapIcon = () => <Base><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><path d="M9 3v15M15 6v15" /></Base>
export const SidePanel = () => <Base w={1.4}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></Base>
export const Search = () => <Base w={1.4}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Base>
export const Filter = () => <Base w={1.4}><path d="M4 6h16M7 12h10M10 18h4" /></Base>
export const List = () => <Base w={1.4}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></Base>
export const Plus = () => <Base w={1.4}><path d="M12 4v16M4 12h16" /></Base>
export const ArrowUp = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 19V5M5 12l7-7 7 7" /></svg>

export const GoMark = ({ size = 30, className }) => <svg className={className} width={size} height={size} aria-hidden="true"><use href="#go" /></svg>
export const Logo = () => <svg width="150" height="23" role="img" aria-label="BloomGo"><use href="#logo" /></svg>

export const Dots = () => <span className="dots"><span /><span /><span /></span>
