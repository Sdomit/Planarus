import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { leave } from './leave'

// Open modals, oldest first. Only the last one answers Escape, so a picker
// opened over a form closes alone instead of taking the form with it.
const stack: HTMLDialogElement[] = []

/** The one modal shell: a native <dialog>, so the browser supplies the focus
 *  trap, the inert page behind it, the top layer and focus return on close.
 *  Children keep the .modal-header / .modal-body / .modal-footer markup.
 *  Mark the field that should receive focus with `data-autofocus`; React's
 *  autoFocus runs before the dialog is open and is ignored. */
export function Modal({ onClose, labelledBy, className = '', style, backdropClose = true, children }: {
  onClose: () => void
  /** id of the element that titles the dialog. */
  labelledBy: string
  className?: string
  style?: CSSProperties
  /** False for dialogs showing something that cannot be shown again. */
  backdropClose?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  // Layout effect on both ends: the dialog must be open before any caller's
  // effect focuses a control inside it, and close() has to run while the node
  // is still attached or the browser will not hand focus back to the opener.
  useLayoutEffect(() => {
    const d = ref.current
    if (!d) return
    // jsdom implements neither showModal() nor close(); the attribute keeps the
    // content reachable under test.
    if (d.showModal) d.showModal(); else d.setAttribute('open', '')
    d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    stack.push(d)
    return () => {
      stack.splice(stack.indexOf(d), 1)
      d.close?.()
      leave(d)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || stack[stack.length - 1] !== ref.current) return
      // Stops the browser's own cancel, which would otherwise close a second time.
      e.preventDefault()
      closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <dialog
      ref={ref}
      className={`modal ${className}`.trim()}
      style={style}
      aria-labelledby={labelledBy}
      // Close requests that are not the Escape key (Android back, assistive tech).
      onCancel={e => { e.preventDefault(); onClose() }}
      // mousedown, not click: a text selection dragged out of the dialog must not
      // close it. The rect test excludes the dialog's own scrollbar and border.
      onMouseDown={e => {
        if (!backdropClose || e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
