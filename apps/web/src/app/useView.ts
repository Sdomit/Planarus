import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { onWrite, writeCount } from '../api/writes'

// The last data each view showed, so coming back to it paints at once and then
// refreshes. In memory only, and any write drops all of it: a snapshot taken
// before an edit would show the old value for a moment.
const snapshots = new Map<string, unknown>()
onWrite(() => snapshots.clear())

export function clearSnapshots(): void {
  snapshots.clear()
}

/** Loads a view's data. `apply` receives it, first from the snapshot if there is one.
 *
 *  `loading` is true only when there is nothing to show yet, so a reload after an
 *  edit keeps the content on screen. A slower response for a previous `key` is
 *  dropped, as is one that overlapped a write, since it may predate that write. */
export function useView<T>(key: string, fetcher: () => Promise<T>, apply: (data: T) => void) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const fns = useRef({ fetcher, apply })
  const run = useRef(0)
  const shown = useRef<string | null>(null)
  useLayoutEffect(() => { fns.current = { fetcher, apply } })

  const reload = useCallback(async () => {
    const id = ++run.current
    const show = (data: T) => {
      shown.current = key
      fns.current.apply(data)
      setLoading(false)
    }
    setError(null)
    if (snapshots.has(key)) show(snapshots.get(key) as T)
    else if (shown.current !== key) setLoading(true)
    try {
      for (;;) {
        const before = writeCount()
        const data = await fns.current.fetcher()
        if (id !== run.current) return
        if (before !== writeCount()) continue
        snapshots.set(key, data)
        show(data)
        return
      }
    } catch (e) {
      if (id !== run.current) return
      setError(e instanceof Error ? e : new Error(String(e)))
      setLoading(false)
    }
  }, [key])

  useLayoutEffect(() => {
    const cancel = () => { run.current++ }
    void reload()
    return cancel
  }, [reload])

  return { loading, error, reload }
}
