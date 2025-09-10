// src/utils/validation.ts

import { z } from 'zod'

export const generatePlanByEmailSchema = z.object({
  email: z.string().email(),
  startDate: z.string().datetime().optional(),
  lengthDays: z.number().int().min(1).max(31).default(7),
  type: z.enum(['workout', 'meal']).default('workout')
})

export const generateBothByEmailSchema = z.object({
  email: z.string().email(),
  startDate: z.string().datetime().optional(),
  lengthDays: z.number().int().min(1).max(31).default(7)
})

export const toggleCompleteSchema = z.object({
  id: z.string().min(1),
  completed: z.boolean()
})

export const progressCreateSchema = z.object({
  userId: z.string().min(1),
  date: z.string().datetime().optional(),
  weight: z.number().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  mood: z.string().optional()
})
