import express from "express"
import protect from "../../middleware/authMiddleware.js"
import { authRateLimit } from "../../middleware/authRateLimit.js"
import { sendChatMessage } from "./chatbot.controller.js"
import { sendPublicChatMessage } from "./chatbot.controller.js"

const router = express.Router()
router.post("/message", authRateLimit({ limit: 24, windowMs: 60_000, code: "CHAT_RATE_LIMITED", message: "Too many chat messages. Please wait a minute and try again." }), protect, sendChatMessage)
router.post("/public-message", authRateLimit({ limit: 10, windowMs: 60_000, code: "CHAT_RATE_LIMITED", message: "Too many chat messages. Please wait a minute and try again." }), sendPublicChatMessage)

export default router
