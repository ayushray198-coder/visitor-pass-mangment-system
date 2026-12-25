import Visitor from "./visitor.model.js"

export const createVisitorRecord = (data) => Visitor.create(data)
export const findVisitorByEmail = (organizationId, email, excludeId) => Visitor.findOne({ organizationId, email, deletedAt: null, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })
export const findVisitors = (filter, { page, limit }) => Visitor.find({ ...filter, deletedAt: null }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
export const countVisitors = (filter) => Visitor.countDocuments({ ...filter, deletedAt: null })
export const findVisitorById = (id, organizationId) => Visitor.findOne({ _id: id, organizationId, deletedAt: null }).populate("createdBy", "name email")
export const updateVisitorByOrganization = (id, organizationId, data) => Visitor.findOneAndUpdate({ _id: id, organizationId, deletedAt: null }, { $set: data }, { returnDocument: "after", runValidators: true }).populate("createdBy", "name email")
export const softDeleteVisitorByOrganization = (id, organizationId, userId) => Visitor.findOneAndUpdate({ _id: id, organizationId, deletedAt: null }, { $set: { deletedAt: new Date(), deletedBy: userId } }, { returnDocument: "after" })
export const aggregateVisitorSummary = (organizationId) => Visitor.aggregate([
  { $match: { organizationId, deletedAt: null } },
  { $group: {
    _id: null,
    total: { $sum: 1 },
    pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
    checkedIn: { $sum: { $cond: [{ $eq: ["$status", "checked-in"] }, 1, 0] } },
    checkedOut: { $sum: { $cond: [{ $eq: ["$status", "checked-out"] }, 1, 0] } },
  } },
])
