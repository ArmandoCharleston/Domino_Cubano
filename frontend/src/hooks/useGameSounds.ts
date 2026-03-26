import { useCallback, useRef } from 'react'

type SoundKind = 'place' | 'pass' | 'capicua' | 'win'

function beep(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.08,
  startAt = 0
) {
  const t = ctx.currentTime + startAt
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.value = gain
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  osc.connect(g)
  g.connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration)
}

export function useGameSounds() {
  const ctxRef = useRef<AudioContext | null>(null)

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext()
    }
    return ctxRef.current
  }, [])

  const play = useCallback(
    (kind: SoundKind) => {
      try {
        const ctx = getCtx()
        if (ctx.state === 'suspended') void ctx.resume()

        if (kind === 'place') {
          beep(ctx, 520, 0.06, 'triangle', 0.06)
        } else if (kind === 'pass') {
          beep(ctx, 180, 0.12, 'sine', 0.05)
        } else if (kind === 'win') {
          beep(ctx, 523, 0.1, 'sine', 0.07, 0)
          beep(ctx, 659, 0.12, 'sine', 0.05, 0.1)
          beep(ctx, 784, 0.2, 'sine', 0.04, 0.22)
        } else if (kind === 'capicua') {
          ;[523, 659, 784, 1047].forEach((f, i) => {
            beep(ctx, f, 0.09, 'sine', 0.055, i * 0.06)
          })
        }
      } catch {
        /* sin audio o bloqueado */
      }
    },
    [getCtx]
  )

  return { play }
}
