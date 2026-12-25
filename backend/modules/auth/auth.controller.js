import {
  authenticateUser,
  beginSignup,
  getCurrentProfile,
  requestPasswordReset,
  getSessionStatus,
  refreshUserSession,
  revokeRefreshSession,
  revokeAllUserSessions,
  listSessions,
  revokeUserSession,
  resetPasswordWithToken,
  updateCurrentPassword,
  updateCurrentProfile,
  verifySignupOtp,
} from "./auth.service.js"
import { sendControllerError } from "../shared/http-error.js"
import { auditAuthDenial, auditAuthEvent } from "./auth-audit.js"
import { clearSessionCookies, readAccessCookie, readRefreshCookie, requestSessionMetadata, sendSession } from "./session-cookie.js"

export const signup = async (req, res) => {
  try {
    await beginSignup(req.body, req.file?.path || "")
    return res.status(202).json({ success: true, message: "Verification code sent to your email." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const verifyOtp = async (req, res) => {
  try {
    const data = await verifySignupOtp(req.body.email, req.body.otp, requestSessionMetadata(req))
    return sendSession(res, data, 201, "Account created successfully.")
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const login = async (req, res) => {
  let sessionData
  try {
    sessionData = await authenticateUser(req.body.email, req.body.password, requestSessionMetadata(req))
    const response = sendSession(res, sessionData, 200, "Login successful.")
    auditAuthEvent("login.succeeded", { requestId: req.id, sessionId: sessionData.sessionId })
    return response
  } catch (error) {
    if (error.statusCode === 401) auditAuthDenial("login.failed", { requestId: req.id, reason: error.code || "UNAUTHENTICATED" })
    else if ((error.statusCode || 500) >= 500) {
      // A failed login must never leave browser credentials behind, including
      // stale cookies from a previous attempt or a partially completed issue.
      clearSessionCookies(res)
      auditAuthEvent("login.internal_error", { requestId: req.id, reason: error.name || "Error" })
    }
    if (sessionData?.refreshToken) {
      clearSessionCookies(res)
      try { await revokeRefreshSession(sessionData.refreshToken, sessionData.accessToken) }
      catch (cleanupError) {
        auditAuthDenial("login.session_cleanup_failed", { requestId: req.id, sessionId: sessionData.sessionId, reason: cleanupError.name || "Error" })
      }
    }
    return sendControllerError(res, error)
  }
}

export const getCurrentUser = async (req, res) => {
  try {
    const data = await getCurrentProfile(req.user._id)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getSession = async (req, res) => {
  if (req.get("x-visitflow-request") !== "1") return res.status(403).json({ success: false, code: "FORBIDDEN", message: "Secure request verification failed." })
  try {
    const status = await getSessionStatus(readAccessCookie(req), readRefreshCookie(req))
    if (status.clearCookies) clearSessionCookies(res)
    const { clearCookies: _clearCookies, ...publicStatus } = status
    auditAuthEvent("session.checked", { requestId: req.id, sessionId: publicStatus.sessionId, reason: publicStatus.code || publicStatus.status })
    return res.status(200).json({ success: true, data: publicStatus })
  } catch (error) {
    if (error.statusCode === 401) clearSessionCookies(res)
    return sendControllerError(res, error)
  }
}

export const updateCurrentUser = async (req, res) => {
  try {
    const data = await updateCurrentProfile(req.user._id, req.body)
    return res.status(200).json({ success: true, message: "Profile updated.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const changeCurrentUserPassword = async (req, res) => {
  try {
    const session = await updateCurrentPassword(req.user._id, req.body, requestSessionMetadata(req))
    return sendSession(res, session, 200, "Password changed. Other sessions have been signed out.")
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const refreshSession = async (req, res) => {
  if (req.get("x-refresh-request") !== "1") return res.status(403).json({ success: false, message: "Refresh request verification failed." })
  try {
    const data = await refreshUserSession(readRefreshCookie(req), requestSessionMetadata(req))
    return sendSession(res, data, 200, "Session refreshed.")
  } catch (error) {
    if (error.statusCode === 401) {
      auditAuthDenial("refresh.failed", { requestId: req.id, reason: error.code || "REFRESH_TOKEN_INVALID" })
      clearSessionCookies(res)
    }
    return sendControllerError(res, error)
  }
}

export const logoutSession = async (req, res) => {
  if (req.get("x-refresh-request") !== "1") return res.status(403).json({ success: false, message: "Logout request verification failed." })
  try {
    await revokeRefreshSession(readRefreshCookie(req), readAccessCookie(req))
    clearSessionCookies(res)
    return res.status(200).json({ success: true, message: "Signed out successfully." })
  } catch (error) {
    clearSessionCookies(res)
    return sendControllerError(res, error)
  }
}

export const getSessions = async (req, res) => {
  try {
    const sessions = await listSessions(req.user._id)
    return res.status(200).json({ success: true, data: sessions.map((session) => ({ ...session.toObject(), isCurrent: session.sessionId === req.authSession.sessionId })) })
  }
  catch (error) { return sendControllerError(res, error) }
}

export const deleteSession = async (req, res) => {
  try {
    const revoked = await revokeUserSession(req.user._id, req.params.sessionId)
    if (!revoked) return res.status(404).json({ success: false, code: "SESSION_REVOKED", message: "Session not found." })
    if (req.params.sessionId === req.authSession.sessionId) clearSessionCookies(res)
    return res.status(200).json({ success: true, message: "Session revoked." })
  } catch (error) { return sendControllerError(res, error) }
}

export const logoutAll = async (req, res) => {
  try {
    await revokeAllUserSessions(req.user._id, req.authSession.sessionId)
    clearSessionCookies(res)
    return res.status(200).json({ success: true, message: "All sessions signed out." })
  } catch (error) {
    clearSessionCookies(res)
    return sendControllerError(res, error)
  }
}

export const forgotPassword = async (req, res) => {
  try {
    const result = await requestPasswordReset(req.body.email)
    return res.status(result.status).json(result.body)
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const resetPassword = async (req, res) => {
  try {
    await resetPasswordWithToken(req.params.token, req.body.password)
    return res.status(200).json({ success: true, message: "Password reset successful." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
