import mongoose from "mongoose"
import validator from "validator"
import { HttpError } from "../shared/http-error.js"
import {
  aggregateVisitorSummary,
  countVisitors,
  createVisitorRecord,
  findVisitorByEmail,
  findVisitorById,
  findVisitors,
  softDeleteVisitorByOrganization,
  updateVisitorByOrganization,
} from "./visitors.repository.js"

const allowedStatuses = ["pending", "checked-in", "checked-out"]

export const createVisitor = async (user, payload = {}) => {
  if (!user?.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  let name = typeof payload.name === "string" ? payload.name.trim().slice(0, 120) : ""
  const email = validator.normalizeEmail(typeof payload.email === "string" ? payload.email.trim() : "")
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : ""
  const purpose = typeof payload.purpose === "string" ? payload.purpose.trim().slice(0, 500) : ""
  if (!name || !email || !phone || !purpose) throw new HttpError(400, "Name, email, phone, and visit purpose are required.")
  if (!validator.isEmail(email)) throw new HttpError(400, "Enter a valid email address.")
  if (!validator.isMobilePhone(phone, "en-IN")) throw new HttpError(400, "Enter a valid Indian phone number.")
  if (await findVisitorByEmail(user.organizationId, email)) throw new HttpError(409, "A visitor with this email already exists in your organization.")
  return createVisitorRecord({ name, email, phone, purpose, organizationId: user.organizationId, createdBy: user._id })
}

export const listVisitors = async (user, query = {}) => {
  if (!user?.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  const status = query.status || "all"
  if (status !== "all" && !allowedStatuses.includes(status)) throw new HttpError(400, "Invalid visitor status filter.")
  const filter = { organizationId: user.organizationId }
  if (status !== "all") filter.status = status
  const search = String(query.search || "").trim().slice(0, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    filter.$or = [{ name: expression }, { email: expression }, { phone: expression }, { purpose: expression }]
  }
  const [data, total, summaryRows] = await Promise.all([
    findVisitors(filter, { page, limit }),
    countVisitors(filter),
    aggregateVisitorSummary(user.organizationId),
  ])
  const summary = summaryRows[0] || { total: 0, pending: 0, checkedIn: 0, checkedOut: 0 }
  return { data, total, page, limit, summary, totalPages: Math.ceil(total / limit) }
}

export const getVisitorDetails = async (visitorId, user) => {
  if (!mongoose.isValidObjectId(visitorId)) throw new HttpError(400, "Invalid visitor ID.")
  const visitor = await findVisitorById(visitorId, user.organizationId)
  if (!visitor) throw new HttpError(404, "Visitor not found.")
  return visitor
}

export const updateVisitor = async (visitorId, user, payload = {}) => {
  if (!mongoose.isValidObjectId(visitorId)) throw new HttpError(400, "Invalid visitor ID.")
  if (!user?.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 120) : ""
  const email = validator.normalizeEmail(typeof payload.email === "string" ? payload.email.trim() : "")
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : ""
  const purpose = typeof payload.purpose === "string" ? payload.purpose.trim().slice(0, 500) : ""
  if (!name || !email || !phone || !purpose) throw new HttpError(400, "Name, email, phone, and visit purpose are required.")
  if (!validator.isEmail(email)) throw new HttpError(400, "Enter a valid email address.")
  if (!validator.isMobilePhone(phone, "en-IN")) throw new HttpError(400, "Enter a valid Indian phone number.")
  if (await findVisitorByEmail(user.organizationId, email, visitorId)) throw new HttpError(409, "A visitor with this email already exists in your organization.")
  const visitor = await updateVisitorByOrganization(visitorId, user.organizationId, { name, email, phone, purpose })
  if (!visitor) throw new HttpError(404, "Visitor not found.")
  return visitor
}

export const deleteVisitor = async (visitorId, user) => {
  if (!mongoose.isValidObjectId(visitorId)) throw new HttpError(400, "Invalid visitor ID.")
  if (!user?.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const visitor = await softDeleteVisitorByOrganization(visitorId, user.organizationId, user._id)
  if (!visitor) throw new HttpError(404, "Visitor not found.")
  return visitor
}
