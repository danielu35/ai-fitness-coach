// src/ai/schemas.ts

import { z } from 'zod'

export const WorkoutDaySchema = z.object({
  day: z.number().int().min(1),
  title: z.string(),
  details: z.string(),
  duration: z.number().int().min(5).max(120)
})

export const MealDaySchema = z.object({
  day: z.number().int().min(1),
  title: z.string(),
  ingredients: z.array(z.string()).min(1),
  macros: z.object({
    protein: z.number().min(0),
    carbs: z.number().min(0),
    fat: z.number().min(0)
  })
})

export const WorkoutPlanSchema = z.object({
  kind: z.literal('workout'),
  days: z.array(WorkoutDaySchema).min(1)
})

export const MealPlanSchema = z.object({
  kind: z.literal('meal'),
  days: z.array(MealDaySchema).min(1)
})

export type WorkoutPlan = z.infer<typeof WorkoutPlanSchema>
export type MealPlan = z.infer<typeof MealPlanSchema>
