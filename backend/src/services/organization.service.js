import { pool } from "../config/db.js"

export const getDepartmentSetup = async () => {
  const { rows } = await pool.query(`
    select d.*, p.name as parent_name, u.name as head_name
    from departments d
    left join departments p on p.id = d.parent_department_id
    left join users u on u.id = d.head_id
    order by d.created_at desc
  `)

  return { departments: rows }
}

export const createDepartment = async ({
  name,
  parent_department_id = null,
  head_id = null,
  status = "active",
}) => {
  if (!name) {
    const error = new Error("Department name is required")
    error.statusCode = 400
    throw error
  }

  const { rows } = await pool.query(
    `insert into departments (name, parent_department_id, head_id, status)
     values ($1,$2,$3,$4) returning *`,
    [name, parent_department_id || null, head_id || null, status]
  )

  return rows[0]
}

export const updateDepartment = async (
  id,
  { name, parent_department_id = null, head_id = null, status = null }
) => {
  const { rows } = await pool.query(
    `update departments set
     name = coalesce($1, name),
     parent_department_id = $2,
     head_id = $3,
     status = coalesce($4, status)
     where id = $5
     returning *`,
    [name || null, parent_department_id || null, head_id || null, status, id]
  )

  if (!rows[0]) {
    const error = new Error("Department not found")
    error.statusCode = 404
    throw error
  }

  return rows[0]
}
