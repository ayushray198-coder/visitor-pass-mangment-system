import CheckLog from "./check-log.model.js"
import Pass from "../passes/pass.model.js"
import User from "../users/user.model.js"
import Visitor from "../visitors/visitor.model.js"

export const findPassByCode = (passCode, organizationId) => Pass.findOne({ passCode, organizationId }).populate("visitorId")
export const createCheckLog = (data) => CheckLog.create(data)
export const deleteCheckLog = (id) => CheckLog.deleteOne({ _id: id })
export const markPassUsed = (passId, organizationId, now) => Pass.findOneAndUpdate(
  { _id: passId, organizationId, status: "active", validTill: { $gte: now } },
  { $set: { status: "used" } },
  { returnDocument: "after" }
)
export const expireActivePass = (passId, organizationId, now) => Pass.findOneAndUpdate(
  { _id: passId, organizationId, status: "active", validTill: { $lt: now } },
  { $set: { status: "expired" } },
  { returnDocument: "after" },
)
export const findOpenCheckLog = (passId, organizationId) => CheckLog.findOne({ passId, organizationId, checkOutTime: null })
export const completeCheckLog = (id, organizationId, data) => CheckLog.findOneAndUpdate(
  { _id: id, organizationId, checkOutTime: null },
  { $set: data },
  { returnDocument: "after" }
)
export const markPassExpired = (passId, organizationId) => Pass.updateOne({ _id: passId, organizationId, status: "used" }, { $set: { status: "expired" } })
export const updateVisitorStatus = (organizationId, email, status) => Visitor.updateOne({ organizationId, email }, { $set: { status } })
export const findCheckLogs = (filter, { page, limit }) => CheckLog.find(filter)
  .populate("visitorId", "name email")
  .populate("passId", "passCode")
  .sort({ checkInTime: -1, createdAt: -1 })
  .skip((page - 1) * limit)
  .limit(limit)
export const countCheckLogs = (filter) => CheckLog.countDocuments(filter)
export const findUserIdsBySearch = (expression) => User.find({ $or: [{ name: expression }, { email: expression }] }).distinct("_id")
export const findPassIdsBySearch = (organizationId, expression) => Pass.find({ organizationId, passCode: expression }).distinct("_id")
export const aggregateCheckLogSummary = (filter) => CheckLog.aggregate([
  { $match: filter },
  { $group: {
    _id: null,
    total: { $sum: 1 },
    inside: { $sum: { $cond: [{ $eq: [{ $ifNull: ["$checkOutTime", null] }, null] }, 1, 0] } },
    completed: { $sum: { $cond: [{ $ne: [{ $ifNull: ["$checkOutTime", null] }, null] }, 1, 0] } },
    averageDurationMinutes: { $avg: { $cond: [{ $and: [{ $ne: [{ $ifNull: ["$checkOutTime", null] }, null] }, { $ne: [{ $ifNull: ["$checkInTime", null] }, null] }] }, { $divide: [{ $subtract: ["$checkOutTime", "$checkInTime"] }, 60000] }, null] } },
  } },
])
