import { useEffect, useRef } from 'react'

/** Calls `fn` every `ms` while the tab is visible, and once on return to it if a tick was missed. */
export function usePoll(fn: () => void, ms: number): void {
  const latest = useRef(fn)
  useEffect(() => { latest.current = fn })
  useEffect(() => {
    let missed = false
    const tick = () => {
      missed = document.hidden
      if (!missed) latest.current()
    }
    const onVisible = () => { if (missed) tick() }
    const timer = setInterval(tick, ms)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ms])
}
