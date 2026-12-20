'use client'

import { createContext, useContext } from 'react'

/**
 * Which Character slot a subtree renders. The reference slot (B5) reuses the personal analysis UI but must never
 * write the personal character's saved data (health record, item plans, targets, history, recents), so anything
 * that saves on its own checks this first.
 */
export type CharacterSlot = 'personal' | 'reference'

export const CharacterSlotContext = createContext<CharacterSlot>('personal')

export const useCharacterSlot = (): CharacterSlot => useContext(CharacterSlotContext)
