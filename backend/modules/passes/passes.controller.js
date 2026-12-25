import { generatePass, getPassDetails, listPasses, revokePass as revokePassService } from "./passes.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const genaratePass = async (req, res) => {
  try {
    const result = await generatePass(req.user, req.body.appointmentId)
    return res.status(result.alreadyExists ? 200 : 201).json({
      success: true,
      message: result.alreadyExists ? "Pass already generated." : result.emailSent ? "Pass generated and emailed." : "Pass generated. Email delivery is unavailable right now.",
      data: result.pass,
    })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getPasses = async (req, res) => {
  try {
    const result = await listPasses(req.user, req.query)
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

export const getSinglePass = async (req, res) => {
  try {
    const data = await getPassDetails(req.params.id, req.user)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const revokePass = async (req, res) => {
  try {
    const data = await revokePassService(req.params.id, req.user)
    return res.status(200).json({ success: true, message: "Pass revoked. It can no longer be used for entry.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
