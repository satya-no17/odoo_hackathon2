import fs from 'fs';
import path from 'path';
import fileURLToPath from 'url';
import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';

const __filename = path.resolve(process.cwd(), 'src/db/seed.js');
const __dirname = path.dirname(__filename);

async function main() {
    try {
        console.log('Reading schema.sql...');
        // schema.sql is at the workspace root
        const schemaPath = path.resolve(process.cwd(), '../schema.sql');
        let schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Generating bcrypt hash for default admin password...');
        const adminPassword = 'AdminFlow2026!';
        const saltRounds = 10;
        const passwordHash = bcrypt.hashSync(adminPassword, saltRounds);

        // Replace the placeholder in schema.sql with the generated hash
        schemaSql = schemaSql.replace('$2b$10$REPLACE_WITH_REAL_BCRYPT_HASH', passwordHash);

        console.log('Initializing database schema and seeding default data...');
        // We run the queries. Note that schema.sql might contain multiple statements.
        // We can execute it as a single block sincepg pool.query supports multiple statements separated by semicolon.
        await pool.query(schemaSql);
        
        console.log('Database schema applied and seed data inserted successfully!');
        console.log('----------------------------------------------------');
        console.log('Bootstrap Admin Credentials:');
        console.log('Email:    admin@assetflow.local');
        console.log('Password: AdminFlow2026!');
        console.log('Role:     admin');
        console.log('----------------------------------------------------');

    } catch (error) {
        console.error('Error seeding database:', error);
    } finally {
        await pool.end();
    }
}

main();
