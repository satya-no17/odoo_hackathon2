# AssetFlow

AssetFlow is a basic enterprise asset and resource management application. It includes user login, dashboard pages, organization setup, asset registration, allocations, bookings, maintenance, audits, reports, and notifications.

This project was built under tight time constraints, and around 50% of the implementation was completed with AI assistance. The core flows are present, but small bugs or rough edges may still exist.

## Folder Structure

```text
hack/
|-- backend/   # Express API, PostgreSQL queries, auth, dashboard, and AssetFlow routes
|-- frontend/  # Next.js dashboard UI and client pages
`-- schema.sql # PostgreSQL schema used to initialize the database
```

## Tech Stack

- Frontend: Next.js, React, Tailwind CSS, shadcn-style UI components
- Backend: Node.js, Express
- Database: PostgreSQL
- Current DB target: Neon PostgreSQL, configured through `backend/.env`

## Database Setup

The app expects a PostgreSQL database with the tables from `schema.sql`.

Create a backend environment file:

```env
PORT=5000
DB_URL=your_postgres_connection_string
JWT_SECRET=your_jwt_secret
```

Then initialize the database from the backend folder:

```bash
cd backend
node src/db/seed.js
```

The seed script reads `../schema.sql`, creates the tables, and inserts the bootstrap admin user.

Default admin credentials:

```text
Email: admin@assetflow.local
Password: AdminFlow2026!
```

## Start The Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

## Start The Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on:

```text
http://localhost:3000
```

## Running The App

1. Start PostgreSQL or make sure the Neon database is reachable.
2. Start the backend on port `5000`.
3. Start the frontend on port `3000`.
4. Open `http://localhost:3000`.
5. Log in with the seeded admin account.

## Known Notes

- The application is intentionally minimal and focused on satisfying the main AssetFlow requirements.
- Some workflows are basic and may need validation hardening before production use.
- Because part of the code was generated quickly with AI help, minor UI/API bugs may remain.
- Do not commit real database credentials or secrets from `backend/.env`.
