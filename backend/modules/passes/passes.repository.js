import Pass from "./pass.model.js"
import Appointment from "../appointments/appointment.model.js"
import User from "../users/user.model.js"

const passPopulation = (query) => query
  .populate("appointmentId")
  .populate("visitorId", "name email phone photo")
  .populate("organizationId", "name address visitorInstructions")

export const findOrganizationAppointment = (appointmentId, organizationId) => Appointment.findOne({ _id: appointmentId, organizationId })
export const findPassForAppointment = (appointmentId) => Pass.findOne({ appointmentId })
export const createPassRecord = (data) => Pass.create(data)
export const expireActivePasses = (scope, now = new Date()) => Pass.updateMany(
  { ...scope, status: "active", validTill: { $lt: now } },
  { $set: { status: "expired" } },
)
export const findPopulatedPassById = (id) => passPopulation(Pass.findById(id))
export const findVisitorAccount = (id) => User.findById(id).select("name email photo")
export const findMatchingPassUserIds = (expression) => User.find({ $or: [{ name: expression }, { email: expression }] }).distinct("_id")
export const findPassRecords = (filter, { page, limit }) => passPopulation(Pass.find(filter))
  .sort({ createdAt: -1, _id: -1 })
  .skip((page - 1) * limit)
  .limit(limit)
export const countPassRecords = (filter) => Pass.countDocuments(filter)
export const aggregatePassSummary = (filter, now, nextWeek) => Pass.aggregate([
  { $match: filter },
  { $group: {
    _id: null,
    total: { $sum: 1 },
    active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
    used: { $sum: { $cond: [{ $eq: ["$status", "used"] }, 1, 0] } },
    expired: { $sum: { $cond: [{ $eq: ["$status", "expired"] }, 1, 0] } },
    revoked: { $sum: { $cond: [{ $eq: ["$status", "revoked"] }, 1, 0] } },
    expiringSoon: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $gte: ["$validTill", now] }, { $lte: ["$validTill", nextWeek] }] }, 1, 0] } },
  } },
])
export const findPassByIdForUser = (id, filter) => passPopulation(Pass.findOne({ _id: id, ...filter }))
export const revokePassByOrganization = (id, organizationId, userId) => Pass.findOneAndUpdate(
  { _id: id, organizationId, status: "active" },
  { $set: { status: "revoked", revokedAt: new Date(), revokedBy: userId } },
  { returnDocument: "after", runValidators: true }
)
