import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({
    connectionString: process.env.DB_URL,
});

async function main() {
    try {
        const res = await pool.query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public'");
        console.log("Tables:", res.rows);
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
main();
