import { create } from 'zustand'

const KEY = 'dominoCubano:playerStats'

export type BadgeId =
  | 'primer-tumba'
  | 'racha-firme'
  | 'asere-magistral'
  | 'sin-piedad'
  | 'dominicano-de-alma'

export type PlayerStats = {
  gamesPlayed: number
  wins: number
  losses: number
  streak: number
  maxStreak: number
  xp: number
  badges: BadgeId[]
  recordRoundEnd: (
    winnerId: string,
    opts: { localId: string; vsAi: boolean; teams2v2?: boolean }
  ) => void
}

function load(): Partial<PlayerStats> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<PlayerStats>
  } catch {
    return {}
  }
}

function persist(s: Partial<PlayerStats>) {
  const prev = load()
  localStorage.setItem(KEY, JSON.stringify({ ...prev, ...s }))
}

function xpToLevel(xp: number) {
  return Math.min(99, Math.floor(xp / 120) + 1)
}

function unlockBadges(s: {
  wins: number
  streak: number
  maxStreak: number
  gamesPlayed: number
}): BadgeId[] {
  const b = new Set<BadgeId>()
  if (s.wins >= 1) b.add('primer-tumba')
  if (s.streak >= 3) b.add('racha-firme')
  if (s.maxStreak >= 5) b.add('asere-magistral')
  if (s.gamesPlayed >= 10) b.add('sin-piedad')
  if (s.wins >= 15) b.add('dominicano-de-alma')
  return [...b]
}

export const usePlayerStatsStore = create<PlayerStats>((set, get) => {
  const saved = load()
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    streak: 0,
    maxStreak: 0,
    xp: 0,
    badges: [] as BadgeId[],
    ...saved,
    recordRoundEnd: (winnerId, { localId, vsAi, teams2v2 }) => {
      const cur = get()
      const gamesPlayed = cur.gamesPlayed + 1
      const teamAWon = Boolean(teams2v2) && (winnerId === 'local' || winnerId === 'rival2')
      const won = teams2v2 ? teamAWon : winnerId === localId
      const wins = cur.wins + (won ? 1 : 0)
      const losses = cur.losses + (won ? 0 : 1)
      let streak = cur.streak
      if (won) streak += 1
      else streak = 0
      const maxStreak = Math.max(cur.maxStreak, streak)
      const xpGain = won ? (vsAi ? 35 : 45) : 12
      const xp = cur.xp + xpGain
      const badges = unlockBadges({ wins, streak, maxStreak, gamesPlayed })
      const next = {
        gamesPlayed,
        wins,
        losses,
        streak,
        maxStreak,
        xp,
        badges,
      }
      persist(next)
      set(next)
    },
  }
})

export { xpToLevel }
