import Organization from "./organization.model.js"
import User from "../users/user.model.js"

export const findOrganizationBySlug = (slug) => Organization.findOne({ slug })
export const findOrganizationById = (id) => Organization.findById(id)
export const createOrganizationRecord = (data) => Organization.create(data)
export const deleteOrganizationRecord = (id) => Organization.deleteOne({ _id: id })
export const findActiveOrganizations = (search = "") => {
  const filter = { isActive: true }
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    filter.$or = [{ name: expression }, { slug: expression }, { address: expression }]
  }
  return Organization.find(filter).select("name slug logo address visitorInstructions").sort({ name: 1 }).limit(100).lean()
}
export const assignOrganizationToVisitor = (userId, organizationId) => User.findOneAndUpdate(
  { _id: userId, role: "visitor", organizationId: null },
  { $set: { role: "admin", organizationId }, $inc: { authVersion: 1 } },
  { returnDocument: "after", runValidators: true }
)
export const updateOrganizationById = (id, data) => Organization.findOneAndUpdate({ _id: id, isActive: true }, { $set: data }, { returnDocument: "after", runValidators: true })
export const deactivateOrganizationById = (id) => Organization.findOneAndUpdate({ _id: id, isActive: true }, { $set: { isActive: false } }, { returnDocument: "after", runValidators: true })
