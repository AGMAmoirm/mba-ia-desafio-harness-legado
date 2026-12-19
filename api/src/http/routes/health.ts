import { Router } from 'express'
import { health } from '../../services/reports'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    res.json(await health())
  } catch (err) {
    console.log('health: banco fora', err)
    res.status(503).json({ error: 'db_unavailable', message: 'Banco de dados não responde' })
  }
})

export default router
