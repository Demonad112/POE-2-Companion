const TONE: Record<string, string> = { S: 'good', A: 'good', B: 'gold', C: 'warn', D: 'danger' }

/**
 * The one grade mark (CHAR-11): a letter in a gold-edged diamond, the same on the Overview, Defence, Gear and Compare.
 * `letter` is a grade, a range ("C–A", toned by its worst grade), or null when nothing was graded.
 */
export function GradeMark({ letter, size = 'md', label = 'Grade' }: { letter: string | null; size?: 'sm' | 'md' | 'lg'; /** Said before the letter: "Gear grade". */ label?: string }) {
  return (
    <span className="grade-mark" data-size={size} data-tone={letter ? TONE[letter[0]!] : undefined} data-range={letter && letter.length > 1 ? '' : undefined}>
      <span className="sr-only">{label} </span>
      <span data-seal-letter>{letter ?? '—'}</span>
    </span>
  )
}
