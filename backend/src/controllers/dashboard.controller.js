import { getDashboardKpis, getDashboardOverdue } from '../services/dashboard.service.js'

// TEMP (hackathon-speed): scope comes from query params sent by the frontend
// (which already has role/id/department_id from the `user` object in
// localStorage). Once you wire the JWT back in, replace `req.query` below
// with `req.user` from your auth middleware — nothing else needs to change,
// since resolveScope() in the service just needs { role, userId, departmentId }.
const getScopeFromRequest = (req) => ({
  role: req.query.role,
  userId: req.query.userId,
  departmentId: req.query.departmentId,
})

export const getKpis = async (req, res) => {
  try {
    const scope = getScopeFromRequest(req)
    const kpis = await getDashboardKpis(scope)
    res.json(kpis)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: { message: 'Failed to load dashboard KPIs' } })
  }
}

export const getOverdue = async (req, res) => {
  try {
    const scope = getScopeFromRequest(req)
    const overdue = await getDashboardOverdue(scope)
    res.json(overdue)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: { message: 'Failed to load overdue items' } })
  }
}