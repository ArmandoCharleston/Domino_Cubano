import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import { Button } from '../../ui/Button'

export function Register() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await api.post('/api/auth/register', {
        fullName,
        username,
        email,
        password,
      })
      setAuth(res.data)
      navigate('/new')
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'No se pudo crear la cuenta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100svh] flex items-center justify-center p-4 tapete-bg">
      <div className="w-full max-w-md rounded-3xl border border-crema/10 bg-black/25 p-6">
        <h1 className="text-2xl font-semibold mb-2">Crear cuenta</h1>
        <p className="text-crema/70 text-sm mb-5">
          Nombre, usuario y correo. (Avatar se configurará luego.)
        </p>

        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-crema/80">Nombre completo</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              type="text"
              required
              className="rounded-2xl border border-crema/10 bg-black/20 px-4 py-2 outline-none focus:border-dorado/40"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-crema/80">Nombre de usuario</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              type="text"
              required
              className="rounded-2xl border border-crema/10 bg-black/20 px-4 py-2 outline-none focus:border-dorado/40"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-crema/80">Correo</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              className="rounded-2xl border border-crema/10 bg-black/20 px-4 py-2 outline-none focus:border-dorado/40"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-crema/80">Contraseña</span>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              className="rounded-2xl border border-crema/10 bg-black/20 px-4 py-2 outline-none focus:border-dorado/40"
            />
          </label>

          {error ? (
            <div className="text-sm text-red-500 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-xl">
              {error}
            </div>
          ) : null}

          <Button variant="gold" disabled={loading}>
            {loading ? 'Creando...' : 'Crear cuenta'}
          </Button>
        </form>

        <div className="mt-4 text-sm text-crema/70">
          ¿Ya tienes cuenta?{' '}
          <button
            className="text-dorado hover:underline font-semibold"
            type="button"
            onClick={() => navigate('/login')}
          >
            Iniciar sesión
          </button>
        </div>
      </div>
    </div>
  )
}

