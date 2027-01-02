'use client'

/**
 * "Back up saved characters" (F2): an opt-in file of history and recent imports. It says what is inside before the
 * download, and shows what a file would add before it adds it.
 */

import { useRef, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/shared/controls'
import {
  MAX_BACKUP_BYTES,
  buildCharacterBackup,
  mergeRecent,
  mergeSnapshots,
  parseCharacterBackup,
  restoreCharacters,
  type CharacterData,
} from '@/lib/characterBackup'
import { useLocalStore } from '@/lib/localStore'
import { recentCharacters } from '@/lib/recentCharacters'
import { getServerSnapshot, getSnapshot, setPersistedState, subscribe } from '@/lib/storage'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function CharacterBackup() {
  const { character } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const recent = useLocalStore(recentCharacters)
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<CharacterData | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  const snapshots = character.snapshots
  // One per history key (`account/name`), so two classes under one name are two characters.
  const names = [
    ...new Map([
      ...snapshots.map((s) => [s.key, s.key.slice(s.key.indexOf('/') + 1)] as const),
      ...recent.map((r) => [r.key, r.name] as const),
    ]).values(),
  ]
  const empty = !snapshots.length && !recent.length
  const preview = pending && { history: mergeSnapshots(snapshots, pending.snapshots), recent: mergeRecent(recent, pending.recent) }
  const full = preview ? preview.history.full + preview.recent.full : 0

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(buildCharacterBackup({ snapshots, recent }))], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `poe2-companion-characters-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ error: false, text: 'Saved characters written to a file.' })
  }

  const onFile = async (file: File | undefined) => {
    if (input.current) input.current.value = ''
    if (!file) return
    setPending(null)
    let result: ReturnType<typeof parseCharacterBackup>
    try {
      result = file.size > MAX_BACKUP_BYTES ? { ok: false, error: 'File is too large to be a character backup.' } : parseCharacterBackup(await file.text())
    } catch {
      result = { ok: false, error: 'The file could not be opened.' }
    }
    if (result.ok) {
      setMessage(null)
      setPending(result.data)
    } else setMessage({ error: true, text: `Nothing was changed. ${result.error}` })
  }

  const restore = async () => {
    if (!pending || busy) return
    setBusy(true)
    const error = await restoreCharacters(setPersistedState, pending)
    setBusy(false)
    setPending(null)
    setMessage(error ? { error: true, text: error } : { error: false, text: 'Added to this browser.' })
  }

  return (
    <details className="card mt-8 min-w-0 p-4" data-surface="data" data-testid="character-backup">
      <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-ink">Back up saved characters</summary>
      <div className="flex flex-col gap-3 pt-2 text-sm text-ink-dim">
        <p>
          The file holds your import history and recent characters: character names, their figures, and the saved Path of Building
          codes, which contain each whole build. Share it only with someone who may see all of that. Checklist, Atlas and Campaign
          progress have their own backup on the Checklist page.
        </p>
        <p className="break-words">
          {empty
            ? 'Nothing is saved in this browser yet.'
            : `In this browser: ${plural(names.length, 'character')} (${names.join(', ')}), ${plural(snapshots.length, 'history row')}, ${plural(recent.filter((r) => r.code || r.ninjaCode).length, 'saved code')}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportFile} disabled={empty}>
            Download file
          </Button>
          <Button onClick={() => input.current?.click()}>Restore from file</Button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label="Character backup file"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
        {preview ? (
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <p className="text-ink">
              This file adds {plural(preview.history.added, 'history row')} and {plural(preview.recent.added, 'recent character')}.
              Nothing already here is replaced.
              {full ? ` ${plural(full, 'row')} will not fit and stay only in the file.` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" disabled={busy || !(preview.history.added + preview.recent.added)} onClick={() => void restore()}>
                Add to this browser
              </Button>
              <Button onClick={() => setPending(null)}>Cancel</Button>
            </div>
          </div>
        ) : null}
        <p role="status" className={message?.error ? 'text-danger' : ''}>
          {message?.text}
        </p>
      </div>
    </details>
  )
}
