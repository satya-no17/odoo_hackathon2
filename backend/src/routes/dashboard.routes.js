import express from 'express'
// import { getKpis, getOverdue } from '../controllers/dashboard.controller.js'
import { getKpis, getOverdue } from '../controllers/dashboard.controller.js'
const router = express.Router()

router.get('/kpis', getKpis)
router.get('/overdue', getOverdue)

export default router