import { Router } from 'express'
import { summary } from '../../services/reports'
import { requireAuth, requireRole } from '../middlewares/auth'

const router = Router()

router.get('/', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    res.json(await summary())
  } catch (err) {
    next(err)
  }
})

export default router
