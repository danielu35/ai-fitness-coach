// src/routes/workouts.ts

import { Router } from 'express'
import { prisma } from '../prisma'
import { asyncHandler } from '../utils/http'
import { z } from 'zod'

const router = Router()
const bodySchema = z.object({ completed: z.boolean() })

// PATCH /api/workouts/:id/complete
router.patch(
  '/:id/complete',
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const { completed } = bodySchema.parse(req.body)
    const updated = await prisma.workout.update({
      where: { id },
      data: { completed }
    })
    res.json(updated)
  })
)

export default router
