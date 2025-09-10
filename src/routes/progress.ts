// src/routes/progress.ts

import { Router } from 'express'
import { prisma } from '../prisma'
import { asyncHandler } from '../utils/http'
import { progressCreateSchema } from '../utils/validation'

const router = Router()

// POST /api/progress
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = progressCreateSchema.parse(req.body)
    const progress = await prisma.progress.create({
      data: {
        userId: parsed.userId,
        date: parsed.date ? new Date(parsed.date) : new Date(),
        weight: parsed.weight,
        energy: parsed.energy,
        mood: parsed.mood
      }
    })
    res.status(201).json(progress)
  })
)

export default router
