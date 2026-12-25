import mongoose from "mongoose"
import { HttpError } from "../shared/http-error.js"
import {
  activeOrganizationExists,
  aggregateAppointmentSummary,
  cancelPendingAppointment,
  countAppointments,
  createAppointmentRecord,
  findAppointmentByOrganization,
  findAppointmentByVisitor,
  findAppointments,
  findMatchingVisitorIds,
  updatePendingAppointment,
  updatePendingAppointmentByVisitor,
} from "./appointments.repository.js"

const allowedStatuses = ["pending", "approved", "rejected"]

export const createAppointment = async (user, payload = {}) => {
  const { organizationId, visitDate } = payload
  const purpose = typeof payload.purpose === "string" ? payload.purpose.trim() : ""
  if (!organizationId || !purpose || !visitDate) throw new HttpError(400, "Organization, purpose, and visit date are required.")
  if (!mongoose.isValidObjectId(organizationId)) throw new HttpError(400, "Invalid organization.")
  if (purpose.length > 500) throw new HttpError(400, "Purpose must be 500 characters or fewer.")
  if (!await activeOrganizationExists(organizationId)) throw new HttpError(404, "Organization not found or inactive.")
  const parsedVisitDate = new Date(visitDate)
  if (Number.isNaN(parsedVisitDate.getTime()) || parsedVisitDate <= new Date()) {
    throw new HttpError(400, "Visit date must be a valid future date.")
  }
  return createAppointmentRecord({ visitor: user._id, purpose, visitDate: parsedVisitDate, organizationId })
}

export const listAppointments = async (user, params = {}) => {
  if (user.role !== "visitor" && !user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 10))
  const status = params.status || "all"
  if (status !== "all" && ![...allowedStatuses, "cancelled"].includes(status)) throw new HttpError(400, "Invalid appointment status filter.")
  const baseFilter = user.role === "visitor" ? { visitor: user._id } : { organizationId: user.organizationId }
  const filter = { ...baseFilter }
  if (status !== "all") filter.status = status
  const search = String(params.search || "").trim().slice(0, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    const matchingVisitors = user.role === "visitor" ? [] : await findMatchingVisitorIds(expression)
    filter.$or = [{ purpose: expression }, ...(matchingVisitors.length ? [{ visitor: { $in: matchingVisitors } }] : [])]
  }
  const [data, total, summaryRows] = await Promise.all([
    findAppointments(filter, { page, limit }),
    countAppointments(filter),
    aggregateAppointmentSummary(baseFilter),
  ])
  return { data, page, limit, total, totalPages: Math.ceil(total / limit), summary: summaryRows[0] || { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 } }
}

export const getAppointmentDetails = async (appointmentId, user) => {
  if (!mongoose.isValidObjectId(appointmentId)) throw new HttpError(400, "Invalid appointment ID.")
  if (user.role === "visitor") {
    const appointment = await findAppointmentByVisitor(appointmentId, user._id)
    if (!appointment) throw new HttpError(404, "Appointment not found.")
    return appointment
  }
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const appointment = await findAppointmentByOrganization(appointmentId, user.organizationId)
  if (!appointment) throw new HttpError(404, "Appointment not found in your organization.")
  return appointment
}

export const reviewAppointment = async (appointmentId, organizationId, status) => {
  if (!mongoose.isValidObjectId(appointmentId)) throw new HttpError(400, "Invalid appointment ID.")
  if (!["approved", "rejected"].includes(status)) throw new HttpError(400, "Status must be approved or rejected.")
  const existing = await findAppointmentByOrganization(appointmentId, organizationId)
  if (!existing) throw new HttpError(404, "Appointment not found in your organization.")
  if (existing.status !== "pending") throw new HttpError(409, `Cannot change an appointment from ${existing.status}.`)
  const appointment = await updatePendingAppointment(appointmentId, organizationId, status)
  if (!appointment) throw new HttpError(409, "Appointment status changed. Refresh and try again.")
  return appointment
}

export const cancelAppointment = async (appointmentId, user) => {
  if (!mongoose.isValidObjectId(appointmentId)) throw new HttpError(400, "Invalid appointment ID.")
  if (user.role !== "visitor" && !user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (user.role !== "visitor") throw new HttpError(403, "Only the visitor who requested an appointment can cancel it.")
  const filter = { visitor: user._id }
  const scopedAppointment = await findAppointmentByVisitor(appointmentId, user._id)
  if (!scopedAppointment) throw new HttpError(404, "Appointment not found.")
  if (scopedAppointment.status !== "pending") throw new HttpError(409, "Only pending appointments can be cancelled.")
  const appointment = await cancelPendingAppointment(appointmentId, filter, user._id)
  if (!appointment) throw new HttpError(409, "Appointment changed before cancellation. Refresh and try again.")
  return appointment
}

export const editAppointment = async (appointmentId, user, payload = {}) => {
  if (user.role !== "visitor") throw new HttpError(403, "Only visitors can edit their appointment requests.")
  if (!mongoose.isValidObjectId(appointmentId)) throw new HttpError(400, "Invalid appointment ID.")
  const purpose = typeof payload.purpose === "string" ? payload.purpose.trim() : ""
  const visitDate = new Date(payload.visitDate)
  if (!purpose || purpose.length > 500) throw new HttpError(400, "Purpose is required and must be 500 characters or fewer.")
  if (!payload.visitDate || Number.isNaN(visitDate.getTime()) || visitDate <= new Date()) throw new HttpError(400, "Visit date must be a valid future date.")
  const appointment = await updatePendingAppointmentByVisitor(appointmentId, user._id, { purpose, visitDate })
  if (!appointment) {
    const existing = await findAppointmentByVisitor(appointmentId, user._id)
    if (!existing) throw new HttpError(404, "Appointment not found.")
    throw new HttpError(409, `Only pending appointments can be edited. This request is ${existing.status}.`)
  }
  return appointment
}
