import app from "./app.js";
import connectDb from "./config/db.js";
import dotenv from "dotenv";
import { assertAuthConfiguration } from "./modules/auth/auth.service.js"

dotenv.config({ quiet: true });
assertAuthConfiguration();
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY_HOPS || "0", 10)
if (trustProxyHops > 0) app.set("trust proxy", trustProxyHops)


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
    process.exit(1)
})
