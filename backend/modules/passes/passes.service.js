import crypto from "crypto"
import QRCode from "qrcode"
import mongoose from "mongoose"
import { generateVisitorPdf } from "../../utills/genratePdf.js"
import { sendPassEmail } from "../../services/emailService.js"
import { HttpError } from "../shared/http-error.js"
import {
  aggregatePassSummary,
  countPassRecords,
  createPassRecord,
  expireActivePasses,
  findMatchingPassUserIds,
  findOrganizationAppointment,
  findPassByIdForUser,
  findPassForAppointment,
  findPassRecords,
  findPopulatedPassById,
  findVisitorAccount,
  revokePassByOrganization,
} from "./passes.repository.js"

export const generatePass = async (user, appointmentId) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (!mongoose.isValidObjectId(appointmentId)) throw new HttpError(400, "A valid appointment ID is required.")
  const appointment = await findOrganizationAppointment(appointmentId, user.organizationId)
  if (!appointment) throw new HttpError(404, "Appointment not found in your organization.")
  if (appointment.status !== "approved") throw new HttpError(409, "Only approved appointments can receive a pass.")
  const existingPass = await findPassForAppointment(appointmentId)
  if (existingPass) return { pass: existingPass, alreadyExists: true }

  const passCode = crypto.randomBytes(6).toString("hex")
  const qrCode = await QRCode.toDataURL(passCode)
  const pass = await createPassRecord({
    appointmentId: appointment._id,
    visitorId: appointment.visitor,
    qrCode,
    passCode,
    validTill: appointment.visitDate,
    organizationId: appointment.organizationId,
  })
  const [populatedPass, visitor] = await Promise.all([
    findPopulatedPassById(pass._id),
    findVisitorAccount(appointment.visitor),
  ])
  if (!visitor) throw new HttpError(404, "The visitor account linked to this appointment no longer exists.")
  let emailSent = false
  try {
    const pdfPath = await generateVisitorPdf({ visitorName: visitor.name, passCode, qrCode, photo: visitor.photo })
    await sendPassEmail({ to: visitor.email, pdfPath })
    emailSent = true
  } catch {
    emailSent = false
  }
  return { pass: populatedPass, emailSent, alreadyExists: false }
}

export const listPasses = async (user, params = {}) => {
  if (user.role !== "visitor" && !user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const scope = user.role === "visitor" ? { visitorId: user._id } : { organizationId: user.organizationId }
  await expireActivePasses(scope)
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 10))
  const status = params.status || "all"
  if (!["all", "active", "used", "expired", "revoked"].includes(status)) throw new HttpError(400, "Invalid pass status filter.")
  const baseFilter = user.role === "visitor" ? { visitorId: user._id } : { organizationId: user.organizationId }
  const filter = { ...baseFilter }
  if (status !== "all") filter.status = status
  const search = String(params.search || "").trim().slice(0, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    const visitorIds = user.role === "visitor" ? [] : await findMatchingPassUserIds(expression)
    filter.$or = [{ passCode: expression }, ...(visitorIds.length ? [{ visitorId: { $in: visitorIds } }] : [])]
  }
  const now = new Date()
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  const [data, total, summaryRows] = await Promise.all([
    findPassRecords(filter, { page, limit }),
    countPassRecords(filter),
    aggregatePassSummary(baseFilter, now, nextWeek),
  ])
  return { data, page, limit, total, totalPages: Math.ceil(total / limit), summary: summaryRows[0] || { total: 0, active: 0, used: 0, expired: 0, revoked: 0, expiringSoon: 0 } }
}

export const getPassDetails = async (id, user) => {
  if (user.role !== "visitor" && !user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Invalid pass ID.")
  const scope = user.role === "visitor" ? { visitorId: user._id } : { organizationId: user.organizationId }
  const pass = await findPassByIdForUser(id, scope)
  if (!pass) throw new HttpError(404, "Pass not found.")
  return pass
}

export const revokePass = async (id, user) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Invalid pass ID.")
  const pass = await revokePassByOrganization(id, user.organizationId, user._id)
  if (!pass) {
    const existing = await findPassByIdForUser(id, { organizationId: user.organizationId })
    if (!existing) throw new HttpError(404, "Pass not found in your organization.")
    throw new HttpError(409, `Only active passes can be revoked. This pass is ${existing.status}.`)
  }
  return pass
}
