import { create } from 'zustand'

export type ThemeId = 'tapete' | 'midnight' | 'light'
export type AnimationSpeedId = 'slow' | 'normal' | 'fast'

type Prefs = {
  theme: ThemeId
  animationSpeed: AnimationSpeedId
  /** Notificaciones en la app (toasts de partida, etc.) */
  notifyGameEvents: boolean
  /** Sonidos de fichas / paso */
  notifySounds: boolean
  setTheme: (t: ThemeId) => void
  setAnimationSpeed: (s: AnimationSpeedId) => void
  setNotifyGameEvents: (v: boolean) => void
  setNotifySounds: (v: boolean) => void
}

const KEY = 'dominoCubano:prefs'

function load(): Partial<Prefs> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<Prefs>
  } catch {
    return {}
  }
}

function persist(p: Partial<Prefs>) {
  const prev = load()
  localStorage.setItem(KEY, JSON.stringify({ ...prev, ...p }))
}

const defaults = {
  theme: 'tapete' as ThemeId,
  animationSpeed: 'normal' as AnimationSpeedId,
  notifyGameEvents: true,
  notifySounds: true,
}

export const usePreferencesStore = create<Prefs>((set) => {
  const saved = load()
  return {
    ...defaults,
    ...saved,
    setTheme: (theme) => {
      persist({ theme })
      set({ theme })
    },
    setAnimationSpeed: (animationSpeed) => {
      persist({ animationSpeed })
      set({ animationSpeed })
    },
    setNotifyGameEvents: (notifyGameEvents) => {
      persist({ notifyGameEvents })
      set({ notifyGameEvents })
    },
    setNotifySounds: (notifySounds) => {
      persist({ notifySounds })
      set({ notifySounds })
    },
  }
})

export function getMotionDuration(speed: AnimationSpeedId): number {
  switch (speed) {
    case 'slow':
      return 0.38
    case 'fast':
      return 0.12
    default:
      return 0.22
  }
}
