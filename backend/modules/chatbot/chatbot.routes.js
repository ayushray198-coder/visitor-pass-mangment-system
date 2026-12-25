import express from "express"
import protect from "../../middleware/authMiddleware.js"
import { sendChatMessage } from "./chatbot.controller.js"

const router = express.Router()
router.post("/message", protect, sendChatMessage)

export default router
