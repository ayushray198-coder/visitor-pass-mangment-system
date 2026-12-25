import { HttpError } from "../shared/http-error.js"
import {
  aggregateOrganizationUserSummary,
  assignStaffToOrganization,
  countOrganizationUsers,
  findOrganizationUsers,
  findUserByEmail,
  removeOrganizationAccess,
  updateUserRoleByOrganization,
  updateUserStatusByOrganization,
} from "./users.repository.js"
import { revokeUserSessions } from "../auth/auth.repository.js"

const staffRoles = ["admin", "employee", "security"]

export const listOrganizationUsers = async (user, params = {}) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 10))
  const role = params.role || "all"
  const status = params.status || "all"
  const sort = params.sort || "name"
  if (role !== "all" && !["visitor", ...staffRoles].includes(role)) throw new HttpError(400, "Invalid role filter.")
  if (!["all", "active", "inactive"].includes(status)) throw new HttpError(400, "Invalid status filter.")
  if (!["name", "recent"].includes(sort)) throw new HttpError(400, "Invalid sort order.")
  const organizationFilter = { organizationId: user.organizationId }
  const filter = { ...organizationFilter }
  if (role !== "all") filter.role = role
  if (status === "active") filter.isActive = { $ne: false }
  if (status === "inactive") filter.isActive = false
  const search = String(params.search || "").trim().slice(0, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    filter.$or = [{ name: expression }, { email: expression }, { department: expression }]
  }
  const [data, total, summaryRows] = await Promise.all([
    findOrganizationUsers(filter, { page, limit, sort }),
    countOrganizationUsers(filter),
    aggregateOrganizationUserSummary(organizationFilter),
  ])
  return { data, page, limit, total, totalPages: Math.ceil(total / limit), summary: summaryRows[0] || { total: 0, active: 0, inactive: 0, admins: 0, employees: 0, security: 0, visitors: 0 } }
}

export const updateOrganizationUserRole = async (actor, userId, role) => {
  if (!actor.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (!staffRoles.includes(role)) throw new HttpError(400, "Role must be admin, employee, or security.")
  if (actor._id.toString() === userId) throw new HttpError(400, "You cannot change your own role.")
  const updatedUser = await updateUserRoleByOrganization(userId, actor.organizationId, role)
  if (!updatedUser) throw new HttpError(404, "User not found in your organization.")
  await revokeUserSessions(updatedUser._id, "account_role_changed")
  return updatedUser
}

export const updateOrganizationUserStatus = async (actor, userId, isActive) => {
  if (!actor.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (typeof isActive !== "boolean") throw new HttpError(400, "isActive must be true or false.")
  if (!isActive && actor._id.toString() === userId) throw new HttpError(400, "You cannot deactivate your own account.")
  const updatedUser = await updateUserStatusByOrganization(userId, actor.organizationId, isActive)
  if (!updatedUser) throw new HttpError(404, "User not found in your organization.")
  await revokeUserSessions(updatedUser._id, isActive ? "account_reactivated" : "account_deactivated")
  return updatedUser
}

export const createStaffAccess = async (actor, payload = {}) => {
  if (!actor.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : ""
  const role = payload.role
  if (!email || !role) throw new HttpError(400, "Email and role are required.")
  if (!staffRoles.includes(role)) throw new HttpError(400, "Invalid staff role.")
  const existingUser = await findUserByEmail(email)
  if (!existingUser) throw new HttpError(404, "VisitFlow account not found for this email.")
  if (existingUser.organizationId && existingUser.organizationId.toString() !== actor.organizationId?.toString()) {
    throw new HttpError(409, "This user already belongs to another organization.")
  }
  const user = await assignStaffToOrganization(existingUser._id, actor.organizationId, {
    role,
    department: typeof payload.department === "string" ? payload.department.trim().slice(0, 100) : "",
    notes: typeof payload.notes === "string" ? payload.notes.trim().slice(0, 1000) : "",
    isActive: typeof payload.isActive === "boolean" ? payload.isActive : true,
  })
  if (!user) throw new HttpError(409, "This account changed while staff access was being assigned. Refresh and try again.")
  await revokeUserSessions(user._id, "staff_access_changed")
  return user
}

export const removeStaffAccess = async (actor, userId) => {
  if (!actor.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (actor._id.toString() === userId) throw new HttpError(400, "You cannot remove your own organization access.")
  const user = await removeOrganizationAccess(userId, actor.organizationId)
  if (!user) throw new HttpError(404, "Staff member not found in your organization.")
  await revokeUserSessions(user._id, "staff_access_removed")
  return user
}
