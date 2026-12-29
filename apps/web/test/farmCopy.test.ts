/**
 * HG1-9 farm copy: the strategy's own rating is "Farm risk" everywhere.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const src = (p: string) => readFileSync(fileURLToPath(new URL(`../src/${p}`, import.meta.url)), 'utf8')

describe('farm copy', () => {
  it('labels the strategy rating "Farm risk" on the farm tiles, not "Danger"', () => {
    const decide = src('components/farm/DecideStep.tsx')
    expect(decide).toContain('label="Farm risk" value={s.risk}')
    expect(decide).not.toContain('label="Danger" value={s.risk}')
  })
})
