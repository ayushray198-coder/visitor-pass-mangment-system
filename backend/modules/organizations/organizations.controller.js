import { createOrganization as createOrganizationService, deactivateCurrentOrganization as deactivateOrganizationService, getCurrentOrganization as getCurrentOrganizationService, listOrganizations, updateCurrentOrganization as updateOrganizationService } from "./organizations.service.js"
import { sendControllerError } from "../shared/http-error.js"
import { replaceUserSessions } from "../auth/auth.service.js"
import { requestSessionMetadata, sendSession } from "../auth/session-cookie.js"

export const createOrganization = async (req, res) => {
  try {
    const data = await createOrganizationService(req.user, req.body)
    const session = await replaceUserSessions(data.user.id, requestSessionMetadata(req))
    return sendSession(res, {
      ...session,
      user: {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.role,
        organizationId: session.organizationId,
      },
      organization: data.organization,
    }, 201, "Organization created successfully")
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getOrganizations = async (req, res) => {
  try {
    const data = await listOrganizations(req.query)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const updateCurrentOrganization = async (req, res) => {
  try {
    const data = await updateOrganizationService(req.user, req.body)
    return res.status(200).json({ success: true, message: "Organization settings updated.", data })
  } catch (error) { return sendControllerError(res, error) }
}

export const getCurrentOrganization = async (req, res) => {
  try {
    const data = await getCurrentOrganizationService(req.user)
    return res.status(200).json({ success: true, data })
  } catch (error) { return sendControllerError(res, error) }
}

export const deactivateCurrentOrganization = async (req, res) => {
  try {
    const data = await deactivateOrganizationService(req.user)
    return res.status(200).json({ success: true, message: "Organization deactivated.", data })
  } catch (error) { return sendControllerError(res, error) }
}
