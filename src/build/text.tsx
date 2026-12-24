import { Fragment, type ReactNode } from 'react'
import { words } from './search'

export const nameOf = (c: { name: string }): string => c.name.trim() || 'Unnamed character'

/** Ability text with [setup text] in bold, as on the official sheet. */
export const Ability = ({ text }: { text: string }): ReactNode =>
  text.trim() ? text.split(/(\[[^\]]+\])/).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part)) : <span className="build-missing">No ability yet</span>

/** Marks the searched words. */
export const Matched = ({ text, query }: { text: string; query: string }): ReactNode => {
  const terms = words(query).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’‘]"))
  if (!terms.length) return text
  return text.split(new RegExp(`(${terms.join('|')})`, 'gi')).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}

/** Storyteller text: *CAPS* are info tokens, :reminder: means "place a reminder token". */
export const NightText = ({ text }: { text: string }): ReactNode =>
  text.split(/(\*[^*]+\*|:reminder:)/).map((part, i) => {
    if (part === ':reminder:') return <span key={i} className="build-reminder-mark" role="img" aria-label="Place a reminder token" title="Place a reminder token" />
    return i % 2 ? <b key={i} className="build-info-token">{part.slice(1, -1)}</b> : <Fragment key={i}>{part}</Fragment>
  })
