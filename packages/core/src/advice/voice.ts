/**
 * CHAR-14: core writes its advice to the player ("your amulet"). On a sample or pasted build the same sentence is about
 * someone else's character, so "your" becomes "this build" or "the". Wording only: no figure changes.
 */
export function buildVoice(text: string): string {
  return text
    .replace(/\b(Y|y)our (?:own )?build\b/g, (_, y: string) => (y === 'Y' ? 'This build' : 'this build'))
    .replace(/\b(Y|y)our\b/g, (_, y: string) => (y === 'Y' ? 'The' : 'the'))
}
