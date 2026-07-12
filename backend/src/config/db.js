import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool({
    connectionString: process.env.DB_URL,
});

const connectDB = async () => {
    try {
        await pool.query("SELECT NOW()");
        console.log('PostgreSQL Connected Successfully.');
    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exit(1);
    }
};

export { pool, connectDB };
