// arc/ai/planGenerator.ts

import { ChatPromptTemplate } from '@langchain/core/prompts'
import { ChatOpenAI } from '@langchain/openai'
import { prisma } from '../prisma'
import { ENV } from '../env'
import {
  WorkoutPlanSchema,
  MealPlanSchema,
  WorkoutPlan,
  MealPlan
} from './schemas'

type PlanKind = 'workout' | 'meal'

const SYSTEM = `
You are a careful, empathetic fitness+nutrition planner for postpartum users.
- Prioritize safety (pelvic floor, diastasis recti).
- Keep workouts low-impact and progressive; include rest/mobility days.
- For breastfeeding, ensure adequate calories/hydration; avoid extreme deficits.
- Return STRICT JSON only that matches the schema.
`

const USER_TEMPLATE = `
Generate a {kind} plan for {lengthDays} days.

User Profile:
- Age: {age}
- Weight: {weight}
- Goal Type: {goalType}
- Goal Weight: {goalWeight}
- Postpartum: {postpartum}
- Breastfeeding: {breastfeeding}
- Notes: prefer simple meals and ~30-min workouts

Constraints:
- Workouts ~20–30 minutes.
- Meals simple (≤ 6 ingredients) and high protein.
- Balanced macros; avoid very low calories for breastfeeding.
- Days must be numbered 1..{lengthDays} with no gaps.
Return only JSON.
`

export async function generatePlanForUser(opts: {
  userId: string
  kind: 'workout'
  lengthDays: number
}): Promise<WorkoutPlan>

export async function generatePlanForUser(opts: {
  userId: string
  kind: 'meal'
  lengthDays: number
}): Promise<MealPlan>

export async function generatePlanForUser(opts: {
  userId: string
  kind: 'workout' | 'meal'
  lengthDays: number
}): Promise<WorkoutPlan | MealPlan> {
  const user = await prisma.user.findUnique({ where: { id: opts.userId } })
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 })

  const base = new ChatOpenAI({
    apiKey: ENV.OPENAI_API_KEY,
    model: 'gpt-4o-mini',
    temperature: 0.4
  })

  const prompt = ChatPromptTemplate.fromMessages([
    ['system', SYSTEM],
    ['human', USER_TEMPLATE]
  ])

  const inputs = {
    kind: opts.kind,
    lengthDays: String(opts.lengthDays),
    age: user.age ?? 'unknown',
    weight: user.weight ?? 'unknown',
    goalType: user.goalType ?? 'weight_loss',
    goalWeight: user.goalWeight ?? 'unknown',
    postpartum: user.postpartum ? 'yes' : 'no',
    breastfeeding: user.breastfeeding ? 'yes' : 'no'
  }

  try {
    if (opts.kind === 'workout') {
      // ✅ Ask model to return JSON matching WorkoutPlanSchema
      const structured = base.withStructuredOutput(WorkoutPlanSchema)
      const chain = prompt.pipe(structured)
      const plan = await chain.invoke(inputs) // typed as WorkoutPlan
      return plan
    } else {
      // ✅ Ask model to return JSON matching MealPlanSchema
      const structured = base.withStructuredOutput(MealPlanSchema)
      const chain = prompt.pipe(structured)
      const plan = await chain.invoke(inputs) // typed as MealPlan
      return plan
    }
  } catch (err) {
    console.error('[AI] plan generation failed, fallback:', err)
    // Safe fallbacks so you can keep moving in dev
    if (opts.kind === 'workout') {
      const days = Array.from({ length: opts.lengthDays }, (_, i) => i + 1)
      const fallback: WorkoutPlan = {
        kind: 'workout',
        days: days.map((d) => ({
          day: d,
          title: `Day ${d} – Gentle Core & Walk`,
          details:
            d % 4 === 0
              ? 'Mobility + breathing (20 min)'
              : 'Pelvic tilts, glute bridges, bird-dogs + 15–20 min walk',
          duration: 25
        }))
      }
      return fallback
    } else {
      const days = Array.from({ length: opts.lengthDays }, (_, i) => i + 1)
      const fallback: MealPlan = {
        kind: 'meal',
        days: days.map((d) => ({
          day: d,
          title: 'High-Protein Bowl',
          ingredients: ['chicken', 'rice', 'spinach', 'olive oil', 'lemon'],
          macros: { protein: 40, carbs: 45, fat: 12 }
        }))
      }
      return fallback
    }
  }
}
