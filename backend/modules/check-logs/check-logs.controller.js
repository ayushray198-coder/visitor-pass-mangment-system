import { checkInVisitor as checkInVisitorService, checkOutVisitor as checkOutVisitorService, listCheckLogs } from "./check-logs.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const checkInVisitor = async (req, res) => {
  try {
    const data = await checkInVisitorService(req.user, req.body.passCode)
    return res.status(200).json({ success: true, message: "Visitor checked in.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const checkOutVisitor = async (req, res) => {
  try {
    const data = await checkOutVisitorService(req.user, req.body.passCode)
    return res.status(200).json({ success: true, message: "Visitor checked out.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getCheckLogs = async (req, res) => {
  try {
    const result = await listCheckLogs(req.user, req.query)
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: { page: result.page, limit: result.limit, total: result.total, totalPages: result.totalPages },
      summary: result.summary,
    })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
