export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Fade out an element React is about to unmount. Call it from a cleanup, while
 *  the node is still attached: once React has let go of the node it is put back,
 *  inert, for the length of the fade. State owners keep plain `{open && <X />}`
 *  and every way of closing gets the same exit. */
export function leave(node: HTMLElement) {
  const isDialog = node instanceof HTMLDialogElement
  const parent = isDialog ? document.body : node.parentElement
  const { scrollTop } = node
  queueMicrotask(() => {
    // Still connected: StrictMode's rehearsal unmount, not a real one.
    // Parent gone: the whole view changed, so there is nothing to fade over.
    // No animate(): jsdom.
    if (node.isConnected || !parent?.isConnected || !node.animate) return
    // A popover keeps the dialog in the top layer with its backdrop, without
    // making the page inert again.
    if (isDialog && !node.showPopover) return
    node.inert = true
    node.style.animation = 'none'
    node.style.pointerEvents = 'none'
    if (isDialog) node.popover = 'manual'
    parent.append(node)
    if (isDialog) node.showPopover()
    node.scrollTop = scrollTop

    const duration = isDialog ? 140 : 100
    const timing: KeyframeAnimationOptions = { duration, easing: 'ease-out', fill: 'forwards' }
    const shrink = isDialog && !reducedMotion()
    if (isDialog) node.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, pseudoElement: '::backdrop' })
    node.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: shrink ? 'scale(0.98)' : 'none' }], timing)
    // A timer, not onfinish: animations stop advancing while the page is not
    // being painted, and the node must go away regardless.
    setTimeout(() => node.remove(), duration)
  })
}

/** `ref={leaveRef}` on a menu or popover gives it that exit. */
export const leaveRef = (node: HTMLElement | null) => {
  if (node) return () => leave(node)
}
