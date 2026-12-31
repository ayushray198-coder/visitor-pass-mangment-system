import { sendControllerError } from "../shared/http-error.js"
import { replyToChat } from "./chatbot.service.js"

const handleChatMessage = async (req, res) => {
  try {
    const result = await replyToChat(req.user || null, req.body?.message, req.body?.history)
    return res.status(200).json({ success: true, data: result })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const sendChatMessage = handleChatMessage
export const sendPublicChatMessage = handleChatMessage
