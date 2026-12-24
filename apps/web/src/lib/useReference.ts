'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchCatalogReference, type AnalyzableBuild } from './catalogBuilds'
import {
  REFERENCE_ERROR_TEXT,
  clearReference,
  readReference,
  writeReference,
  type ReferenceBuild,
  type ReferenceError,
} from './referenceBuild'

/**
 * The build open beside the player's own character, shared by the Builds and Compare tabs. It lives in this tab's
 * session storage (lib/referenceBuild) and never in the personal character's data. Every load claims a turn, so a slow
 * one that finishes after a newer choice is dropped.
 */
export function useReference() {
  const [reference, setReference] = useState<ReferenceBuild | null>(null)
  const [readError, setReadError] = useState<ReferenceError | null>(null)
  // The last pasted build, so picking a listed one doesn't lose it while this page is open.
  const [pasted, setPasted] = useState<ReferenceBuild | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const turn = useRef(0)

  useEffect(() => {
    const r = readReference()
    /* eslint-disable react-hooks/set-state-in-effect -- reads session storage once, on mount */
    if (r.ok) {
      setReference(r.reference)
      if (r.reference?.source === 'manual') setPasted(r.reference)
    } else setReadError(r.error)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  /**
   * Claims the next load. The returned check is false once a later load or a close has started. A listed build still
   * loading loses its turn, so it stops counting as busy here: it returns early and never clears that itself.
   */
  const claim = useCallback(() => {
    const mine = ++turn.current
    setBusyId(null)
    return () => mine === turn.current
  }, [])

  /** Stores and opens a record. Returns the message to show when it was refused; the old build then stays open. */
  const open = useCallback((next: ReferenceBuild): string | null => {
    const written = writeReference(next)
    if (!written.ok) return REFERENCE_ERROR_TEXT[written.error]
    setReadError(null)
    setError(null)
    setReference(written.reference)
    if (written.reference?.source === 'manual') setPasted(written.reference)
    return null
  }, [])

  const openBuild = useCallback(
    async (build: AnalyzableBuild): Promise<boolean> => {
      const wanted = claim()
      setError(null)
      setBusyId(build.id)
      const got = await fetchCatalogReference(build)
      if (!wanted()) return false
      setBusyId(null)
      const failed = got.ok ? open(got.reference) : got.error
      if (failed) setError(failed)
      return failed === null
    },
    [claim, open],
  )

  const close = useCallback(() => {
    turn.current++
    setBusyId(null)
    const r = clearReference()
    if (!r.ok) return setError(REFERENCE_ERROR_TEXT[r.error])
    if (reference?.source !== 'catalog') setPasted(null)
    setReference(null)
    setReadError(null)
    setError(null)
  }, [reference])

  return { reference, readError, pasted, busyId, error, claim, open, openBuild, close }
}

export type ReferenceState = ReturnType<typeof useReference>
