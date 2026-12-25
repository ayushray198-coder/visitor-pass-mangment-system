import Appointment from "./appointment.model.js"
import Organization from "../organizations/organization.model.js"
import User from "../users/user.model.js"

export const activeOrganizationExists = (organizationId) => Organization.exists({ _id: organizationId, isActive: true })
export const createAppointmentRecord = (data) => Appointment.create(data)
export const findAppointments = (filter, { page, limit }) => Appointment.find(filter)
  .populate("visitor", "name email")
  .populate("organizationId", "name address visitorInstructions")
  .sort({ visitDate: 1, createdAt: -1 })
  .skip((page - 1) * limit)
  .limit(limit)
export const countAppointments = (filter) => Appointment.countDocuments(filter)
export const findMatchingVisitorIds = (expression) => User.find({ $or: [{ name: expression }, { email: expression }] }).distinct("_id")
export const aggregateAppointmentSummary = (filter) => Appointment.aggregate([
  { $match: filter },
  { $group: {
    _id: null,
    total: { $sum: 1 },
    pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
    approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
    rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
    cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
  } },
])
export const findAppointmentByOrganization = (id, organizationId) => Appointment.findOne({ _id: id, organizationId })
  .populate("visitor", "name email")
  .populate("organizationId", "name address visitorInstructions")
export const findAppointmentByVisitor = (id, visitorId) => Appointment.findOne({ _id: id, visitor: visitorId })
  .populate("visitor", "name email")
  .populate("organizationId", "name address visitorInstructions")
export const updatePendingAppointment = (id, organizationId, status) => Appointment.findOneAndUpdate(
  { _id: id, organizationId, status: "pending" },
  { $set: { status } },
  { returnDocument: "after", runValidators: true }
)
export const cancelPendingAppointment = (id, filter, userId) => Appointment.findOneAndUpdate(
  { _id: id, ...filter, status: "pending" },
  { $set: { status: "cancelled", cancelledAt: new Date(), cancelledBy: userId } },
  { returnDocument: "after", runValidators: true }
)
export const updatePendingAppointmentByVisitor = (id, visitorId, data) => Appointment.findOneAndUpdate(
  { _id: id, visitor: visitorId, status: "pending" },
  { $set: data },
  { returnDocument: "after", runValidators: true }
)
