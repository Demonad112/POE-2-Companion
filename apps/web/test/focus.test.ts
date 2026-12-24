import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cancelImportFocus, claimImportFocus, focusIfLost, focusIsLost, requestImportFocus, returnFocus } from '@/lib/focus'

const body = {}
function doc(active: unknown) {
  return { body, activeElement: active } as unknown as Document
}
const node = (over: Record<string, unknown> = {}) => ({ isConnected: true, ...over })
function target(active: unknown) {
  const focus = vi.fn()
  return { focus, el: { focus, ownerDocument: doc(active) } as unknown as HTMLElement }
}

describe('focusIsLost', () => {
  it('counts body, nothing, removed and hidden elements as lost', () => {
    expect(focusIsLost(doc(body))).toBe(true)
    expect(focusIsLost(doc(null))).toBe(true)
    expect(focusIsLost(doc(node({ isConnected: false })))).toBe(true)
    expect(focusIsLost(doc(node({ checkVisibility: () => false })))).toBe(true)
  })

  it('leaves a visible control alone', () => {
    expect(focusIsLost(doc(node({ checkVisibility: () => true })))).toBe(false)
  })
})

describe('focusIfLost', () => {
  it('focuses only when focus is lost', () => {
    const lost = target(body)
    focusIfLost(lost.el)
    expect(lost.focus).toHaveBeenCalledOnce()
    const held = target(node())
    focusIfLost(held.el)
    expect(held.focus).not.toHaveBeenCalled()
  })
})

describe('returnFocus', () => {
  const inside = node()
  const menu = { contains: (n: unknown) => n === inside } as unknown as Element

  it('returns to the trigger from inside the menu', () => {
    const t = target(inside)
    returnFocus(menu, t.el)
    expect(t.focus).toHaveBeenCalledOnce()
  })

  it('does not take focus from a control outside the menu', () => {
    const t = target(node())
    returnFocus(menu, t.el)
    expect(t.focus).not.toHaveBeenCalled()
  })
})

describe('claimImportFocus', () => {
  beforeEach(cancelImportFocus)

  it('does nothing on a page load', () => {
    const t = target(body)
    claimImportFocus(t.el)
    expect(t.focus).not.toHaveBeenCalled()
  })

  it('focuses the results once after an import', () => {
    requestImportFocus()
    const t = target(body)
    claimImportFocus(t.el)
    claimImportFocus(t.el)
    expect(t.focus).toHaveBeenCalledOnce()
  })
})
