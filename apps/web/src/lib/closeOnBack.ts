'use client'

import { useEffect } from 'react'

type Watcher = { onclose: (() => void) | null; destroy(): void }
type WatcherClass = new () => Watcher

/**
 * While a menu is open, Android's Back closes it instead of leaving the page. CloseWatcher does that without a history
 * entry, so choosing a link in the menu can't be undone by one. Browsers without it keep their usual Back.
 * Returns the cleanup.
 */
export function watchClose(close: () => void, Watch = (globalThis as { CloseWatcher?: WatcherClass }).CloseWatcher): () => void {
  if (!Watch) return () => {}
  const watcher = new Watch()
  watcher.onclose = close
  return () => watcher.destroy()
}

export function useCloseOnBack(open: boolean, close: () => void) {
  useEffect(() => (open ? watchClose(close) : undefined), [open, close])
}
