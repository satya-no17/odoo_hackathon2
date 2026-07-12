import express from "express"
import { pool } from "../config/db.js"

const router = express.Router()

const ok = (res, data, status = 200) => res.status(status).json(data)
const fail = (res, error, message = "Request failed") => {
  console.error(error)
  res.status(error.statusCode || 500).json({ message: error.message || message })
}
const actor = (req) => req.body.user_id || req.query.userId || null

router.get("/org/departments", async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      select d.*, p.name as parent_name, u.name as head_name
      from departments d
      left join departments p on p.id = d.parent_department_id
      left join users u on u.id = d.head_id
      order by d.created_at desc
    `)
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load departments")
  }
})

router.post("/org/departments", async (req, res) => {
  try {
    const { name, parent_department_id, head_id, status = "active" } = req.body
    const { rows } = await pool.query(
      `insert into departments (name, parent_department_id, head_id, status)
       values ($1,$2,$3,$4) returning *`,
      [name, parent_department_id || null, head_id || null, status]
    )
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to create department")
  }
})

router.put("/org/departments/:id", async (req, res) => {
  try {
    const { name, parent_department_id, head_id, status } = req.body
    const { rows } = await pool.query(
      `update departments set
       name = coalesce($1, name),
       parent_department_id = $2,
       head_id = $3,
       status = coalesce($4, status)
       where id = $5 returning *`,
      [name || null, parent_department_id || null, head_id || null, status || null, req.params.id]
    )
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update department")
  }
})

router.get("/org/categories", async (_req, res) => {
  try {
    const { rows } = await pool.query("select * from asset_categories order by created_at desc")
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load categories")
  }
})

router.post("/org/categories", async (req, res) => {
  try {
    const { name, custom_fields = {} } = req.body
    const { rows } = await pool.query(
      "insert into asset_categories (name, custom_fields) values ($1,$2) returning *",
      [name, custom_fields]
    )
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to create category")
  }
})

router.put("/org/categories/:id", async (req, res) => {
  try {
    const { name, custom_fields = {} } = req.body
    const { rows } = await pool.query(
      "update asset_categories set name = coalesce($1,name), custom_fields = $2 where id = $3 returning *",
      [name || null, custom_fields, req.params.id]
    )
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update category")
  }
})

router.get("/org/employees", async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      select u.id,u.name,u.email,u.role,u.status,u.department_id,d.name as department_name
      from users u left join departments d on d.id = u.department_id
      order by u.created_at desc
    `)
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load employees")
  }
})

router.put("/org/employees/:id", async (req, res) => {
  try {
    const { role, department_id, status } = req.body
    const { rows } = await pool.query(
      "update users set role = coalesce($1,role), department_id = $2, status = coalesce($3,status) where id = $4 returning id,name,email,role,status,department_id",
      [role || null, department_id || null, status || null, req.params.id]
    )
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update employee")
  }
})

router.get("/assets", async (req, res) => {
  try {
    const { q = "", category_id, status, is_bookable } = req.query
    const { rows } = await pool.query(
      `select a.*, c.name as category_name
       from assets a left join asset_categories c on c.id = a.category_id
       where ($1 = '' or a.name ilike $1 or a.asset_tag ilike $1 or a.serial_number ilike $1)
       and ($2::uuid is null or a.category_id = $2)
       and ($3 = '' or a.status::text = $3)
       and ($4 = '' or a.is_bookable = ($4 = 'true'))
       order by a.created_at desc`,
      [`%${q}%`, category_id || null, status || "", is_bookable || ""]
    )
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load assets")
  }
})

router.post("/assets", async (req, res) => {
  try {
    const { name, category_id, serial_number, acquisition_cost, condition = "Good", location, is_bookable = false } = req.body
    const { rows } = await pool.query(
      `insert into assets (name, category_id, serial_number, acquisition_cost, condition, location, is_bookable, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
      [name, category_id || null, serial_number || null, acquisition_cost || null, condition, location || null, is_bookable, actor(req)]
    )
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to create asset")
  }
})

router.put("/assets/:id", async (req, res) => {
  try {
    const { name, category_id, serial_number, acquisition_cost, condition, location, is_bookable, status } = req.body
    const { rows } = await pool.query(
      `update assets set name=coalesce($1,name), category_id=$2, serial_number=coalesce($3,serial_number),
       acquisition_cost=coalesce($4,acquisition_cost), condition=coalesce($5,condition), location=coalesce($6,location),
       is_bookable=coalesce($7,is_bookable), status=coalesce($8,status) where id=$9 returning *`,
      [name || null, category_id || null, serial_number || null, acquisition_cost || null, condition || null, location || null, is_bookable, status || null, req.params.id]
    )
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update asset")
  }
})

router.get("/assets/:id/history", async (req, res) => {
  try {
    const [allocations, maintenance] = await Promise.all([
      pool.query(`select aa.*, u.name as employee_name, d.name as department_name from asset_allocations aa left join users u on u.id=aa.employee_id left join departments d on d.id=aa.department_id where aa.asset_id=$1 order by aa.created_at desc`, [req.params.id]),
      pool.query(`select * from maintenance_requests where asset_id=$1 order by created_at desc`, [req.params.id]),
    ])
    ok(res, { allocations: allocations.rows, maintenance: maintenance.rows })
  } catch (error) {
    fail(res, error, "Failed to load asset history")
  }
})

router.post("/allocations", async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query("begin")
    const { asset_id, employee_id, department_id, expected_return_date } = req.body
    const current = await client.query(`select aa.*, u.name as employee_name from asset_allocations aa left join users u on u.id=aa.employee_id where aa.asset_id=$1 and aa.status='active'`, [asset_id])
    if (current.rows.length) {
      await client.query("rollback")
      return res.status(409).json({ message: `Asset already held by ${current.rows[0].employee_name || "another holder"}`, current: current.rows[0] })
    }
    const created = await client.query(
      `insert into asset_allocations (asset_id, employee_id, department_id, expected_return_date, allocated_by)
       values ($1,$2,$3,$4,$5) returning *`,
      [asset_id, employee_id || null, department_id || null, expected_return_date || null, actor(req)]
    )
    await client.query("update assets set status='allocated' where id=$1", [asset_id])
    await client.query("commit")
    ok(res, created.rows[0], 201)
  } catch (error) {
    await client.query("rollback")
    fail(res, error, "Failed to allocate asset")
  } finally {
    client.release()
  }
})

router.get("/allocations", async (_req, res) => {
  try {
    const { rows } = await pool.query(`select aa.*, a.name as asset_name, a.asset_tag, u.name as employee_name, d.name as department_name from asset_allocations aa join assets a on a.id=aa.asset_id left join users u on u.id=aa.employee_id left join departments d on d.id=aa.department_id order by aa.created_at desc`)
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load allocations")
  }
})

router.post("/allocations/:id/return", async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query("begin")
    const { return_condition_notes } = req.body
    const allocation = await client.query(
      "update asset_allocations set status='returned', actual_return_date=current_date, return_condition_notes=$1 where id=$2 returning *",
      [return_condition_notes || null, req.params.id]
    )
    await client.query("update assets set status='available' where id=$1", [allocation.rows[0].asset_id])
    await client.query("commit")
    ok(res, allocation.rows[0])
  } catch (error) {
    await client.query("rollback")
    fail(res, error, "Failed to return asset")
  } finally {
    client.release()
  }
})

router.post("/allocations/transfer", async (req, res) => {
  try {
    const { asset_id, to_employee_id, notes } = req.body
    const current = await pool.query("select * from asset_allocations where asset_id=$1 and status='active'", [asset_id])
    const { rows } = await pool.query(
      `insert into transfer_requests (asset_id,current_allocation_id,from_employee_id,to_employee_id,requested_by,notes)
       values ($1,$2,$3,$4,$5,$6) returning *`,
      [asset_id, current.rows[0]?.id || null, current.rows[0]?.employee_id || null, to_employee_id || null, actor(req), notes || null]
    )
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to request transfer")
  }
})

router.get("/transfers", async (_req, res) => {
  try {
    const { rows } = await pool.query(`select tr.*, a.name as asset_name, a.asset_tag, fe.name as from_employee_name, te.name as to_employee_name from transfer_requests tr join assets a on a.id=tr.asset_id left join users fe on fe.id=tr.from_employee_id left join users te on te.id=tr.to_employee_id order by tr.created_at desc`)
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load transfers")
  }
})

router.post("/transfers/:id/approve", async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query("begin")
    const transfer = await client.query("update transfer_requests set status='approved', approved_by=$1, approved_at=now() where id=$2 returning *", [actor(req), req.params.id])
    const item = transfer.rows[0]
    if (item.current_allocation_id) await client.query("update asset_allocations set status='transferred', actual_return_date=current_date where id=$1", [item.current_allocation_id])
    await client.query("insert into asset_allocations (asset_id, employee_id, allocated_by) values ($1,$2,$3)", [item.asset_id, item.to_employee_id, actor(req)])
    const done = await client.query("update transfer_requests set status='completed' where id=$1 returning *", [req.params.id])
    await client.query("commit")
    ok(res, done.rows[0])
  } catch (error) {
    await client.query("rollback")
    fail(res, error, "Failed to approve transfer")
  } finally {
    client.release()
  }
})

router.post("/transfers/:id/reject", async (req, res) => {
  try {
    const { rows } = await pool.query("update transfer_requests set status='rejected', approved_by=$1, approved_at=now() where id=$2 returning *", [actor(req), req.params.id])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to reject transfer")
  }
})

router.get("/bookings", async (req, res) => {
  try {
    const { asset_id, user_id } = req.query
    const { rows } = await pool.query(`select rb.*, a.name as asset_name, a.asset_tag, u.name as booked_by_name from resource_bookings rb join assets a on a.id=rb.asset_id join users u on u.id=rb.booked_by where ($1::uuid is null or rb.asset_id=$1) and ($2::uuid is null or rb.booked_by=$2) order by rb.start_time desc`, [asset_id || null, user_id || null])
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load bookings")
  }
})

router.post("/bookings", async (req, res) => {
  try {
    const { asset_id, booked_by, department_id, start_time, end_time } = req.body
    const overlap = await pool.query(`select id from resource_bookings where asset_id=$1 and status <> 'cancelled' and tstzrange(start_time,end_time) && tstzrange($2::timestamptz,$3::timestamptz)`, [asset_id, start_time, end_time])
    if (overlap.rows.length) return res.status(409).json({ message: "Booking overlaps an existing slot" })
    const { rows } = await pool.query(`insert into resource_bookings (asset_id, booked_by, department_id, start_time, end_time) values ($1,$2,$3,$4,$5) returning *`, [asset_id, booked_by || actor(req), department_id || null, start_time, end_time])
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to create booking")
  }
})

router.post("/bookings/:id/cancel", async (req, res) => {
  try {
    const { rows } = await pool.query("update resource_bookings set status='cancelled' where id=$1 returning *", [req.params.id])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to cancel booking")
  }
})

router.get("/maintenance", async (_req, res) => {
  try {
    const { rows } = await pool.query(`select mr.*, a.name as asset_name, a.asset_tag, u.name as raised_by_name from maintenance_requests mr join assets a on a.id=mr.asset_id join users u on u.id=mr.raised_by order by mr.created_at desc`)
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load maintenance")
  }
})

router.post("/maintenance", async (req, res) => {
  try {
    const { asset_id, issue_description, priority = "medium", raised_by } = req.body
    const { rows } = await pool.query(`insert into maintenance_requests (asset_id, raised_by, issue_description, priority) values ($1,$2,$3,$4) returning *`, [asset_id, raised_by || actor(req), issue_description, priority])
    ok(res, rows[0], 201)
  } catch (error) {
    fail(res, error, "Failed to raise maintenance")
  }
})

const maintenanceAction = (status, sql = "") => async (req, res) => {
  try {
    const params = [req.params.id, actor(req), req.body.technician_name || null, req.body.resolution_notes || null]
    const { rows } = await pool.query(`update maintenance_requests set status=$5, approved_by=coalesce(approved_by,$2), approved_at=coalesce(approved_at,now()) ${sql} where id=$1 returning *`, [...params, status])
    if (status === "approved") await pool.query("update assets set status='under_maintenance' where id=$1", [rows[0].asset_id])
    if (status === "resolved") await pool.query("update assets set status='available' where id=$1", [rows[0].asset_id])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update maintenance")
  }
}
router.post("/maintenance/:id/approve", maintenanceAction("approved"))
router.post("/maintenance/:id/reject", maintenanceAction("rejected", ", rejection_reason=$4"))
router.post("/maintenance/:id/assign", maintenanceAction("technician_assigned", ", technician_name=$3, assigned_at=now()"))
router.post("/maintenance/:id/resolve", maintenanceAction("resolved", ", resolution_notes=$4, resolved_at=now()"))

router.get("/audits", async (_req, res) => {
  try {
    const { rows } = await pool.query("select * from audit_cycles order by created_at desc")
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load audits")
  }
})

router.post("/audits", async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query("begin")
    const { name, scope_department_id, scope_location, start_date, end_date, auditor_ids = [] } = req.body
    const cycle = await client.query(`insert into audit_cycles (name, scope_department_id, scope_location, start_date, end_date, created_by) values ($1,$2,$3,$4,$5,$6) returning *`, [name, scope_department_id || null, scope_location || null, start_date, end_date, actor(req)])
    for (const auditorId of auditor_ids) await client.query("insert into audit_cycle_auditors (audit_cycle_id,auditor_id) values ($1,$2) on conflict do nothing", [cycle.rows[0].id, auditorId])
    await client.query(`insert into audit_items (audit_cycle_id, asset_id) select $1, id from assets where ($2::uuid is null or category_id is not null) and ($3 = '' or location=$3)`, [cycle.rows[0].id, scope_department_id || null, scope_location || ""])
    await client.query("commit")
    ok(res, cycle.rows[0], 201)
  } catch (error) {
    await client.query("rollback")
    fail(res, error, "Failed to create audit")
  } finally {
    client.release()
  }
})

router.get("/audits/:id/items", async (req, res) => {
  try {
    const { rows } = await pool.query(`select ai.*, a.name as asset_name, a.asset_tag, a.location from audit_items ai join assets a on a.id=ai.asset_id where ai.audit_cycle_id=$1 order by a.name`, [req.params.id])
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load audit items")
  }
})

router.put("/audits/items/:itemId", async (req, res) => {
  try {
    const { status, notes, verified_by } = req.body
    const { rows } = await pool.query("update audit_items set status=$1, notes=$2, verified_by=$3, verified_at=now() where id=$4 returning *", [status, notes || null, verified_by || actor(req), req.params.itemId])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to update audit item")
  }
})

router.post("/audits/:id/close", async (req, res) => {
  try {
    await pool.query(`update assets set status='lost' where id in (select asset_id from audit_items where audit_cycle_id=$1 and status='missing')`, [req.params.id])
    const { rows } = await pool.query("update audit_cycles set status='closed', closed_at=now() where id=$1 returning *", [req.params.id])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to close audit")
  }
})

router.get("/notifications", async (req, res) => {
  try {
    const { rows } = await pool.query("select * from notifications where ($1::uuid is null or user_id=$1) order by created_at desc", [req.query.userId || null])
    ok(res, rows)
  } catch (error) {
    fail(res, error, "Failed to load notifications")
  }
})

router.put("/notifications/:id/read", async (req, res) => {
  try {
    const { rows } = await pool.query("update notifications set is_read=true where id=$1 returning *", [req.params.id])
    ok(res, rows[0])
  } catch (error) {
    fail(res, error, "Failed to mark notification read")
  }
})

router.get("/reports/summary", async (_req, res) => {
  try {
    const [assetStatus, maintenance, allocations, bookings] = await Promise.all([
      pool.query("select status, count(*)::int as count from assets group by status order by status"),
      pool.query("select priority, count(*)::int as count from maintenance_requests group by priority order by priority"),
      pool.query(`select coalesce(d.name,'Unassigned') as department, count(*)::int as count from asset_allocations aa left join departments d on d.id=aa.department_id group by d.name order by count desc`),
      pool.query(`select date_trunc('day', start_time)::date as day, count(*)::int as count from resource_bookings group by day order by day desc limit 14`),
    ])
    ok(res, { assetStatus: assetStatus.rows, maintenance: maintenance.rows, allocations: allocations.rows, bookings: bookings.rows })
  } catch (error) {
    fail(res, error, "Failed to load report")
  }
})

export default router
