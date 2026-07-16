import type { AppConfig, Contact, ScheduledMessage, Sequence } from '../types'
import { createId } from './storage'
import { fillTemplate, pickTemplate } from './templates'

export function clampToSendingWindow(date: Date, config: AppConfig): Date {
  const result = new Date(date)
  const hour = result.getHours()
  if (hour < config.heureDebut) {
    result.setHours(config.heureDebut, 0, 0, 0)
  } else if (hour >= config.heureFin) {
    result.setDate(result.getDate() + 1)
    result.setHours(config.heureDebut, 0, 0, 0)
  }
  return result
}

export function computeStepDate(
  startedAt: Date,
  dayOffset: number,
  hourOffset: number,
  config: AppConfig,
): Date {
  const d = new Date(startedAt)
  d.setDate(d.getDate() + dayOffset)
  d.setHours(d.getHours() + hourOffset)
  return clampToSendingWindow(d, config)
}

export function buildScheduledMessages(
  contact: Contact,
  sequence: Sequence,
  startedAt: Date,
  config: AppConfig,
): ScheduledMessage[] {
  return sequence.etapes.map((step) => {
    const scheduledAt = computeStepDate(startedAt, step.dayOffset, step.hourOffset, config)
    let message = step.messageCustom?.trim() || ''
    if (!message) {
      if (step.templateId) {
        // custom template id not looked up here; fall back to category/tone
      }
      const tpl = pickTemplate(step.categorie, step.ton)
      message = fillTemplate(tpl.contenu, contact, config.prenomUtilisateur)
    }
    return {
      id: createId('sched'),
      contactId: contact.id,
      sequenceId: sequence.id,
      stepId: step.id,
      scheduledAt: scheduledAt.toISOString(),
      message,
      status: 'pending' as const,
    }
  })
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function getTodayPending(
  messages: ScheduledMessage[],
  config: AppConfig,
  now = new Date(),
): ScheduledMessage[] {
  return messages
    .filter((m) => m.status === 'pending')
    .filter((m) => isSameDay(new Date(m.scheduledAt), now))
    .filter((m) => {
      const h = new Date(m.scheduledAt).getHours()
      return h >= config.heureDebut && h < config.heureFin
    })
    .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt))
}

export function getUpcoming(
  messages: ScheduledMessage[],
  days = 7,
  now = new Date(),
): ScheduledMessage[] {
  const end = new Date(now)
  end.setDate(end.getDate() + days)
  return messages
    .filter((m) => m.status === 'pending')
    .filter((m) => {
      const d = new Date(m.scheduledAt)
      return d >= now && d <= end
    })
    .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt))
}
