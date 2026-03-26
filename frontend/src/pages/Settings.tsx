import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { useAuthStore } from '../store/authStore'
import {
  usePreferencesStore,
  getMotionDuration,
  type AnimationSpeedId,
  type ThemeId,
} from '../store/preferencesStore'

export function Settings() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const theme = usePreferencesStore((s) => s.theme)
  const animationSpeed = usePreferencesStore((s) => s.animationSpeed)
  const notifyGameEvents = usePreferencesStore((s) => s.notifyGameEvents)
  const notifySounds = usePreferencesStore((s) => s.notifySounds)
  const setTheme = usePreferencesStore((s) => s.setTheme)
  const setAnimationSpeed = usePreferencesStore((s) => s.setAnimationSpeed)
  const setNotifyGameEvents = usePreferencesStore((s) => s.setNotifyGameEvents)
  const setNotifySounds = usePreferencesStore((s) => s.setNotifySounds)
  const anim = getMotionDuration(animationSpeed)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: anim }}
    >
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Ajustes</h1>
        <p className="text-crema/70 mt-1">
          Pon la app a tu gusto: tema, animaciones, notificaciones y la cuenta. Sin guayos.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-crema/10 bg-black/20 p-5 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-crema">Preferencias</h2>
            <p className="text-sm text-crema/60 mt-1">Cómo se ve y se siente la app en tu pantalla.</p>
          </div>

          <label className="block">
            <span className="text-sm text-crema/85">Tema</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeId)}
              className="mt-2 w-full rounded-xl border border-crema/15 bg-black/40 px-3 py-2.5 text-crema text-sm focus:outline-none focus:ring-2 focus:ring-dorado/40"
            >
              <option value="tapete">Tapete verde (clásico)</option>
              <option value="midnight">Medianoche en el club</option>
              <option value="light">Claro (pocas sombras)</option>
            </select>
            <p className="text-[11px] text-crema/45 mt-1">
              El tapete es el de siempre; medianoche baja la luz; claro es pa’l día.
            </p>
          </label>

          <label className="block">
            <span className="text-sm text-crema/85">Velocidad de animaciones</span>
            <select
              value={animationSpeed}
              onChange={(e) => setAnimationSpeed(e.target.value as AnimationSpeedId)}
              className="mt-2 w-full rounded-xl border border-crema/15 bg-black/40 px-3 py-2.5 text-crema text-sm focus:outline-none focus:ring-2 focus:ring-dorado/40"
            >
              <option value="slow">Despacito que hay tiempo</option>
              <option value="normal">Al ritmo del tumbao</option>
              <option value="fast">¡Que vuela la ficha!</option>
            </select>
          </label>

          <div className="space-y-3 pt-1 border-t border-crema/10">
            <p className="text-sm font-medium text-crema/90">Notificaciones</p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyGameEvents}
                onChange={(e) => setNotifyGameEvents(e.target.checked)}
                className="rounded border-crema/30"
              />
              <span className="text-sm text-crema/80">Avisos en pantalla (toasts de partida, capicúa, etc.)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifySounds}
                onChange={(e) => setNotifySounds(e.target.checked)}
                className="rounded border-crema/30"
              />
              <span className="text-sm text-crema/80">Sonidos (fichas, paso, victoria)</span>
            </label>
          </div>
        </div>

        <div className="rounded-3xl border border-crema/10 bg-black/20 p-5 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-crema">Cuenta</h2>
            <p className="text-sm text-crema/60 mt-1">Lo básico de tu perfil en el servidor.</p>
          </div>

          {user ? (
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-crema/55">Usuario</span>
                <div className="text-crema font-medium">{user.username}</div>
              </div>
              <div>
                <span className="text-crema/55">Correo</span>
                <div className="text-crema/90 break-all">{user.email}</div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-crema/65">
              No hay sesión.{' '}
              <Link to="/login" className="text-dorado underline underline-offset-2">
                Entra
              </Link>{' '}
              o{' '}
              <Link to="/register" className="text-dorado underline underline-offset-2">
                regístrate
              </Link>{' '}
              pa’l online cuando esté listo.
            </p>
          )}

          <div className="pt-3 border-t border-crema/10 space-y-2">
            <p className="text-xs text-crema/50">
              Cambiar contraseña y borrar cuenta vendrán con el panel de cuenta en el backend.
            </p>
            {user ? (
              <Button
                type="button"
                variant="outline"
                className="border-rose-500/40 text-rose-200 hover:bg-rose-500/10"
                onClick={() => logout()}
              >
                Cerrar sesión
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
