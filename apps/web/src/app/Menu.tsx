import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { leaveRef } from './leave'
import { Icon } from './Icon'

/** A kebab (⋮) button that opens a dropdown of actions. Opening moves focus to
 *  the first item; arrows, Home and End move between items; Escape, Tab, an
 *  outside click or choosing an item closes it. Focus returns to the button
 *  whenever the keyboard closed it. */
export function Menu({ label = 'More actions', children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)

  const items = () => Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="menu"]:not([inert]) [role="menuitem"]:not(:disabled)') ?? [])

  useEffect(() => {
    if (!open) return
    items()[0]?.focus()
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  // Only take focus back if it is still in the menu: an action may already have
  // sent it somewhere, such as into the editor.
  const close = () => {
    if (ref.current?.contains(document.activeElement)) btnRef.current?.focus()
    setOpen(false)
  }

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') {
      // Handled here so a menu inside a modal closes alone.
      e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation()
      close()
      return
    }
    if (e.key === 'Tab') { setOpen(false); return }
    const list = items()
    const at = list.indexOf(document.activeElement as HTMLElement)
    const to = e.key === 'ArrowDown' ? (at + 1) % list.length
      : e.key === 'ArrowUp' ? (at - 1 + list.length) % list.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? list.length - 1
      : -1
    if (to < 0 || !list.length) return
    e.preventDefault()
    list[to].focus()
  }

  return (
    <div className="ab-menu" ref={ref} onKeyDown={onKeyDown}>
      <button ref={btnRef} type="button" className="ab-menu-btn2" aria-haspopup="menu" aria-expanded={open}
        aria-label={label} onClick={() => setOpen(v => !v)}>
        <Icon name="more" />
      </button>
      {open && (
        <div className="ab-menu-pop" role="menu" ref={leaveRef} onClick={close}>
          {children}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ onClick, danger = false, children }: {
  onClick: () => void; danger?: boolean; children: ReactNode
}) {
  return (
    <button type="button" role="menuitem" className={`ab-menu-item${danger ? ' danger' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="ab-menu-label">{children}</div>
}
