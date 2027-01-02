'use client'

import { useState, useSyncExternalStore } from 'react'
import { saveFailed, subscribeSaveFailed } from '@/lib/saveGuard'

/** One warning per visit when the browser refuses a save (lib/saveGuard.ts).  */
export function SaveWarning() {
  const failed = useSyncExternalStore(subscribeSaveFailed, saveFailed, () => false)
  const [closed, setClosed] = useState(false)
  if (!failed || closed) return null
  return (
    <div className="update-toast save-warning" role="alert" data-testid="save-warning">
      <span>Your browser refused to save. Free up space or allow site storage, then try again.</span>
      <button type="button" onClick={() => setClosed(true)}>
        OK
      </button>
    </div>
  )
}
