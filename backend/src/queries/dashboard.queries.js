import { pool } from '../config/db.js'

// scope = { departmentId: uuid|null, userId: uuid|null }
// Pattern used everywhere: ($1::uuid IS NULL OR column = $1) — passing NULL
// disables that filter entirely, so the same query works for admin
// (both null = org-wide), department_head (departmentId set), and
// employee (userId set).

export const getAssetsAvailableCount = async () => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count FROM assets WHERE status = 'available'`
  )
  return rows[0].count
}

export const getAssetsAllocatedCount = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM asset_allocations aa
     WHERE aa.status = 'active'
       AND ($1::uuid IS NULL OR aa.department_id = $1)
       AND ($2::uuid IS NULL OR aa.employee_id = $2)`,
    [departmentId, userId]
  )
  return rows[0].count
}

export const getMaintenanceTodayCount = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM maintenance_requests mr
     JOIN users u ON u.id = mr.raised_by
     WHERE mr.status IN ('approved', 'technician_assigned', 'in_progress')
       AND ($1::uuid IS NULL OR u.department_id = $1)
       AND ($2::uuid IS NULL OR mr.raised_by = $2)`,
    [departmentId, userId]
  )
  return rows[0].count
}

export const getActiveBookingsCount = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM resource_bookings rb
     WHERE rb.status IN ('upcoming', 'ongoing')
       AND ($1::uuid IS NULL OR rb.department_id = $1)
       AND ($2::uuid IS NULL OR rb.booked_by = $2)`,
    [departmentId, userId]
  )
  return rows[0].count
}

export const getPendingTransfersCount = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM transfer_requests tr
     LEFT JOIN users uf ON uf.id = tr.from_employee_id
     LEFT JOIN users ut ON ut.id = tr.to_employee_id
     WHERE tr.status = 'requested'
       AND ($1::uuid IS NULL OR uf.department_id = $1 OR ut.department_id = $1)
       AND ($2::uuid IS NULL OR tr.from_employee_id = $2 OR tr.to_employee_id = $2)`,
    [departmentId, userId]
  )
  return rows[0].count
}

export const getUpcomingReturnsCount = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM asset_allocations aa
     WHERE aa.status = 'active'
       AND aa.expected_return_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
       AND ($1::uuid IS NULL OR aa.department_id = $1)
       AND ($2::uuid IS NULL OR aa.employee_id = $2)`,
    [departmentId, userId]
  )
  return rows[0].count
}

// ---- Overdue lists (separate from the KPI counts above, for the
// "highlighted separately from upcoming" requirement) ----

export const getOverdueReturns = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT aa.id, a.asset_tag, a.name AS asset_name,
            u.name AS employee_name, aa.expected_return_date,
            (CURRENT_DATE - aa.expected_return_date) AS days_overdue
     FROM asset_allocations aa
     JOIN assets a ON a.id = aa.asset_id
     LEFT JOIN users u ON u.id = aa.employee_id
     WHERE aa.status = 'active'
       AND aa.expected_return_date < CURRENT_DATE
       AND ($1::uuid IS NULL OR aa.department_id = $1)
       AND ($2::uuid IS NULL OR aa.employee_id = $2)
     ORDER BY aa.expected_return_date ASC`,
    [departmentId, userId]
  )
  return rows
}

export const getOverdueBookings = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT rb.id, a.asset_tag, a.name AS asset_name,
            u.name AS booked_by_name, rb.start_time, rb.end_time
     FROM resource_bookings rb
     JOIN assets a ON a.id = rb.asset_id
     LEFT JOIN users u ON u.id = rb.booked_by
     WHERE rb.status = 'upcoming'
       AND rb.start_time < now()
       AND ($1::uuid IS NULL OR rb.department_id = $1)
       AND ($2::uuid IS NULL OR rb.booked_by = $2)
     ORDER BY rb.start_time ASC`,
    [departmentId, userId]
  )
  return rows
}

export const getOverdueMaintenance = async ({ departmentId, userId }) => {
  const { rows } = await pool.query(
    `SELECT mr.id, a.asset_tag, a.name AS asset_name, mr.priority,
            mr.status, mr.created_at,
            EXTRACT(DAY FROM now() - mr.created_at)::int AS days_open
     FROM maintenance_requests mr
     JOIN assets a ON a.id = mr.asset_id
     JOIN users u ON u.id = mr.raised_by
     WHERE mr.status IN ('pending', 'approved', 'technician_assigned', 'in_progress')
       AND mr.created_at < now() - INTERVAL '3 days'
       AND ($1::uuid IS NULL OR u.department_id = $1)
       AND ($2::uuid IS NULL OR mr.raised_by = $2)
     ORDER BY mr.created_at ASC`,
    [departmentId, userId]
  )
  return rows
}