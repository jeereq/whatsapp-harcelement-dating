import { useMemo, useState } from 'react'
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  SkipForward,
  Users,
  Clock3,
} from 'lucide-react'
import type { AppConfig, Contact, ScheduledMessage, Sequence } from '../types'
import { getTodayPending, getUpcoming } from '../utils/schedule'
import { copyToClipboard, sendOrOpenWhatsApp } from '../utils/whatsapp'
import { downloadTextFile, exportScheduleCsv } from '../utils/storage'

interface Props {
  contacts: Contact[]
  sequences: Sequence[]
  scheduledMessages: ScheduledMessage[]
  config: AppConfig
  onUpdateMessage: (id: string, patch: Partial<ScheduledMessage>) => void
}

export function Dashboard({
  contacts,
  sequences,
  scheduledMessages,
  config,
  onUpdateMessage,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [sendError, setSendError] = useState('')
  const [sendingId, setSendingId] = useState<string | null>(null)

  const today = useMemo(
    () => getTodayPending(scheduledMessages, config),
    [scheduledMessages, config],
  )
  const upcoming = useMemo(() => getUpcoming(scheduledMessages, 7), [scheduledMessages])
  const sentCount = scheduledMessages.filter((m) => m.status === 'sent').length
  const pendingCount = scheduledMessages.filter((m) => m.status === 'pending').length

  function contactOf(id: string) {
    return contacts.find((c) => c.id === id)
  }

  function sequenceOf(id: string) {
    return sequences.find((s) => s.id === id)
  }

  function markSent(msg: ScheduledMessage) {
    onUpdateMessage(msg.id, {
      status: 'sent',
      sentAt: new Date().toISOString(),
      message: editingId === msg.id ? draft : msg.message,
    })
    setEditingId(null)
  }

  async function handleOpen(msg: ScheduledMessage) {
    const contact = contactOf(msg.contactId)
    if (!contact) return
    const text = editingId === msg.id ? draft : msg.message
    if (editingId === msg.id) {
      onUpdateMessage(msg.id, { message: draft })
    }
    setSendError('')
    setSendingId(msg.id)
    try {
      const mode = await sendOrOpenWhatsApp(
        contact.telephone,
        text,
        config.sendMode === 'api',
      )
      if (mode === 'api') {
        markSent({ ...msg, message: text })
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Envoi impossible')
    } finally {
      setSendingId(null)
    }
  }

  function exportCsv() {
    const csv = exportScheduleCsv(scheduledMessages, contacts)
    downloadTextFile('planning-whatsapp.csv', csv, 'text/csv')
  }

  function exportJson() {
    downloadTextFile(
      'planning-whatsapp.json',
      JSON.stringify(scheduledMessages, null, 2),
      'application/json',
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Tableau de bord</h2>
          <p className="text-sm text-slate-500">
            Actions du jour et vue d’ensemble de votre planification.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users className="h-5 w-5 text-brand-600" />} label="Contacts" value={contacts.length} />
        <StatCard icon={<Clock3 className="h-5 w-5 text-warn-700" />} label="En attente" value={pendingCount} />
        <StatCard icon={<CheckCircle2 className="h-5 w-5 text-brand-500" />} label="Envoyés" value={sentCount} />
        <StatCard
          icon={<CalendarClock className="h-5 w-5 text-brand-700" />}
          label="À faire aujourd’hui"
          value={today.length}
        />
      </div>

      <section className="space-y-3">
        <h3 className="font-medium text-slate-900">Actions du jour</h3>
        {sendError && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{sendError}</p>
        )}
        {today.length === 0 ? (
          <EmptyState text="Aucun message à envoyer aujourd’hui dans votre fenêtre horaire." />
        ) : (
          <div className="space-y-3">
            {today.map((msg) => {
              const contact = contactOf(msg.contactId)
              const seq = sequenceOf(msg.sequenceId)
              const isEditing = editingId === msg.id
              const text = isEditing ? draft : msg.message
              return (
                <article
                  key={msg.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-sm"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">
                        {contact ? `${contact.prenom} ${contact.nom}` : 'Contact inconnu'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(msg.scheduledAt).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {seq ? ` · ${seq.nom}` : ''}
                        {contact ? ` · ${contact.telephone}` : ''}
                      </p>
                    </div>
                  </div>
                  {isEditing ? (
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      rows={3}
                      className="input mb-3"
                    />
                  ) : (
                    <p className="mb-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                      {msg.message}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleOpen(msg)}
                      disabled={sendingId === msg.id}
                      className="inline-flex items-center gap-2 rounded-xl bg-wa px-3 py-2 text-sm font-medium text-white hover:bg-wa-hover disabled:opacity-60"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {sendingId === msg.id
                        ? 'Envoi…'
                        : config.sendMode === 'api'
                          ? 'Envoyer'
                          : 'WhatsApp'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(text)
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-4 w-4" />
                      Copier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          onUpdateMessage(msg.id, { message: draft })
                          setEditingId(null)
                        } else {
                          setEditingId(msg.id)
                          setDraft(msg.message)
                        }
                      }}
                      className="rounded-xl border border-line px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      {isEditing ? 'Sauver' : 'Éditer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => markSent(msg)}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Marquer envoyé
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateMessage(msg.id, { status: 'skipped' })}
                      className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"
                    >
                      <SkipForward className="h-4 w-4" />
                      Ignorer
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-medium text-slate-900">Prochains 7 jours</h3>
        {upcoming.length === 0 ? (
          <EmptyState text="Aucune planification à venir. Assignez une séquence depuis le planificateur." />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm divide-y divide-slate-100">
            {upcoming.slice(0, 20).map((msg) => {
              const contact = contactOf(msg.contactId)
              return (
                <li key={msg.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {contact?.prenom ?? '—'} ·{' '}
                      {new Date(msg.scheduledAt).toLocaleString('fr-FR', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <p className="line-clamp-1 text-xs text-slate-500">{msg.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleOpen(msg)}
                    className="self-start rounded-lg border border-line px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Ouvrir
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: number
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
      <div className="mb-2">{icon}</div>
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  )
}
