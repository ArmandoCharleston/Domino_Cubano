import { AnimatePresence, motion } from 'framer-motion'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  HelpCircle,
  MessageSquare,
  Settings,
  User,
  UserPlus,
  Wand2,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { usePreferencesStore, getMotionDuration } from '../../store/preferencesStore'
import { SidebarNav } from './SidebarNav'
import { BottomNav } from './BottomNav'

const navItems = [
  { to: '/new', label: 'Partida Nueva', icon: Wand2 },
  { to: '/profile', label: 'Perfil', icon: User },
  { to: '/messages', label: 'Mensajes', icon: MessageSquare },
  { to: '/invite', label: 'Invitar Amigos', icon: UserPlus },
  { to: '/settings', label: 'Ajustes', icon: Settings },
  { to: '/help', label: 'Ayuda', icon: HelpCircle },
]

export function AppShell() {
  const user = useAuthStore((s) => s.user)
  const location = useLocation()
  const theme = usePreferencesStore((s) => s.theme)
  const animationSpeed = usePreferencesStore((s) => s.animationSpeed)
  const motionDur = getMotionDuration(animationSpeed)

  const themeShell =
    theme === 'tapete'
      ? 'tapete-bg bg-tapete text-crema'
      : theme === 'midnight'
        ? 'tapete-bg bg-[#0a1810] text-crema'
        : 'bg-[#e8efe8] text-gray-900 tapete-bg'

  return (
    <div className={`min-h-[100svh] ${themeShell}`}>
      <div className="mx-auto w-full max-w-6xl flex min-h-[100svh] flex-col md:flex-row">
        <aside className="hidden md:block md:w-64 p-4">
          <SidebarNav
            user={user}
            navItems={navItems}
            NavLinkComponent={NavLink}
          />
        </aside>

        <main className="flex-1 p-4 md:p-6 md:pb-10 md:pr-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: motionDur }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav navItems={navItems} />
    </div>
  )
}

