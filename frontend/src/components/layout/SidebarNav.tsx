import type { NavLinkProps } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { CircleUserRound } from 'lucide-react'
import type React from 'react'
import type { User } from '../../store/authStore'
import { LogoCubano } from '../brand/LogoCubano'
import { usePreferencesStore } from '../../store/preferencesStore'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

export function SidebarNav({
  user,
  navItems,
  NavLinkComponent,
}: {
  user: User | null
  navItems: NavItem[]
  // React Router's NavLink component type
  NavLinkComponent: (props: NavLinkProps) => React.ReactNode
}) {
  const theme = usePreferencesStore((s) => s.theme)
  const light = theme === 'light'
  const t = light ? 'text-gray-900' : 'text-crema'
  const tMuted = light ? 'text-gray-600' : 'text-crema/70'

  return (
    <div className="h-full flex flex-col gap-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-dorado/40 shadow-domino bg-black/20">
            <LogoCubano size={56} />
          </div>
          <div>
            <div className={`${t} font-semibold leading-tight`}>Domino Cubano</div>
            <div className={`${tMuted} text-sm`}>Online + local</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-2">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLinkComponent
              key={item.to}
              to={item.to}
              end={item.to === '/new' ? true : undefined}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2 rounded-xl border transition-colors',
                  isActive
                    ? light
                      ? 'bg-dorado/25 border-dorado/50 text-gray-900'
                      : 'bg-dorado/15 border-dorado/40 text-crema'
                    : light
                      ? 'bg-white/0 border-gray-300 text-gray-700 hover:border-dorado/40 hover:text-gray-900'
                      : 'bg-white/0 border-crema/10 text-crema/80 hover:border-crema/20 hover:text-crema',
                ].join(' ')
              }
            >
              <Icon className="w-5 h-5 text-dorado" />
              <span className="font-medium">{item.label}</span>
            </NavLinkComponent>
          )
        })}
      </div>

      <div
        className={
          light
            ? 'border border-gray-300 rounded-2xl p-3 bg-white/60'
            : 'border border-crema/10 rounded-2xl p-3 bg-black/10'
        }
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-crema/10 border border-crema/20 flex items-center justify-center">
            {user?.avatar ? (
              // Avatar URL (placeholder). En el futuro se usarán iconos SVG prehechos.
              <img
                src={user.avatar}
                alt="avatar"
                className="w-9 h-9 rounded-lg object-cover"
              />
            ) : (
              <CircleUserRound className="w-6 h-6 text-crema/80" />
            )}
          </div>
          <div className="min-w-0">
            <div className={`text-sm font-semibold ${t} truncate`}>{user?.username ?? 'Invitado'}</div>
            <div className={`text-xs ${tMuted} truncate`}>{user?.email ?? 'Inicia sesión'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

