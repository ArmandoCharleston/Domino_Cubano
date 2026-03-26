import { motion } from 'framer-motion'
import { Button } from '../ui/Button'

export function Messages() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Mensajes</h1>
          <p className="text-crema/70 mt-1">Chat con amigos y notificaciones.</p>
        </div>
        <Button variant="outline">Nueva conversación</Button>
      </div>

      <div className="rounded-3xl border border-crema/10 bg-black/20 p-4">
        <div className="text-crema/70 text-sm">
          Chat en tiempo real (Socket.IO) en la fase 3.
        </div>
      </div>
    </motion.div>
  )
}

