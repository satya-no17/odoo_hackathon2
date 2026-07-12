import { Pool } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

let pool

const connectDB = async () => {
    try {
        pool = new Pool({
            connectionString: process.env.DB_URL,
        })
        console.log('DB_URL:', process.env.DB_URL)
        await pool.query("select now()")
        console.log('db connected')
    } catch (error) {
        console.error('db connection failed', error)
    }
}

export {connectDB, pool}