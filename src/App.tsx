import { useEffect, useState } from 'react'
import {
  CalendarRange,
  HeartHandshake,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  Users,
} from 'lucide-react'
import type {
  AppConfig,
  Contact,
  Invitation,
  ScheduledMessage,
  Sequence,
} from './types'
import { loadAppData, saveAppData } from './utils/storage'
import {
  decodeInvitationPayload,
  parseInviteHash,
} from './utils/invitations'
import { Dashboard } from './components/Dashboard'
import { ContactManager } from './components/ContactManager'
import { MessageGenerator } from './components/MessageGenerator'
import { SequenceScheduler } from './components/SequenceScheduler'
import { ConfigPanel } from './components/ConfigPanel'
import { InvitationManager } from './components/InvitationManager'
import { InvitationPage } from './components/InvitationPage'

type Tab =
  | 'dashboard'
  | 'contacts'
  | 'generator'
  | 'sequences'
  | 'invitations'
  | 'config'

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'generator', label: 'Générateur', icon: MessageSquareText },
  { id: 'sequences', label: 'Séquences', icon: CalendarRange },
  { id: 'invitations', label: 'Invitations', icon: HeartHandshake },
  { id: 'config', label: 'Config', icon: Settings },
]

function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [sequences, setSequences] = useState<Sequence[]>([])
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessage[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [ready, setReady] = useState(false)
  const [inviteToken, setInviteToken] = useState<string | null>(() =>
    parseInviteHash(window.location.hash),
  )

  useEffect(() => {
    const data = loadAppData()
    setContacts(data.contacts)
    setSequences(data.sequences)
    setScheduledMessages(data.scheduledMessages)
    setInvitations(data.invitations)
    setConfig(data.config)
    setReady(true)
  }, [])

  useEffect(() => {
    const onHash = () => setInviteToken(parseInviteHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!ready || !config) return
    saveAppData({ contacts, sequences, scheduledMessages, invitations, config })
  }, [contacts, sequences, scheduledMessages, invitations, config, ready])

  if (inviteToken) {
    const payload = decodeInvitationPayload(inviteToken)
    if (!payload) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center text-slate-600">
          Lien d’invitation invalide ou expiré.
        </div>
      )
    }
    return (
      <InvitationPage
        invitation={payload}
        onRespond={(status) => {
          setInvitations((prev) =>
            prev.map((i) =>
              i.id === payload.id
                ? {
                    ...i,
                    status,
                    respondedAt: new Date().toISOString(),
                  }
                : i,
            ),
          )
        }}
      />
    )
  }

  if (!ready || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Chargement…
      </div>
    )
  }

  return (
    <div className="page-shell">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white shadow-sm shadow-brand-600/20">
              W
            </div>
            <div>
              <h1 className="text-base font-semibold text-ink sm:text-lg">
                Dating WhatsApp
              </h1>
              <p className="hidden text-xs text-muted sm:block">
                Générateur & planificateur de messages
              </p>
            </div>
          </div>
          <nav className="hidden items-center gap-1 lg:flex">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  tab === id
                    ? 'nav-active'
                    : 'text-muted hover:bg-brand-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-line/60 px-2 py-2 lg:hidden">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${
                tab === id
                  ? 'nav-active'
                  : 'text-muted hover:bg-brand-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'dashboard' && (
          <Dashboard
            contacts={contacts}
            sequences={sequences}
            scheduledMessages={scheduledMessages}
            config={config}
            onUpdateMessage={(id, patch) =>
              setScheduledMessages((prev) =>
                prev.map((m) => (m.id === id ? { ...m, ...patch } : m)),
              )
            }
          />
        )}
        {tab === 'contacts' && (
          <ContactManager contacts={contacts} onChange={setContacts} />
        )}
        {tab === 'generator' && (
          <MessageGenerator contacts={contacts} config={config} />
        )}
        {tab === 'sequences' && (
          <SequenceScheduler
            sequences={sequences}
            contacts={contacts}
            config={config}
            onSequencesChange={setSequences}
            onAssignSequence={(contactId, sequenceId, startedAt, messages) => {
              setContacts((prev) =>
                prev.map((c) =>
                  c.id === contactId
                    ? { ...c, sequenceId, sequenceStartedAt: startedAt, statut: 'actif' }
                    : c,
                ),
              )
              setScheduledMessages((prev) => [
                ...prev.filter(
                  (m) => !(m.contactId === contactId && m.status === 'pending'),
                ),
                ...messages,
              ])
              setTab('dashboard')
            }}
          />
        )}
        {tab === 'invitations' && (
          <InvitationManager
            invitations={invitations}
            contacts={contacts}
            config={config}
            onChange={setInvitations}
          />
        )}
        {tab === 'config' && (
          <ConfigPanel config={config} onChange={setConfig} />
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-muted">
        Invitations jouables · envoi WhatsApp local · données stockées sur votre machine.
      </footer>
    </div>
  )
}

export default App
