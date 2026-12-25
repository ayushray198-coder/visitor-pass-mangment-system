import {
  createStaffAccess,
  listOrganizationUsers,
  updateOrganizationUserRole,
  updateOrganizationUserStatus,
  removeStaffAccess as removeStaffAccessService,
} from "./users.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const getUsers = async (req, res) => {
  try {
    const result = await listOrganizationUsers(req.user, req.query)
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

export const updateUserRole = async (req, res) => {
  try {
    await updateOrganizationUserRole(req.user, req.params.userId, req.body.role)
    return res.status(200).json({ success: true, message: "Role updated successfully." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const updateUserStatus = async (req, res) => {
  try {
    const data = await updateOrganizationUserStatus(req.user, req.params.userId, req.body.isActive)
    return res.status(200).json({ success: true, message: data.isActive ? "User account activated." : "User account deactivated.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const createStaff = async (req, res) => {
  try {
    const data = await createStaffAccess(req.user, req.body)
    return res.status(201).json({ success: true, message: "Staff access assigned successfully.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const removeStaffAccess = async (req, res) => {
  try {
    const data = await removeStaffAccessService(req.user, req.params.userId)
    return res.status(200).json({ success: true, message: "Staff access removed. Their account remains available as a visitor.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
