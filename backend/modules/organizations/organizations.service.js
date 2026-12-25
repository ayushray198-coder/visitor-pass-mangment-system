import validator from "validator"
import { HttpError } from "../shared/http-error.js"
import {
  assignOrganizationToVisitor,
  createOrganizationRecord,
  deleteOrganizationRecord,
  findActiveOrganizations,
  findOrganizationBySlug,
  findOrganizationById,
  updateOrganizationById,
  deactivateOrganizationById,
} from "./organizations.repository.js"
import { revokeOrganizationSessions } from "../auth/auth.repository.js"

const generateSlug = (name) => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export const createOrganization = async (user, payload = {}) => {
  const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 120) : ""
  const logo = typeof payload.logo === "string" ? payload.logo.trim().slice(0, 2048) : ""
  const address = typeof payload.address === "string" ? payload.address.trim() : ""
  const visitorInstructions = typeof payload.visitorInstructions === "string" ? payload.visitorInstructions.trim() : ""
  if (name.length < 2) throw new HttpError(400, "Organization name must be at least 2 characters.")
  if (address.length > 300 || visitorInstructions.length > 600) throw new HttpError(400, "Address or visitor instructions are too long.")
  if (logo && !validator.isURL(logo, { require_protocol: true, protocols: ["http", "https"] })) {
    throw new HttpError(400, "Logo must be a valid HTTP or HTTPS URL.")
  }
  if (user.role !== "visitor" || user.organizationId) throw new HttpError(409, "Your account already belongs to an organization.")

  const slug = generateSlug(name)
  if (!slug) throw new HttpError(400, "Organization name must include letters or numbers.")
  if (await findOrganizationBySlug(slug)) throw new HttpError(409, "An organization with this name already exists.")

  let organization
  try {
    organization = await createOrganizationRecord({ name, slug, logo: logo || undefined, address, visitorInstructions, createdBy: user._id })
    const updatedUser = await assignOrganizationToVisitor(user._id, organization._id)
    if (!updatedUser) throw new HttpError(409, "Your account changed while the organization was being created. Refresh and try again.")
    return { organization, user: { id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role, organizationId: updatedUser.organizationId } }
  } catch (error) {
    if (organization) await deleteOrganizationRecord(organization._id)
    if (error.code === 11000) throw new HttpError(409, "An organization with this name already exists.")
    throw error
  }
}

export const listOrganizations = (query = {}) => {
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 80) : ""
  return findActiveOrganizations(search)
}

export const getCurrentOrganization = async (user) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const organization = await findOrganizationById(user.organizationId)
  if (!organization) throw new HttpError(404, "Organization not found.")
  return organization
}

export const updateCurrentOrganization = async (user, payload = {}) => {
  if (user.role !== "admin" || !user.organizationId) throw new HttpError(403, "Only an organization admin can update organization settings.")
  const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 120) : ""
  const logo = typeof payload.logo === "string" ? payload.logo.trim().slice(0, 2048) : ""
  const address = typeof payload.address === "string" ? payload.address.trim() : ""
  const visitorInstructions = typeof payload.visitorInstructions === "string" ? payload.visitorInstructions.trim() : ""
  if (name.length < 2) throw new HttpError(400, "Organization name must be at least 2 characters.")
  if (address.length > 300 || visitorInstructions.length > 600) throw new HttpError(400, "Address or visitor instructions are too long.")
  if (logo && !validator.isURL(logo, { require_protocol: true, protocols: ["http", "https"] })) throw new HttpError(400, "Logo must be a valid HTTP or HTTPS URL.")
  const slug = generateSlug(name)
  if (!slug) throw new HttpError(400, "Organization name must include letters or numbers.")
  const duplicate = await findOrganizationBySlug(slug)
  if (duplicate && duplicate._id.toString() !== user.organizationId.toString()) throw new HttpError(409, "An organization with this name already exists.")
  const organization = await updateOrganizationById(user.organizationId, { name, slug, logo: logo || "", address, visitorInstructions })
  if (!organization) throw new HttpError(404, "Active organization not found.")
  return organization
}

export const deactivateCurrentOrganization = async (user) => {
  if (user.role !== "admin" || !user.organizationId) throw new HttpError(403, "Only an organization admin can deactivate the organization.")
  const organization = await deactivateOrganizationById(user.organizationId)
  if (!organization) throw new HttpError(404, "Active organization not found.")
  await revokeOrganizationSessions(user.organizationId, "organization_deactivated")
  return organization
}
