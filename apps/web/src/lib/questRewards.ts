'use client'

import { questRewardPlan, type QuestRewardPlan } from '@poe2/core'
import { loadPassiveTree } from './usePassiveTree'

// By the pasted code: the engine run and the item builder's edited copies of it must add the same rewards.
const plans = new Map<string, Promise<QuestRewardPlan>>()

/** What to add to `code` before PoB's engine calculates it (core `pob/quest-rewards.ts`). */
export function questRewardsFor(code: string): Promise<QuestRewardPlan> {
  let plan = plans.get(code)
  if (!plan) {
    plan = loadPassiveTree().then((tree) => questRewardPlan(code, tree))
    plans.set(code, plan)
    if (plans.size > 8) plans.delete(plans.keys().next().value!)
    plan.catch(() => plans.delete(code))
  }
  return plan
}
