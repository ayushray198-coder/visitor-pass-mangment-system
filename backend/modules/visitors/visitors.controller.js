import { createVisitor as createVisitorService, deleteVisitor as deleteVisitorService, getVisitorDetails, listVisitors, updateVisitor as updateVisitorService } from "./visitors.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const createVisitor = async (req, res) => {
  try {
    const data = await createVisitorService(req.user, req.body)
    return res.status(201).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getVisitor = async (req, res) => {
  try {
    const result = await listVisitors(req.user, req.query)
    return res.status(200).json({
      success: true,
      currentPage: result.page,
      totalPage: result.totalPages,
      total: result.total,
      pagination: { page: result.page, limit: result.limit, total: result.total, totalPages: result.totalPages },
      summary: result.summary,
      data: result.data,
    })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getVisitorById = async (req, res) => {
  try {
    const data = await getVisitorDetails(req.params.id, req.user)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const updateVisitor = async (req, res) => {
  try {
    const data = await updateVisitorService(req.params.id, req.user, req.body)
    return res.status(200).json({ success: true, message: "Visitor record updated.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const deleteVisitor = async (req, res) => {
  try {
    await deleteVisitorService(req.params.id, req.user)
    return res.status(200).json({ success: true, message: "Visitor record archived." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
