import { pool } from "../db/db.js";

export const findUserByMail = async(email)=>{
    const result = await pool.query(
        `SELECT * from users where email =$1`,[email]
    )
    return result.rows[0]||null
}

export const insertUser = async(name ,email, passwordHash, departmentId)=>{

    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, department_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, department_id, role, status`,
    [name, email, passwordHash, departmentId]
    )
    return result.rows[0]

}



