import User from "./user.model.js"

export const findOrganizationUsers = (filter, { page, limit, sort }) => User.find(filter)
  .select("-password -resetPasswordToken -resetPasswordExpire -passwordResetRequestedAt -authVersion")
  .sort(sort === "recent" ? { createdAt: -1, _id: -1 } : { name: 1, _id: 1 })
  .skip((page - 1) * limit)
  .limit(limit)
export const countOrganizationUsers = (filter) => User.countDocuments(filter)
export const aggregateOrganizationUserSummary = (filter) => User.aggregate([
  { $match: filter },
  { $group: {
    _id: null,
    total: { $sum: 1 },
    active: { $sum: { $cond: [{ $ne: ["$isActive", false] }, 1, 0] } },
    inactive: { $sum: { $cond: [{ $eq: ["$isActive", false] }, 1, 0] } },
    admins: { $sum: { $cond: [{ $eq: ["$role", "admin"] }, 1, 0] } },
    employees: { $sum: { $cond: [{ $eq: ["$role", "employee"] }, 1, 0] } },
    security: { $sum: { $cond: [{ $eq: ["$role", "security"] }, 1, 0] } },
    visitors: { $sum: { $cond: [{ $eq: ["$role", "visitor"] }, 1, 0] } },
  } },
])
export const updateUserRoleByOrganization = (userId, organizationId, role) => User.findOneAndUpdate(
  { _id: userId, organizationId },
  { $set: { role }, $inc: { authVersion: 1 } },
  { returnDocument: "after", runValidators: true }
)
export const updateUserStatusByOrganization = (userId, organizationId, isActive) => User.findOneAndUpdate(
  { _id: userId, organizationId },
  { $set: { isActive }, $inc: { authVersion: 1 } },
  { returnDocument: "after", runValidators: true }
).select("-password -resetPasswordToken -resetPasswordExpire -passwordResetRequestedAt -authVersion")
export const findUserByEmail = (email) => User.findOne({ email })
export const assignStaffToOrganization = (userId, organizationId, data) => User.findOneAndUpdate(
  { _id: userId, $or: [{ organizationId: null }, { organizationId }] },
  { $set: { ...data, organizationId }, $inc: { authVersion: 1 } },
  { returnDocument: "after", runValidators: true }
).select("name email role department notes isActive organizationId")
export const removeOrganizationAccess = (userId, organizationId) => User.findOneAndUpdate(
  { _id: userId, organizationId, role: { $in: ["admin", "employee", "security"] } },
  { $set: { organizationId: null, role: "visitor", department: "", notes: "" }, $inc: { authVersion: 1 } },
  { returnDocument: "after", runValidators: true }
).select("name email role department notes isActive organizationId")
