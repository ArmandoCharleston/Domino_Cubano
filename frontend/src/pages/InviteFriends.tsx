import { motion } from 'framer-motion'
import { Button } from '../ui/Button'

export function InviteFriends() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Invitar Amigos</h1>
          <p className="text-crema/70 mt-1">Sistema de amigos e invitaciones.</p>
        </div>
      </div>

      <div className="rounded-3xl border border-crema/10 bg-black/20 p-4">
        <h2 className="text-lg font-semibold">Envío de invitación</h2>
        <p className="text-crema/70 text-sm mt-1">
          Próximamente: buscar por username o email.
        </p>

        <div className="mt-4 flex gap-2">
          <Button variant="gold">Enviar</Button>
          <Button variant="ghost">Solicitudes</Button>
        </div>
      </div>
    </motion.div>
  )
}

