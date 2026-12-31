import express from "express"
import cors from "cors"
import path from "path"
import { randomUUID } from "crypto"
import mongoose from "mongoose"
import authRoutes from "./modules/auth/auth.routes.js"
import visitorRoutes from "./modules/visitors/visitors.routes.js"
import appointmentRoutes from "./modules/appointments/appointments.routes.js"
import passRoutes from "./modules/passes/passes.routes.js"
import checklogRoutes from "./modules/check-logs/check-logs.routes.js"
import analyticsRoutes from "./modules/analytics/analytics.routes.js"
import userRoutes from "./modules/users/users.routes.js"
import organizationRoutes from "./modules/organizations/organizations.routes.js"
import chatbotRoutes from "./modules/chatbot/chatbot.routes.js"


const app = express()

app.use(express.json({ limit: "1mb" }))

app.use((req, res, next) => {
  req.id = randomUUID()
  res.setHeader("X-Request-Id", req.id)
  next()
})

app.use(cors({

  origin: function (origin, callback) {
    const allowedOrigins = (process.env.CORS_ORIGINS || [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://visitor-pass-mangment-system.vercel.app"
    ].join(",")).split(",").map((item) => item.trim()).filter(Boolean)

    let localDevelopmentOrigin = false
    if (origin && process.env.NODE_ENV !== "production") {
      try {
        const parsedOrigin = new URL(origin)
        localDevelopmentOrigin = parsedOrigin.protocol === "http:"
          && ["localhost", "127.0.0.1", "[::1]"].includes(parsedOrigin.hostname)
      } catch {
        localDevelopmentOrigin = false
      }
    }

    if (!origin || allowedOrigins.includes(origin) || localDevelopmentOrigin) {
      callback(null, true);
    } else {
      const error = new Error("Not allowed by CORS")
      error.statusCode = 403
      callback(error)
    }
  },

  methods: [

    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE"

  ],

  allowedHeaders: ["Content-Type", "X-VisitFlow-Request", "X-Refresh-Request", "X-VisitFlow-Device"],
  exposedHeaders: ["X-Request-Id"],
  maxAge: 600,

  credentials: true

}));
app.use("/uploads", express.static(
  path.join(process.cwd(), "uploads")
))

app.get("/api/health", (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1
  res.status(databaseReady ? 200 : 503).json({
    success: databaseReady,
    status: databaseReady ? "ready" : "not-ready",
    database: databaseReady ? "connected" : "disconnected"
  })
})

app.use("/api/auth", authRoutes)
app.use("/api/visitor", visitorRoutes)
app.use("/api/appointment", appointmentRoutes)
app.use("/api/pass", passRoutes)
app.use("/api/checklog", checklogRoutes)
app.use("/api/analytics", analyticsRoutes)
app.use("/api/users", userRoutes)
app.use("/api/organization", organizationRoutes)
app.use("/api/chat", chatbotRoutes)

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    requestId: req.id
  })
})

app.use((error, req, res, _next) => {
  const statusCode = error.statusCode || error.status || 500
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : error.message,
    requestId: req.id
  })
})

export default app
