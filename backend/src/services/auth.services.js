import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

import { findUserByMail, insertUser } from '../queries/auth.queries.js'
export const register = async (name, email, password, department_id = null) => {
    const existing = await findUserByMail(email)
    if (existing) { throw new Error('email already exist') }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await insertUser(name, email, hashedPassword, department_id)
    return user
}

export const login = async (email, password) => {
    console.log('form front:', email,password)
    const user = await findUserByMail(email)
    if (!user) { throw new Error('user not exist') }
    console.log(user)
    const isMatch = await bcrypt.compare(password, user.password_hash)
    if (!isMatch) throw new Error('invalid emailor password')


    return {   user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
      status: user.status,
    },

  } }
