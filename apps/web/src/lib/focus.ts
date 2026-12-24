/**
 * Keyboard focus restore. React removing or hiding the focused element drops focus to <body>, so the next Tab starts
 * over from the top of the page. Every helper here moves focus only when nothing else holds it (or what holds it is
 * about to close), so it never takes focus from a control the visitor moved to.
 */

/** True when nothing usable holds focus: <body>, a removed node, or one that is no longer rendered. */
export function focusIsLost(doc: Document = document): boolean {
  const el = doc.activeElement
  if (!el || el === doc.body || !el.isConnected) return true
  return el.checkVisibility?.() === false
}

export function focusIfLost(el: HTMLElement | null | undefined): void {
  if (el && focusIsLost(el.ownerDocument)) el.focus({ preventScroll: true })
}

/** For closing a menu from the keyboard: back to its trigger, unless focus is on something outside the menu. */
export function returnFocus(menu: Element | null, trigger: HTMLElement | null): void {
  if (!trigger) return
  const doc = trigger.ownerDocument
  if (focusIsLost(doc) || menu?.contains(doc.activeElement)) trigger.focus({ preventScroll: true })
}

// An import the visitor started replaces the control they used. The results claim focus once they are on screen.
let importPending = false

export function requestImportFocus(): void {
  importPending = true
}

export function cancelImportFocus(): void {
  importPending = false
}

/** Ref callback for the results' heading. Does nothing on a page load, where no import asked for focus. */
export function claimImportFocus(el: HTMLElement | null): void {
  if (!el || !importPending) return
  importPending = false
  focusIfLost(el)
}
