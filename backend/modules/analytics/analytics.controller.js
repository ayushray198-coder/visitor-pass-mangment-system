import { getDashboardAnalytics as getDashboardAnalyticsService } from "./analytics.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const getDashboardAnalytics = async (req, res) => {
  try {
    const data = await getDashboardAnalyticsService(req.user)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
