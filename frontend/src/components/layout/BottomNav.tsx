import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

import { cn } from '../../lib/cn'

export type BottomNavItem = {
  to: string
  label: string
  icon: LucideIcon
}

export function BottomNav({ navItems }: { navItems: BottomNavItem[] }) {
  return (
    <nav className="md:hidden">
      <div className="fixed left-0 right-0 bottom-0 z-50 px-4 pb-3">
        <div className="rounded-2xl bg-black/40 border border-crema/10 backdrop-blur-md shadow-domino">
          <div className="grid grid-cols-6">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-1 px-2 py-3 border-r border-crema/5 last:border-r-0',
                      isActive
                        ? 'text-crema bg-dorado/10'
                        : 'text-crema/70 hover:text-crema hover:bg-white/0'
                    )
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] leading-none font-medium truncate">
                    {item.label}
                  </span>
                </NavLink>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}

