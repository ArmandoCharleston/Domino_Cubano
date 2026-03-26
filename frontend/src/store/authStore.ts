import { create } from 'zustand'

export type User = {
  id: string
  fullName?: string
  username: string
  email: string
  avatar?: string
}

type AuthStore = {
  token: string | null
  user: User | null
  hydrated: boolean
  setAuth: (args: { token: string; user: User }) => void
  logout: () => void
}

const TOKEN_KEY = 'dominoCubano:token'
const USER_KEY = 'dominoCubano:user'

export const useAuthStore = create<AuthStore>((set) => {
  const rawToken = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null
  const rawUser = typeof window !== 'undefined' ? localStorage.getItem(USER_KEY) : null
  const parsedUser = rawUser ? (JSON.parse(rawUser) as User) : null

  return {
    token: rawToken,
    user: parsedUser,
    hydrated: true,
    setAuth: ({ token, user }) => {
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      set({ token, user })
    },
    logout: () => {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      set({ token: null, user: null })
    },
  }
})

