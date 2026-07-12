import dotenv from "dotenv"
dotenv.config()

import cors from "cors"
import app from "./src/app.js"
import { pool, connectDB } from "./src/db/db.js"

connectDB()
app.use(cors())



const PORT = process.env.PORT||5000

app.get('/',(req,res)=>{
    res.json({message: `app is running in ${PORT}`})
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});