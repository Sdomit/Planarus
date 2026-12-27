import { useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Modal } from './Modal'

// In-app replacements for window.confirm / window.prompt. Awaitable, so a call
// site keeps the shape it had: `if (!(await askConfirm(…))) return`.

function open<T>(render: (done: (value: T) => void) => ReactNode): Promise<T> {
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  return new Promise(resolve => {
    root.render(render(value => { root.unmount(); host.remove(); resolve(value) }))
  })
}

export function askConfirm({ title, body, action }: {
  title: string
  body?: string
  /** The verb on the confirming button, e.g. "Delete". */
  action: string
}): Promise<boolean> {
  return open<boolean>(done => (
    <Modal className="ask" labelledBy="ask-title" onClose={() => done(false)}>
      <div className="modal-header"><h2 className="modal-title" id="ask-title">{title}</h2></div>
      {body && <div className="modal-body">{body}</div>}
      <div className="modal-footer">
        <button type="button" className="btn btn-outline btn-sm" data-autofocus onClick={() => done(false)}>Cancel</button>
        <button type="button" className="btn btn-destructive btn-sm" onClick={() => done(true)}>{action}</button>
      </div>
    </Modal>
  ))
}

interface AskTextOptions {
  title: string
  action: string
  initial?: string
  placeholder?: string
  hint?: string
  /** Returns the problem with a value, or null when it is fine. */
  check?: (value: string) => string | null
}

/** Resolves to the trimmed text, or null when cancelled. */
export function askText(options: AskTextOptions): Promise<string | null> {
  return open<string | null>(done => <TextForm {...options} done={done} />)
}

function TextForm({ title, action, initial = '', placeholder, hint, check, done }: AskTextOptions & {
  done: (value: string | null) => void
}) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  return (
    <Modal className="ask" labelledBy="ask-title" onClose={() => done(null)}>
      <form onSubmit={e => {
        e.preventDefault()
        const problem = check?.(value.trim()) ?? null
        if (problem) setError(problem); else done(value.trim())
      }}>
        <div className="modal-header"><h2 className="modal-title" id="ask-title">{title}</h2></div>
        <div className="modal-body form-field">
          <input className={`input${error ? ' input-error' : ''}`} data-autofocus aria-labelledby="ask-title"
            aria-invalid={!!error} aria-describedby={error || hint ? 'ask-note' : undefined}
            value={value} placeholder={placeholder} onFocus={e => e.target.select()}
            onChange={e => { setValue(e.target.value); setError(null) }} />
          {error ? <p className="form-error" id="ask-note" role="alert">{error}</p>
            : hint && <p className="form-hint" id="ask-note">{hint}</p>}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => done(null)}>Cancel</button>
          <button type="submit" className="btn btn-solid btn-sm">{action}</button>
        </div>
      </form>
    </Modal>
  )
}
