import { useState } from 'react'
import { CalendarPlus, Plus, Trash2, Link2 } from 'lucide-react'
import type { AppConfig, Contact, MessageTone, Sequence, SequenceStep, TemplateCategory } from '../types'
import { CATEGORY_LABELS, TONE_LABELS } from '../types'
import { createId } from '../utils/storage'
import { buildScheduledMessages } from '../utils/schedule'

interface Props {
  sequences: Sequence[]
  contacts: Contact[]
  config: AppConfig
  onSequencesChange: (sequences: Sequence[]) => void
  onAssignSequence: (
    contactId: string,
    sequenceId: string,
    startedAt: string,
    messages: ReturnType<typeof buildScheduledMessages>,
  ) => void
}

const emptyStep = (): SequenceStep => ({
  id: createId('step'),
  label: 'Nouvelle étape',
  dayOffset: 0,
  hourOffset: 0,
  categorie: 'premier_message',
  ton: 'leger',
  messageCustom: '',
})

export function SequenceScheduler({
  sequences,
  contacts,
  config,
  onSequencesChange,
  onAssignSequence,
}: Props) {
  const [selectedId, setSelectedId] = useState(sequences[0]?.id ?? '')
  const [assignContactId, setAssignContactId] = useState('')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 16)
  })

  const selected = sequences.find((s) => s.id === selectedId)

  function updateSequence(id: string, patch: Partial<Sequence>) {
    onSequencesChange(sequences.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function updateStep(seqId: string, stepId: string, patch: Partial<SequenceStep>) {
    onSequencesChange(
      sequences.map((s) =>
        s.id !== seqId
          ? s
          : {
              ...s,
              etapes: s.etapes.map((e) => (e.id === stepId ? { ...e, ...patch } : e)),
            },
      ),
    )
  }

  function addSequence() {
    const seq: Sequence = {
      id: createId('seq'),
      nom: 'Nouvelle séquence',
      description: '',
      createdAt: new Date().toISOString(),
      etapes: [emptyStep()],
    }
    onSequencesChange([...sequences, seq])
    setSelectedId(seq.id)
  }

  function deleteSequence(id: string) {
    if (!confirm('Supprimer cette séquence ?')) return
    const next = sequences.filter((s) => s.id !== id)
    onSequencesChange(next)
    setSelectedId(next[0]?.id ?? '')
  }

  function handleAssign() {
    if (!selected || !assignContactId) {
      alert('Choisissez une séquence et un contact.')
      return
    }
    const contact = contacts.find((c) => c.id === assignContactId)
    if (!contact) return
    const startedAt = new Date(startDate)
    const messages = buildScheduledMessages(contact, selected, startedAt, config)
    onAssignSequence(contact.id, selected.id, startedAt.toISOString(), messages)
    alert(
      `${messages.length} message(s) planifié(s) pour ${contact.prenom}. Consultez le tableau de bord.`,
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Planificateur de séquences</h2>
          <p className="text-sm text-slate-500">
            Créez des campagnes multi-étapes et assignez-les à vos contacts.
          </p>
        </div>
        <button
          type="button"
          onClick={addSequence}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Nouvelle séquence
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-line bg-white p-2 shadow-sm">
          <ul className="space-y-1">
            {sequences.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left text-sm transition ${
                    selectedId === s.id
                      ? 'bg-brand-50 font-medium text-brand-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>{s.nom}</div>
                  <div className="text-xs text-slate-400">{s.etapes.length} étape(s)</div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {selected ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-3">
                  <input
                    value={selected.nom}
                    onChange={(e) => updateSequence(selected.id, { nom: e.target.value })}
                    className="input text-lg font-semibold"
                  />
                  <textarea
                    value={selected.description}
                    onChange={(e) =>
                      updateSequence(selected.id, { description: e.target.value })
                    }
                    rows={2}
                    placeholder="Description…"
                    className="input"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => deleteSequence(selected.id)}
                  className="rounded-lg border border-danger-50 p-2 text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {selected.etapes.map((step, index) => (
                <div
                  key={step.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-sm"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                      Étape {index + 1}
                    </span>
                    {selected.etapes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSequence(selected.id, {
                            etapes: selected.etapes.filter((e) => e.id !== step.id),
                          })
                        }
                        className="text-xs text-red-500 hover:underline"
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-sm sm:col-span-2">
                      <span className="font-medium text-slate-700">Libellé</span>
                      <input
                        value={step.label}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, { label: e.target.value })
                        }
                        className="input"
                      />
                    </label>
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium text-slate-700">Jour (+)</span>
                      <input
                        type="number"
                        min={0}
                        value={step.dayOffset}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, {
                            dayOffset: Number(e.target.value),
                          })
                        }
                        className="input"
                      />
                    </label>
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium text-slate-700">Heure (+)</span>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={step.hourOffset}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, {
                            hourOffset: Number(e.target.value),
                          })
                        }
                        className="input"
                      />
                    </label>
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium text-slate-700">Catégorie</span>
                      <select
                        value={step.categorie}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, {
                            categorie: e.target.value as TemplateCategory,
                          })
                        }
                        className="input"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-sm">
                      <span className="font-medium text-slate-700">Ton</span>
                      <select
                        value={step.ton}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, {
                            ton: e.target.value as MessageTone,
                          })
                        }
                        className="input"
                      >
                        {Object.entries(TONE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1 text-sm sm:col-span-2">
                      <span className="font-medium text-slate-700">
                        Message personnalisé (optionnel)
                      </span>
                      <textarea
                        value={step.messageCustom ?? ''}
                        onChange={(e) =>
                          updateStep(selected.id, step.id, {
                            messageCustom: e.target.value,
                          })
                        }
                        rows={2}
                        placeholder="Laissez vide pour un template auto selon catégorie/ton"
                        className="input"
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateSequence(selected.id, {
                    etapes: [...selected.etapes, emptyStep()],
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
                Ajouter une étape
              </button>
            </div>

            <div className="rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
              <h3 className="mb-3 flex items-center gap-2 font-medium text-brand-900">
                <Link2 className="h-4 w-4" />
                Assigner à un contact
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={assignContactId}
                  onChange={(e) => setAssignContactId(e.target.value)}
                  className="input"
                >
                  <option value="">— Contact —</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.prenom} {c.nom}
                    </option>
                  ))}
                </select>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input"
                />
                <button
                  type="button"
                  onClick={handleAssign}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Planifier
                </button>
              </div>
              <p className="mt-2 text-xs text-brand-800/70">
                Les horaires seront ajustés entre {config.heureDebut}h et {config.heureFin}h
                selon votre configuration.
              </p>
            </div>
          </div>
        ) : (
          <p className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-slate-500">
            Créez une séquence pour commencer.
          </p>
        )}
      </div>
    </div>
  )
}
