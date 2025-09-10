// src/index.ts

import express from 'express'
import cors from 'cors'
import plans from './routes/plans'
import workouts from './routes/workouts'
import meals from './routes/meals'
import progress from './routes/progress'
import { notFound, errorHandler } from './utils/http'

const app = express()
app.use(cors())
app.use(express.json())

// Root route (homepage)
app.get('/', (_req, res) => {
  res.json({
    ok: true,
    message: 'Workout + Meal AI Coach API',
    endpoints: [
      'GET    /api/health',
      'GET    /api/plans/:userId',
      'POST   /api/plans/generate            (by email)',
      'POST   /api/plans/generate-both       (by email)',
      'PATCH  /api/workouts/:id/complete',
      'PATCH  /api/meals/:id/complete',
      'POST   /api/progress'
    ]
  })
})


// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true }))

// Routers
app.use('/api/plans', plans)
app.use('/api/workouts', workouts)
app.use('/api/meals', meals)
app.use('/api/progress', progress)

// Error handlers
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})
