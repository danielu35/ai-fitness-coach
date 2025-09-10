// src/routes/plans.ts

import { Router } from 'express'
import { prisma } from '../prisma'
import { asyncHandler } from '../utils/http'
import { PlanType } from '@prisma/client'
import { generatePlanForUser } from '../ai/planGenerator'
import {
  generatePlanByEmailSchema,
  generateBothByEmailSchema
} from '../utils/validation'
import type { WorkoutPlan, MealPlan } from '../ai/schemas'

const router = Router()

// Helper: find userId by email (404 if missing)
async function getUserIdByEmailOrThrow(email: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    const err = new Error('User not found for email')
    ;(err as any).status = 404
    throw err
  }
  return user.id
}

router.get(
  '/latest-by-email',
  asyncHandler(async (req, res) => {
    const email = String(req.query.email || '')
    const userId = await getUserIdByEmailOrThrow(email)
    const plan = await prisma.plan.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { workouts: true, meals: true }
    })
    if (!plan) return res.status(404).json({ error: 'No plan found' })
    res.json(plan)
  })
)

// GET /api/plans/:userId  -> latest plan with workouts & meals (unchanged)
router.get(
  '/:userId',
  asyncHandler(async (req, res) => {
    const { userId } = req.params
    const plan = await prisma.plan.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { workouts: true, meals: true }
    })
    if (!plan) return res.status(404).json({ error: 'No plan found' })
    res.json(plan)
  })
)

// POST /api/plans/generate  -> switched to EMAIL
router.post(
  '/generate',
  asyncHandler(async (req, res) => {
    const parsed = generatePlanByEmailSchema.parse(req.body)

    const userId = await getUserIdByEmailOrThrow(parsed.email)

    const start = parsed.startDate ? new Date(parsed.startDate) : new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + parsed.lengthDays - 1)

    // 1) Create plan shell
    const plan = await prisma.plan.create({
      data: {
        userId,
        type: parsed.type === 'workout' ? PlanType.workout : PlanType.meal,
        startDate: start,
        endDate: end
      }
    })

    // 2) Generate via AI
    let aiPlan: WorkoutPlan | MealPlan
    if (parsed.type === 'workout') {
    aiPlan = await generatePlanForUser({
        userId,
        kind: 'workout',
        lengthDays: parsed.lengthDays
    })
    } else {
    aiPlan = await generatePlanForUser({
        userId,
        kind: 'meal',
        lengthDays: parsed.lengthDays
    })
    }


    // 3) Persist days
    if (aiPlan.kind === 'workout') {
    const w = aiPlan // inferred WorkoutPlan
    await prisma.$transaction(
        w.days.map((d) =>
        prisma.workout.create({
            data: {
            planId: plan.id,
            day: d.day,
            title: d.title,
            details: d.details,
            duration: d.duration
            }
        })
        )
    )
    } else {
    const m = aiPlan // inferred MealPlan
    await prisma.$transaction(
        m.days.map((d) =>
        prisma.meal.create({
            data: {
            planId: plan.id,
            day: d.day,
            title: d.title,
            ingredients: d.ingredients.join(','),
            macros: d.macros
            }
        })
        )
    )
    }


    // 4) Return full plan
    const full = await prisma.plan.findUnique({
      where: { id: plan.id },
      include: { workouts: true, meals: true }
    })
    res.status(201).json(full)
  })
)

// POST /api/plans/generate-both  -> creates workout + meal plans together (by EMAIL)
router.post(
  '/generate-both',
  asyncHandler(async (req, res) => {
    const parsed = generateBothByEmailSchema.parse(req.body)

    const userId = await getUserIdByEmailOrThrow(parsed.email)

    const start = parsed.startDate ? new Date(parsed.startDate) : new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + parsed.lengthDays - 1)

    // 1) Create both plan shells (same window)
    const [workoutPlan, mealPlan] = await prisma.$transaction([
      prisma.plan.create({
        data: {
          userId,
          type: PlanType.workout,
          startDate: start,
          endDate: end
        }
      }),
      prisma.plan.create({
        data: {
          userId,
          type: PlanType.meal,
          startDate: start,
          endDate: end
        }
      })
    ])

   // 2) Generate both via AI in parallel (start both, await separately)
    const workoutPromise = generatePlanForUser({
    userId,
    kind: 'workout',
    lengthDays: parsed.lengthDays
    })
    const mealPromise = generatePlanForUser({
    userId,
    kind: 'meal',
    lengthDays: parsed.lengthDays
    })

    const aiWorkout = await workoutPromise // type: WorkoutPlan
    const aiMeal = await mealPromise       // type: MealPlan


    // 3) Persist both sets of days in one transaction
    await prisma.$transaction([
    ...aiWorkout.days.map((d) =>
        prisma.workout.create({
        data: {
            planId: workoutPlan.id,
            day: d.day,
            title: d.title,
            details: d.details,
            duration: d.duration
        }
        })
    ),
    ...aiMeal.days.map((d) =>
        prisma.meal.create({
        data: {
            planId: mealPlan.id,
            day: d.day,
            title: d.title,
            ingredients: d.ingredients.join(','),
            macros: d.macros
        }
        })
    )
    ])


    // 4) Return both plans expanded
    const [fullWorkout, fullMeal] = await Promise.all([
      prisma.plan.findUnique({
        where: { id: workoutPlan.id },
        include: { workouts: true }
      }),
      prisma.plan.findUnique({
        where: { id: mealPlan.id },
        include: { meals: true }
      })
    ])

    res.status(201).json({
      workoutPlan: fullWorkout,
      mealPlan: fullMeal
    })
  })
)

export default router
