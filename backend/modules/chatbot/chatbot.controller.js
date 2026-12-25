import { sendControllerError } from "../shared/http-error.js"
import { replyToChat } from "./chatbot.service.js"

export const sendChatMessage = async (req, res) => {
  try {
    const result = await replyToChat(req.user, req.body?.message)
    return res.status(200).json({ success: true, data: result })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
