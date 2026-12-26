// Counts state-changing requests, once when each starts and once when it ends, so
// a read can tell whether a write overlapped it.
let count = 0
const listeners: (() => void)[] = []

export const writeCount = (): number => count

export function onWrite(listener: () => void): void {
  listeners.push(listener)
}

export function noteWrite(): void {
  count++
  for (const listener of listeners) listener()
}
