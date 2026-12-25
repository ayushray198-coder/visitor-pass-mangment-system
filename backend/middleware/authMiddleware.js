import { validateAccessSession } from "../modules/auth/auth.service.js"
import { auditAuthDenial } from "../modules/auth/auth-audit.js"

const readAccessCookie = (req) => {
  const entry = (req.headers.cookie || "").split(";").map((item) => item.trim()).find((item) => item.startsWith("accessToken="))
  if (!entry) return ""
  try { return decodeURIComponent(entry.slice("accessToken=".length)) } catch { return "" }
}

export const protect = async (req, res, next) => {
  if (req.get("x-visitflow-request") !== "1") {
    return res.status(403).json({ success: false, code: "FORBIDDEN", message: "Secure request verification failed." })
  }
  try {
    const { user, session, claims } = await validateAccessSession(readAccessCookie(req))
    req.user = user
    req.authSession = session
    req.authClaims = claims
    req.orgId = user.organizationId
    req.role = user.role
    return next()
  } catch (error) {
    const status = error.statusCode || 401
    auditAuthDenial("access.denied", { requestId: req.id, reason: error.code || "UNAUTHENTICATED" })
    return res.status(status).json({
      success: false,
      code: error.code || "UNAUTHENTICATED",
      message: status >= 500 ? "Authentication service is unavailable." : error.message,
    })
  }
}

export default protect
