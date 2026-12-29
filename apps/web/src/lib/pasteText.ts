/** Where to get a full code. Shared by every box that takes one. */
export const COPY_FULL_CODE =
  'Copy the full code from poe.ninja’s character page, or Import/Export, then Generate in the PoB2 app.'

/** For a paste shaped like a code that can't be decoded. */
export const CUT_OFF_CODE = `That code is cut off or damaged. ${COPY_FULL_CODE}`

/** A code or character that was read but failed to analyse. The raw error would mean nothing to a player. */
export const ANALYSE_FAILED = `Could not analyse that build. ${COPY_FULL_CODE}`

/** True when core couldn't decode the code itself, as opposed to failing later. */
export const isDecodeError = (err: Error): boolean => err.name === 'PobDecodeError'
