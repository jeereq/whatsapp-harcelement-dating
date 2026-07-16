import type { Contact, MessageTemplate, MessageTone, TemplateCategory } from '../types'

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  // Premier message
  {
    id: 'tpl_pm_1',
    titre: 'Accroche contexte',
    categorie: 'premier_message',
    ton: 'leger',
    contenu:
      'Salut {prenom} ! Content(e) qu’on se soit croisé(e)s via {contexte}. Qu’est-ce qui t’occupe en ce moment ?',
  },
  {
    id: 'tpl_pm_2',
    titre: 'Accroche intérêt',
    categorie: 'premier_message',
    ton: 'attentionne',
    contenu:
      'Hey {prenom}, j’ai vu que tu aimais {interet} — c’est pile dans mes trucs préférés. Tu as un spot ou un conseil à partager ?',
  },
  {
    id: 'tpl_pm_3',
    titre: 'Accroche humoristique',
    categorie: 'premier_message',
    ton: 'humoristique',
    contenu:
      'Salut {prenom} ! Je tentais un message ultra original… puis j’ai réalisé que « salut » fonctionne encore en 2026. Comment ça va ?',
  },
  {
    id: 'tpl_pm_4',
    titre: 'Accroche mystérieuse',
    categorie: 'premier_message',
    ton: 'mysterieux',
    contenu:
      'Hey {prenom}, j’ai l’impression qu’on a plus en commun que {contexte} le laisse croire. Tu veux tester cette théorie ?',
  },
  {
    id: 'tpl_pm_5',
    titre: 'Accroche directe',
    categorie: 'premier_message',
    ton: 'direct',
    contenu:
      'Salut {prenom}, ton profil m’a vraiment plu. Tu serais partant(e) pour un café cette semaine ?',
  },
  {
    id: 'tpl_pm_6',
    titre: 'Accroche confiante',
    categorie: 'premier_message',
    ton: 'confident',
    contenu:
      'Hey {prenom} ! Match {contexte}, vibe au top. Dis-moi : tu préfères les conversations longues ou les plans spontanés ?',
  },

  // Relance
  {
    id: 'tpl_rel_1',
    titre: 'Relance douce',
    categorie: 'relance',
    ton: 'leger',
    contenu:
      'Hey {prenom}, petit message au cas où le précédent se soit perdu dans les notifs. Tu as passé une bonne journée ?',
  },
  {
    id: 'tpl_rel_2',
    titre: 'Relance humour',
    categorie: 'relance',
    ton: 'humoristique',
    contenu:
      '{prenom}, je refais un passage discret — comme un DJ qui relance le même titre, mais en mieux. Dis-moi ce que tu as prévu ce week-end ?',
  },
  {
    id: 'tpl_rel_3',
    titre: 'Relance intérêt',
    categorie: 'relance',
    ton: 'attentionne',
    contenu:
      'Salut {prenom} ! Je pensais à {interet} et ça m’a rappelé notre échange. Tu as une actus sympa à partager ?',
  },
  {
    id: 'tpl_rel_4',
    titre: 'Relance mystérieuse',
    categorie: 'relance',
    ton: 'mysterieux',
    contenu:
      '{prenom}, j’avais une idée de conversation un peu inattendue… tu es dispo pour la découvrir ?',
  },
  {
    id: 'tpl_rel_5',
    titre: 'Relance courte',
    categorie: 'relance',
    ton: 'direct',
    contenu: 'Hey {prenom}, tu es encore dans le coin ? 🙂',
  },
  {
    id: 'tpl_rel_6',
    titre: 'Relance confiante',
    categorie: 'relance',
    ton: 'confident',
    contenu:
      'Salut {prenom}, je reprends contact sans filtre : j’aimerais vraiment continuer à te parler. Qu’est-ce qui te ferait plaisir comme sujet ?',
  },

  // Proposition RDV
  {
    id: 'tpl_rdv_1',
    titre: 'Café simple',
    categorie: 'proposition_rdv',
    ton: 'direct',
    contenu:
      '{prenom}, on passe au réel ? Un café cette semaine, un endroit calme, 45 minutes. Tu es plutôt en semaine ou week-end ?',
  },
  {
    id: 'tpl_rdv_2',
    titre: 'Plan autour d’un intérêt',
    categorie: 'proposition_rdv',
    ton: 'attentionne',
    contenu:
      'Et si on transformait notre passion pour {interet} en vrai plan ? Je connais un spot sympa — tu es partant(e) ?',
  },
  {
    id: 'tpl_rdv_3',
    titre: 'Invitation légère',
    categorie: 'proposition_rdv',
    ton: 'leger',
    contenu:
      'Hey {prenom}, envie d’un verre / café sans prise de tête ? Dis-moi un créneau qui te va et j’organise.',
  },
  {
    id: 'tpl_rdv_4',
    titre: 'Invitation humoristique',
    categorie: 'proposition_rdv',
    ton: 'humoristique',
    contenu:
      '{prenom}, proposition officielle : on teste si on s’entend aussi bien IRL qu’ici. Café, thé, ou smoothie de champion ?',
  },
  {
    id: 'tpl_rdv_5',
    titre: 'Invitation confiante',
    categorie: 'proposition_rdv',
    ton: 'confident',
    contenu:
      'Je sens une bonne vibe, {prenom}. Je te propose un vrai rendez-vous cette semaine — tu me dis ton jour préféré ?',
  },
  {
    id: 'tpl_rdv_6',
    titre: 'Invitation mystérieuse',
    categorie: 'proposition_rdv',
    ton: 'mysterieux',
    contenu:
      '{prenom}, j’ai un plan discret en tête (rien de compliqué, promis). Tu me fais confiance pour le détail ?',
  },

  // Après RDV
  {
    id: 'tpl_apres_1',
    titre: 'Remerciement chaud',
    categorie: 'apres_rdv',
    ton: 'attentionne',
    contenu:
      'Merci pour ce moment, {prenom}. J’ai passé un super temps avec toi — on remet ça bientôt ?',
  },
  {
    id: 'tpl_apres_2',
    titre: 'Suite humoristique',
    categorie: 'apres_rdv',
    ton: 'humoristique',
    contenu:
      '{prenom}, bilan officiel : le rendez-vous mérite une saison 2. Tu as un créneau pour le prochain épisode ?',
  },
  {
    id: 'tpl_apres_3',
    titre: 'Suite directe',
    categorie: 'apres_rdv',
    ton: 'direct',
    contenu:
      'Hey {prenom}, j’ai vraiment apprécié te voir. On se revoit cette semaine ?',
  },
  {
    id: 'tpl_apres_4',
    titre: 'Suite légère',
    categorie: 'apres_rdv',
    ton: 'leger',
    contenu:
      'Salut {prenom} ! Petite pensée après notre sortie — tu es rentré(e) tranquillement ?',
  },

  // Compliment
  {
    id: 'tpl_comp_1',
    titre: 'Compliment vibe',
    categorie: 'compliment',
    ton: 'attentionne',
    contenu:
      '{prenom}, j’aime vraiment ta façon d’être — naturelle et intéressante. Ça donne envie d’en savoir plus.',
  },
  {
    id: 'tpl_comp_2',
    titre: 'Compliment intérêt',
    categorie: 'compliment',
    ton: 'leger',
    contenu:
      'Petit aparté : ton truc avec {interet}, c’est clairement un point bonus. Tu m’en parles un peu ?',
  },
  {
    id: 'tpl_comp_3',
    titre: 'Compliment confiant',
    categorie: 'compliment',
    ton: 'confident',
    contenu:
      '{prenom}, franchement, tu as une énergie rare. J’avais envie de te le dire clairement.',
  },
  {
    id: 'tpl_comp_4',
    titre: 'Compliment humoristique',
    categorie: 'compliment',
    ton: 'humoristique',
    contenu:
      'OK {prenom}, j’avoue : ton profil m’a fait sourire plus longtemps que ce que j’admettrais en public.',
  },
]

export function fillTemplate(
  template: string,
  contact: Pick<Contact, 'prenom' | 'nom' | 'contexte' | 'interets' | 'notes'>,
  userPrenom?: string,
): string {
  const interet =
    contact.interets[Math.floor(Math.random() * Math.max(contact.interets.length, 1))] ||
    'tes passions'
  return template
    .replaceAll('{prenom}', contact.prenom)
    .replaceAll('{nom}', contact.nom || contact.prenom)
    .replaceAll('{contexte}', contact.contexte || 'notre rencontre')
    .replaceAll('{interet}', interet)
    .replaceAll('{notes}', contact.notes || '')
    .replaceAll('{moi}', userPrenom || 'moi')
}

export function pickTemplate(
  categorie: TemplateCategory,
  ton?: MessageTone,
): MessageTemplate {
  const filtered = MESSAGE_TEMPLATES.filter(
    (t) => t.categorie === categorie && (!ton || t.ton === ton),
  )
  const pool = filtered.length ? filtered : MESSAGE_TEMPLATES.filter((t) => t.categorie === categorie)
  return pool[Math.floor(Math.random() * pool.length)] ?? MESSAGE_TEMPLATES[0]
}

export function generateFromTemplate(
  contact: Contact,
  categorie: TemplateCategory,
  ton: MessageTone,
  userPrenom?: string,
): string {
  const tpl = pickTemplate(categorie, ton)
  return fillTemplate(tpl.contenu, contact, userPrenom)
}
