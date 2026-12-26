import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Icon } from './Icon'
import { leaveRef } from './leave'

export interface QuickNavItem<V extends string> { view: V; label: string; group: string; sub: string }

/** The topbar "Go to a view" box. Its own component so typing re-renders this and not the open panel. */
export function QuickNav<V extends string>({ items, current, onNavigate }: {
  items: QuickNavItem<V>[]
  current: V
  onNavigate: (view: V) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = () => { setQuery(''); setOpen(false) }
  const go = (view: V) => { reset(); onNavigate(view) }
  useEffect(reset, [current])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  const results = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return []
    return items.filter(item =>
      `${item.label} ${item.group} ${item.sub}`.toLowerCase().includes(text),
    ).slice(0, 6)
  }, [query, items])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      reset()
      event.currentTarget.blur()
    } else if (event.key === 'Enter' && results[0]) {
      event.preventDefault()
      go(results[0].view)
    }
  }

  return (
    <div className="ab-search-wrap">
      <label className="ab-search">
        <Icon name="search" className="ic-14" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder="Go to a view…"
          aria-label="Quick navigation"
          aria-expanded={open && Boolean(query.trim())}
          aria-controls="ab-search-results"
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onBlur={event => {
            const wrap = event.currentTarget.closest('.ab-search-wrap')
            if (!wrap?.contains(event.relatedTarget as Node | null)) setOpen(false)
          }}
          onChange={event => { setQuery(event.target.value); setOpen(true) }}
          onKeyDown={handleKeyDown}
        />
        <kbd>{typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'}</kbd>
      </label>
      {open && query.trim() && (
        <div className="ab-search-results" ref={leaveRef} id="ab-search-results" aria-label="Quick navigation results">
          {results.length === 0 ? (
            <div className="ab-search-empty">No matching view</div>
          ) : results.map(result => (
            <button key={result.view} type="button" onClick={() => go(result.view)}>
              <span>{result.label}</span>
              <small>{result.group}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
