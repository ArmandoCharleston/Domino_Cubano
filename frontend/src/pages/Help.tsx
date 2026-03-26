import { motion } from 'framer-motion'
import { Button } from '../ui/Button'

export function Help() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Ayuda</h1>
          <p className="text-crema/70 mt-1">Reglas, FAQ y tutorial.</p>
        </div>
      </div>

      <div className="rounded-3xl border border-crema/10 bg-black/20 p-4">
        <h2 className="text-lg font-semibold">Reglas rápidas</h2>
        <p className="text-crema/70 text-sm mt-1">
          En fase 2 agregaremos ilustraciones y tutorial interactivo.
        </p>
        <div className="mt-4 flex gap-2">
          <Button variant="gold">Ver reglas</Button>
          <Button variant="outline">FAQ</Button>
        </div>
      </div>
    </motion.div>
  )
}

