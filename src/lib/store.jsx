import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { seed } from './artifacts.js'

// Workspace data lives in the browser (localStorage) until a real backend is connected.
const KEY = 'bloomgo.v1'

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s && s.chats) return s.arts?.length ? s : { ...s, arts: seed() }
  } catch { /* ignore */ }
  return { chats: [], arts: seed() }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load)
  const [toastMsg, setToastMsg] = useState('')
  const timer = useRef(0)

  // mutate(fn): fn receives a draft copy it may change in place; result is saved.
  const mutate = useCallback((fn) => {
    setDb((prev) => {
      const next = structuredClone(prev)
      fn(next)
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [])

  const toast = useCallback((m) => {
    setToastMsg(m); clearTimeout(timer.current)
    timer.current = setTimeout(() => setToastMsg(''), 2600)
  }, [])

  return <Ctx.Provider value={{ db, mutate, toast, toastMsg }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
