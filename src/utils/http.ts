// src/utils/http.ts

import { Request, Response, NextFunction } from 'express'

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next)

export function notFound(req: Request, res: Response) {
  res.status(404).json({ error: 'Not Found' })
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err)
  const status = typeof err?.status === 'number' ? err.status : 500
  res.status(status).json({ error: err?.message ?? 'Internal Server Error' })
}
