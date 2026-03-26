import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle, Send, X } from 'lucide-react'
import { Button } from '../../ui/Button'

export type ChatMessage = {
  id: string
  text: string
  sender: 'local' | 'rival'
  at: number
}

const QUICK_EMOJIS = ['😀', '😂', '🥳', '👍', '👎', '🎲', '🔥', '🇨🇺', '👏', '💯', '❤️', '🍀']

type Props = {
  vsAi: boolean
  gameId: string | null
}

export function TableChat({ vsAi, gameId }: Props) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sendAsRival, setSendAsRival] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages([])
    setDraft('')
    setOpen(false)
  }, [gameId])

  useEffect(() => {
    if (!listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, open])

  const send = useCallback(() => {
    const t = draft.trim()
    if (!t || !gameId) return
    const sender = !vsAi && sendAsRival ? 'rival' : 'local'
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        text: t,
        sender,
        at: Date.now(),
      },
    ])
    setDraft('')
  }, [draft, gameId, sendAsRival, vsAi])

  const appendEmoji = useCallback((e: string) => {
    setDraft((d) => d + e)
  }, [])

  return (
    <div className="absolute bottom-3 right-3 z-30 flex flex-col items-end gap-2 pointer-events-none">
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className="pointer-events-auto w-[min(92vw,380px)] rounded-2xl border border-dorado/35 bg-black/90 backdrop-blur-md shadow-domino overflow-hidden flex flex-col max-h-[min(55vh,420px)]"
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-crema/10 bg-black/40">
              <span className="text-sm font-semibold text-crema">Chat de mesa</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-crema/70 hover:text-crema hover:bg-white/10"
                aria-label="Cerrar chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={listRef}
              className="flex-1 min-h-[140px] max-h-[240px] overflow-y-auto px-3 py-2 space-y-2 text-sm"
            >
              {messages.length === 0 ? (
                <p className="text-crema/50 text-xs py-4 text-center">
                  Escribe un mensaje o elige un emoji. Sin partida online aún: el chat es solo en este dispositivo.
                  {!vsAi ? ' Marca “Enviar como rival” para simular al otro jugador.' : ''}
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.sender === 'local'
                        ? 'text-right text-crema/95'
                        : 'text-left text-crema/80'
                    }
                  >
                    <span className="text-[10px] uppercase tracking-wide text-dorado/90 block mb-0.5">
                      {m.sender === 'local' ? 'Tú' : 'Rival'}
                    </span>
                    <span className="inline-block rounded-xl px-3 py-2 bg-white/10 border border-crema/10 break-words text-left max-w-full">
                      {m.text}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="px-2 py-2 border-t border-crema/10 flex flex-wrap gap-1">
              {QUICK_EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => appendEmoji(e)}
                  className="text-lg leading-none p-1.5 rounded-lg hover:bg-white/10 transition"
                  title={e}
                >
                  {e}
                </button>
              ))}
            </div>

            {!vsAi ? (
              <label className="flex items-center gap-2 px-3 py-1.5 text-xs text-crema/70 cursor-pointer select-none border-t border-crema/5">
                <input
                  type="checkbox"
                  checked={sendAsRival}
                  onChange={(ev) => setSendAsRival(ev.target.checked)}
                  className="rounded border-crema/30"
                />
                Enviar como rival (misma mesa, 2 humanos)
              </label>
            ) : null}

            <div className="flex gap-2 p-2 pt-1 border-t border-crema/10">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
                placeholder="Mensaje o emoji…"
                className="flex-1 min-w-0 rounded-xl bg-black/50 border border-crema/15 px-3 py-2 text-sm text-crema placeholder:text-crema/35 focus:outline-none focus:border-dorado/50"
              />
              <Button type="button" variant="gold" className="shrink-0 px-3" onClick={send} disabled={!draft.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-dorado/40 bg-black/80 text-crema px-4 py-2.5 shadow-domino backdrop-blur-md hover:border-dorado/60 hover:bg-black/90 transition"
      >
        <MessageCircle className="w-5 h-5 text-dorado" />
        <span className="text-sm font-medium">Chat</span>
        {messages.length > 0 ? (
          <span className="text-[10px] rounded-full bg-dorado/30 px-2 py-0.5">{messages.length}</span>
        ) : null}
      </button>
    </div>
  )
}
