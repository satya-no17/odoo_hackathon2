import express from "express";
import authRoutes from "./routes/auth.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js"
import departmentRoutes from './routes/org.routes.js'
import assetFlowRoutes from "./routes/assetflow.routes.js"

import cors from "cors";
// import cookieParser from "cookie-parser";
// import { protect } from './middleWares/auth.middleware.js';

const app = express()
app.use(cors({
  origin: 'http://localhost:3000', // your Next.js dev server
  credentials: true, // only needed if you switch to cookie-based auth later
}))

app.use(express.json())
// app.use(cookieParser())

app.use('/auth', authRoutes)
app.use('/', assetFlowRoutes)
app.use('/org', departmentRoutes)


app.use('/dash', dashboardRoutes)
export default app
