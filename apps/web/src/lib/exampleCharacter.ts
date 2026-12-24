import { BASE_PATH } from './basePath'

/** The build behind "Try an example character": one with real fixes to show. Kept as an id, so the build list stays out of the import box. */
export const EXAMPLE_BUILD_ID = 'oracle-detonate-dead-90'
export const EXAMPLE_CODE_PATH = `/examples/${EXAMPLE_BUILD_ID}.code.txt`

let exampleCode: string | null = null

/** The example's Path of Building code, or null when it can't be fetched. */
export async function fetchExampleCode(): Promise<string | null> {
  try {
    const res = await fetch(`${BASE_PATH}${EXAMPLE_CODE_PATH}`)
    if (!res.ok) return null
    exampleCode = (await res.text()).trim()
    return exampleCode
  } catch {
    return null
  }
}

/** True when `code` is the example fetched on this visit. */
export const isExampleCode = (code: string | null): boolean => code !== null && code === exampleCode
