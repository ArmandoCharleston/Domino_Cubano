import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { usePlayerStatsStore, type BadgeId, xpToLevel } from '../store/playerStatsStore'
import { usePreferencesStore, getMotionDuration } from '../store/preferencesStore'

const BADGE_COPY: Record<
  BadgeId,
  { title: string; desc: string }
> = {
  'primer-tumba': {
    title: 'Primer tumba',
    desc: 'La primera ronda que tumbas en serio. Eso se respeta, asere.',
  },
  'racha-firme': {
    title: 'Racha firme',
    desc: 'Tres seguidas sin guayarte. ¡Eso va pa’l malecón!',
  },
  'asere-magistral': {
    title: 'Asere magistral',
    desc: 'Cinco de racha máxima: ni fregar, ni cocinar — puro talento.',
  },
  'sin-piedad': {
    title: 'Sin piedad',
    desc: 'Más de diez partidas en la mesa. Tú no vienes a jugar, vienes a tumbar.',
  },
  'dominicano-de-alma': {
    title: 'Dominicano de alma',
    desc: 'Quince victorias: ya tú sabes quién manda en el tapete.',
  },
}

export function Profile() {
  const user = useAuthStore((s) => s.user)
  const { gamesPlayed, wins, losses, streak, maxStreak, xp, badges } = usePlayerStatsStore()
  const level = xpToLevel(xp)
  const anim = getMotionDuration(usePreferencesStore((s) => s.animationSpeed))

  const streakPhrase =
    streak === 0
      ? 'Aquí no hay racha todavía — pero tranquilo, que la mesa perdona y después cobra.'
      : streak < 3
        ? `Llevas ${streak} de seguidas. ¡Dale gas que esto prende!`
        : streak < 6
          ? `¡${streak} seguidas! Esa racha está que arde, papi.`
          : `¡${streak} al hilo! Con ese ritmo hasta el vecino te escucha cantar victoria.`

  const levelPhrase =
    level <= 3
      ? 'Nivel bajito pero con sazón — lo que importa es la mano, no el cartón.'
      : level <= 8
        ? 'Ya tú vas cogiendo nivel; ni la ficha se te resbala.'
        : 'Nivel de respeto: aquí quien manda eres tú en la esquina del tapete.'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: anim }}
    >
      <div className="flex flex-col gap-1 mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Tu perfil, mi hermano</h1>
        <p className="text-crema/70">
          {user?.username ? (
            <>
              <span className="text-dorado/90 font-medium">{user.username}</span>
              {' — '}
            </>
          ) : null}
          Esto es pa’l chisme bueno: nivel, racha e insignias con sabor cubano.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-3xl border border-dorado/25 bg-black/25 p-5 shadow-domino">
          <div className="text-xs uppercase tracking-wide text-dorado/80">Nivel</div>
          <div className="text-4xl font-bold text-dorado mt-1 tabular-nums">{level}</div>
          <p className="text-sm text-crema/75 mt-3 leading-snug">{levelPhrase}</p>
          <div className="mt-3 text-xs text-crema/50">
            XP acumulado: <span className="text-crema/80 tabular-nums">{xp}</span>
          </div>
        </div>

        <div className="rounded-3xl border border-dorado/25 bg-black/25 p-5 shadow-domino">
          <div className="text-xs uppercase tracking-wide text-dorado/80">Racha actual</div>
          <div className="text-4xl font-bold text-crema mt-1 tabular-nums">{streak}</div>
          <p className="text-sm text-crema/75 mt-3 leading-snug">{streakPhrase}</p>
          <div className="mt-3 text-xs text-crema/50">
            Mejor racha histórica: <span className="text-dorado/90 tabular-nums">{maxStreak}</span>
          </div>
        </div>

        <div className="rounded-3xl border border-dorado/25 bg-black/25 p-5 shadow-domino">
          <div className="text-xs uppercase tracking-wide text-dorado/80">Resumen</div>
          <div className="mt-2 space-y-1 text-sm text-crema/85">
            <div className="flex justify-between gap-2">
              <span className="text-crema/60">Partidas</span>
              <span className="tabular-nums">{gamesPlayed}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-crema/60">Victorias</span>
              <span className="tabular-nums text-emerald-300/90">{wins}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-crema/60">Derrotas</span>
              <span className="tabular-nums text-rose-300/80">{losses}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-crema/10 bg-black/20 p-5">
        <h2 className="text-lg font-semibold text-crema">Insignias</h2>
        <p className="text-sm text-crema/60 mt-1 mb-4">
          Cada una con su cuento — desbloquea con victorias, rachas y tiempo en la mesa.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(BADGE_COPY) as BadgeId[]).map((id) => {
            const earned = badges.includes(id)
            const b = BADGE_COPY[id]
            return (
              <div
                key={id}
                className={[
                  'rounded-2xl border px-4 py-3 transition',
                  earned
                    ? 'border-dorado/40 bg-dorado/10'
                    : 'border-crema/10 bg-black/15 opacity-55',
                ].join(' ')}
              >
                <div className="font-semibold text-crema flex items-center gap-2">
                  {earned ? '★' : '○'} {b.title}
                </div>
                <p className="text-sm text-crema/70 mt-1">{b.desc}</p>
                {!earned ? (
                  <p className="text-[11px] text-crema/45 mt-2">Todavía no la tienes — dale play a otra ronda.</p>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
