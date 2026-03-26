import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'gold' | 'outline' | 'ghost'

export function Button({
  variant = 'gold',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}) {
  const base =
    'inline-flex items-center justify-center rounded-2xl px-4 py-2 text-sm font-semibold transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed'

  const styles: Record<ButtonVariant, string> = {
    gold: 'bg-dorado text-black shadow-domino hover:bg-dorado/deep',
    outline:
      'border border-crema/20 bg-black/10 text-crema hover:border-crema/40',
    ghost:
      'bg-transparent text-crema/80 hover:bg-white/0 hover:text-crema border border-crema/0',
  }

  return (
    <button
      {...props}
      className={[base, styles[variant], className].filter(Boolean).join(' ')}
    />
  )
}

