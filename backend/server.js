import app from "./app.js";
import connectDb from "./config/db.js";
import dotenv from "dotenv";

dotenv.config();


const PORT = process.env.PORT || 5000

connectDb().then(() => {
    const server = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`)
    })

    const shutdown = () => {
        server.close(() => {
            process.exit(0)
        })
    }

    process.on("SIGTERM", shutdown)
    process.on("SIGINT", shutdown)
}).catch((error) => {
    console.error("Database connection failed:", error.message)
    process.exit(1)
})
