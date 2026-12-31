import bcrypt from "bcryptjs"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import validator from "validator"
import { sendEmail, sendEmailOTP } from "../../services/emailService.js"
import { HttpError } from "../shared/http-error.js"
import { auditAuthDenial, auditAuthEvent } from "./auth-audit.js"
import {
  claimPasswordResetRequest,
  claimOtpRecord,
  consumePasswordResetToken,
  createOtpRecord,
  createRefreshSession,
  createUserFromOtp,
  deleteOtpRecordsByEmail,
  findExistingUserByEmail,
  findLatestOtpByEmail,
  findLoginAccount,
  findAccountByEmail,
  findAccountForRefresh,
  findAccountWithCredentials,
  findRefreshSessionById,
  findProfileById,
  incrementOtpAttempts,
  savePasswordResetToken,
  rotateRefreshSession,
  revokeRefreshSessionById,
  revokeUserSessions,
  findUserSessions,
  touchRefreshSession,
  updateProfileById,
  activeOrganizationExists,
} from "./auth.repository.js"

const secondsPerDay = 24 * 60 * 60
const configuredInteger = (name, fallback, min, max) => {
  const raw = process.env[name]
  if (raw === undefined || raw === "") return fallback
  const value = Number.parseInt(raw, 10)
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer from ${min} to ${max}.`)
  }
  return value
}
const accessTokenLifetimeSeconds = () => process.env.NODE_ENV === "production"
  ? secondsPerDay
  : configuredInteger("ACCESS_TOKEN_TTL_SECONDS", secondsPerDay, 1, secondsPerDay)
const refreshTokenLifetimeDays = () => configuredInteger("REFRESH_TOKEN_TTL_DAYS", 7, 1, 365)
const accessTokenMaxAge = () => accessTokenLifetimeSeconds() * 1000
const refreshTokenMaxAge = () => refreshTokenLifetimeDays() * secondsPerDay * 1000
const hashRefreshToken = (token) => crypto.createHash("sha256").update(token).digest("hex")
const maxSessionLifetime = () => Math.min(365, Math.max(7, configuredInteger("MAX_SESSION_LIFETIME_DAYS", 30, 1, 365))) * secondsPerDay * 1000
const jwtOptions = () => ({ issuer: process.env.AUTH_TOKEN_ISSUER || "visitflow", audience: process.env.AUTH_TOKEN_AUDIENCE || "visitflow-web" })
const signingSecret = (name, purpose) => {
  const explicit = process.env[name]
  if (explicit) {
    if (explicit.length < 32) throw new Error(`${name} must contain at least 32 characters.`)
    return explicit
  }
  if (process.env.NODE_ENV === "production") throw new Error(`${name} must be configured in production.`)
  const master = process.env.JWT_SECRET
  if (!master) throw new Error(`${name} must be configured, or JWT_SECRET must be set in development.`)
  return crypto.createHmac("sha256", master).update(`visitflow:${purpose}`).digest("hex")
}
const accessSecret = () => signingSecret("ACCESS_TOKEN_SECRET", "access-token")
const refreshSecret = () => signingSecret("REFRESH_TOKEN_SECRET", "refresh-token")
export const assertAuthConfiguration = () => {
  const access = accessSecret()
  const refresh = refreshSecret()
  if (access === refresh) throw new Error("Access and refresh token secrets must be different.")
  accessTokenLifetimeSeconds()
  refreshTokenLifetimeDays()
  configuredInteger("MAX_SESSION_LIFETIME_DAYS", 30, 1, 365)
}

const publicAuthUser = (user) => ({
  id: String(user._id || user.id),
  name: user.name,
  email: user.email,
  role: user.role,
  organizationId: user.organizationId || null,
})

export const createAccessToken = (user, sessionId) => jwt.sign(
  { sub: String(user._id), sid: sessionId, role: user.role, authVersion: user.authVersion || 0, tokenUse: "access" },
  accessSecret(),
  { ...jwtOptions(), algorithm: "HS256", expiresIn: accessTokenLifetimeSeconds() }
)

export const createRefreshToken = (user, sessionId) => jwt.sign(
  { sub: String(user._id), sid: sessionId, tokenUse: "refresh", jti: crypto.randomUUID() },
  refreshSecret(),
  { ...jwtOptions(), algorithm: "HS256", expiresIn: `${refreshTokenLifetimeDays()}d` }
)

const expirationFromToken = (token) => {
  const claims = jwt.decode(token)
  return claims?.exp ? new Date(claims.exp * 1000).toISOString() : null
}

export const getAccessTokenExpiry = (rawToken) => {
  if (!rawToken) return null
  try {
    const claims = jwt.verify(rawToken, accessSecret(), { ...jwtOptions(), algorithms: ["HS256"], ignoreExpiration: true })
    return claims.tokenUse === "access" ? expirationFromToken(rawToken) : null
  } catch {
    return null
  }
}

const sessionUserIsUsable = async (user, session) => {
  if (!user || (user.authVersion || 0) !== session.authVersion) return false
  if (user.isActive === false) return false
  if (String(user.organizationId || "") !== String(session.tenantId || "")) return false
  if (user.role !== "visitor" && user.organizationId && !await activeOrganizationExists(user.organizationId)) return false
  return true
}

const sessionMetadata = (metadata = {}) => ({
  userAgent: String(metadata.userAgent || "").slice(0, 512),
  deviceLabel: String(metadata.deviceLabel || "Unknown device").slice(0, 120),
})

const issueSession = async (user, metadata = {}) => {
  const sessionId = crypto.randomUUID()
  const tokenFamilyId = crypto.randomUUID()
  const refreshToken = createRefreshToken(user, sessionId)
  const now = new Date()
  const absoluteExpiresAt = new Date(now.getTime() + maxSessionLifetime())
  const expiresAt = new Date(Math.min(now.getTime() + refreshTokenMaxAge(), absoluteExpiresAt.getTime()))
  // Mint both credentials before persisting the session. If signing fails, do
  // not leave a session in MongoDB that the browser never received.
  const accessToken = createAccessToken(user, sessionId)
  await createRefreshSession({
    sessionId,
    tokenFamilyId,
    userId: user._id,
    tenantId: user.organizationId || null,
    refreshTokenHash: hashRefreshToken(refreshToken),
    authVersion: user.authVersion || 0,
    expiresAt,
    absoluteExpiresAt,
    lastUsedAt: now,
    ...sessionMetadata(metadata),
  })
  auditAuthEvent("session.created", { sessionId })
  return {
    accessToken,
    accessTokenMaxAge: accessTokenMaxAge(),
    refreshToken,
    refreshTokenMaxAge: expiresAt.getTime() - now.getTime(),
    accessTokenExpiresAt: expirationFromToken(accessToken),
    refreshExpiresAt: expiresAt.toISOString(),
    sessionId,
  }
}

export const replaceUserSessions = async (userId, metadata = {}) => {
  const user = await findAccountForRefresh(userId)
  if (!user || user.isActive === false) throw new HttpError(401, "Account is unavailable.", "ACCOUNT_DISABLED")
  if (user.role !== "visitor" && user.organizationId && !await activeOrganizationExists(user.organizationId)) {
    throw new HttpError(403, "Organization is inactive.", "SESSION_REVOKED")
  }
  await revokeUserSessions(user._id, "account_changed")
  return { ...publicAuthUser(user), ...await issueSession(user, metadata) }
}

const verifyRefreshToken = (rawToken, allowExpired = false) => {
  try {
    return jwt.verify(rawToken, refreshSecret(), { ...jwtOptions(), algorithms: ["HS256"], ...(allowExpired ? { ignoreExpiration: true } : {}) })
  } catch (error) {
    if (error.name === "TokenExpiredError") throw new HttpError(401, "Refresh token expired.", "REFRESH_TOKEN_EXPIRED")
    throw new HttpError(401, "Refresh token is invalid.", "REFRESH_TOKEN_INVALID")
  }
}

const getRefreshSession = async (rawToken, { detectReuse = true } = {}) => {
  if (!rawToken) throw new HttpError(401, "Refresh token is missing.", "REFRESH_TOKEN_MISSING")
  const claims = verifyRefreshToken(rawToken, true)
  if (claims.tokenUse !== "refresh" || !claims.sid || !claims.sub || !claims.jti || !claims.exp) throw new HttpError(401, "Refresh token is invalid.", "REFRESH_TOKEN_INVALID")
  const session = await findRefreshSessionById(claims.sid)
  const now = new Date()
  if (!session || session.revokedAt) throw new HttpError(401, "Session was revoked.", "SESSION_REVOKED")
  if (String(session.userId) !== String(claims.sub)) {
    await revokeRefreshSessionById(session.sessionId, session.userId, "refresh_session_owner_mismatch", now)
    throw new HttpError(401, "Refresh session is invalid.", "REFRESH_TOKEN_INVALID")
  }
  const presentedHash = hashRefreshToken(rawToken)
  if (session.refreshTokenHash !== presentedHash) {
    if (detectReuse && session.usedRefreshTokenHashes.includes(presentedHash)) {
      await revokeRefreshSessionById(session.sessionId, session.userId, "refresh_token_reuse", now)
      auditAuthDenial("refresh.reuse_detected", { sessionId: session.sessionId, reason: "token_family_revoked" })
      throw new HttpError(401, "Refresh token reuse detected. Sign in again.", "REFRESH_TOKEN_REUSED")
    }
    if (!detectReuse && session.usedRefreshTokenHashes.includes(presentedHash)) {
      throw new HttpError(409, "Refresh token rotation is still being applied.", "REFRESH_TOKEN_ROTATED")
    }
    throw new HttpError(401, "Refresh token is invalid.", "REFRESH_TOKEN_INVALID")
  }
  if (claims.exp * 1000 <= now.getTime() || session.expiresAt <= now || session.absoluteExpiresAt <= now) {
    await revokeRefreshSessionById(session.sessionId, session.userId, "session_expired", now)
    throw new HttpError(401, "Session expired. Sign in again.", "SESSION_EXPIRED")
  }
  const user = await findAccountForRefresh(session.userId)
  if (!user || !await sessionUserIsUsable(user, session)) {
    await revokeRefreshSessionById(session.sessionId, session.userId, "account_or_tenant_changed", now)
    throw new HttpError(401, "Account is unavailable.", user?.isActive === false ? "ACCOUNT_DISABLED" : "SESSION_REVOKED")
  }
  return { session, user, claims, presentedHash }
}

export const validateAccessSession = async (rawToken) => {
  if (!rawToken) throw new HttpError(401, "Access token is missing.", "ACCESS_TOKEN_MISSING")
  let claims
  try {
    claims = jwt.verify(rawToken, accessSecret(), { ...jwtOptions(), algorithms: ["HS256"] })
  } catch (error) {
    if (error.name === "TokenExpiredError") throw new HttpError(401, "Access token expired.", "ACCESS_TOKEN_EXPIRED")
    throw new HttpError(401, "Access token is invalid.", "ACCESS_TOKEN_INVALID")
  }
  if (claims.tokenUse !== "access" || !claims.sid || !claims.sub) throw new HttpError(401, "Access token is invalid.", "ACCESS_TOKEN_INVALID")
  const session = await findRefreshSessionById(claims.sid)
  const now = new Date()
  if (!session || session.revokedAt) throw new HttpError(401, "Session was revoked.", "SESSION_REVOKED")
  if (session.expiresAt <= now || session.absoluteExpiresAt <= now) throw new HttpError(401, "Session expired.", "SESSION_EXPIRED")
  const user = await findAccountForRefresh(claims.sub)
  if (!user || user.isActive === false) throw new HttpError(401, "Account is unavailable.", "ACCOUNT_DISABLED")
  if (String(session.userId) !== String(user._id) || (user.authVersion || 0) !== (claims.authVersion || 0) || user.role !== claims.role || String(user.organizationId || "") !== String(session.tenantId || "")) {
    throw new HttpError(401, "Session is no longer valid.", "SESSION_REVOKED")
  }
  if (user.role !== "visitor" && user.organizationId && !await activeOrganizationExists(user.organizationId)) {
    await revokeRefreshSessionById(session.sessionId, user._id, "organization_disabled")
    throw new HttpError(401, "Organization is inactive.", "SESSION_REVOKED")
  }
  return { claims, session, user }
}

const asIsoDate = (value) => value ? new Date(value).toISOString() : null

export const createSessionStatusResolver = ({ validateAccess, getRefresh, touchSession, getAccessExpiry = () => null }) => async (accessToken, refreshToken) => {
  let invalidAccessCookie = false
  if (accessToken) {
    let accessSession
    try {
      accessSession = await validateAccess(accessToken)
    } catch (error) {
      if (error?.statusCode !== 401) throw error
      invalidAccessCookie = true
    }

    if (accessSession) {
      const { user, session } = accessSession
      let refreshSession = null
      if (refreshToken) {
        try {
          refreshSession = await getRefresh(refreshToken, { detectReuse: false })
          if (refreshSession.session.sessionId !== session.sessionId) {
            return { status: "refresh_pending", retryAfterMs: 250 }
          }
        } catch (error) {
          if (error?.statusCode !== 401 && error?.code !== "REFRESH_TOKEN_ROTATED") throw error
          // A request from another tab can carry the just-rotated old refresh
          // cookie while the browser is processing Set-Cookie. Keep a valid
          // access session alive and let an explicit refresh request perform
          // the replay check.
          refreshSession = null
        }
      }
      await touchSession(session.sessionId)
      return {
        status: "authenticated",
        user: publicAuthUser(user),
        sessionId: session.sessionId,
        accessTokenExpiresAt: asIsoDate(accessSession.claims?.exp ? accessSession.claims.exp * 1000 : null),
        refreshSessionAvailable: Boolean(refreshSession),
        refreshExpiresAt: asIsoDate(refreshSession?.session?.expiresAt),
      }
    }
  }

  if (!refreshToken) return {
    status: "unauthenticated",
    code: invalidAccessCookie ? "ACCESS_TOKEN_INVALID" : "SESSION_COOKIE_MISSING",
    ...(invalidAccessCookie ? { clearCookies: true } : {}),
  }
  try {
    const { user, session } = await getRefresh(refreshToken, { detectReuse: false })
    return {
      status: "recovery_required",
      canRecoverSession: true,
      user: publicAuthUser(user),
      sessionId: session.sessionId,
      accessTokenExpiresAt: getAccessExpiry(accessToken),
      refreshSessionAvailable: true,
      refreshExpiresAt: asIsoDate(session.expiresAt),
    }
  } catch (error) {
    if (error?.code === "REFRESH_TOKEN_ROTATED") {
      return { status: "refresh_pending", retryAfterMs: 250 }
    }
    if (error?.statusCode !== 401) throw error
    return { status: "unauthenticated", clearCookies: true, code: error.code || "REFRESH_TOKEN_INVALID" }
  }
}

export const getSessionStatus = createSessionStatusResolver({
  validateAccess: validateAccessSession,
  getRefresh: (token, options) => getRefreshSession(token, options),
  touchSession: (sessionId) => touchRefreshSession(sessionId),
  getAccessExpiry: getAccessTokenExpiry,
})

export const refreshUserSession = async (rawRefreshToken, metadata = {}) => {
  const now = new Date()
  const { session, user, presentedHash } = await getRefreshSession(rawRefreshToken)
  const refreshToken = createRefreshToken(user, session.sessionId)
  const expiresAt = new Date(Math.min(now.getTime() + refreshTokenMaxAge(), session.absoluteExpiresAt.getTime()))
  const rotated = await rotateRefreshSession(session.sessionId, presentedHash, hashRefreshToken(refreshToken), expiresAt, now)
  if (!rotated) {
    const latest = await findRefreshSessionById(session.sessionId)
    if (latest?.usedRefreshTokenHashes.includes(presentedHash)) {
      await revokeRefreshSessionById(session.sessionId, session.userId, "refresh_token_reuse", now)
      auditAuthDenial("refresh.concurrent_reuse_detected", { sessionId: session.sessionId, reason: "token_family_revoked" })
      throw new HttpError(401, "Refresh token reuse detected. Sign in again.", "REFRESH_TOKEN_REUSED")
    }
    throw new HttpError(401, "Session changed. Retry session recovery.", "SESSION_REVOKED")
  }
  await RefreshSessionActivity(session.sessionId, sessionMetadata(metadata))
  const accessToken = createAccessToken(user, session.sessionId)
  return {
    accessToken,
    accessTokenMaxAge: accessTokenMaxAge(),
    refreshToken,
    refreshTokenMaxAge: expiresAt.getTime() - now.getTime(),
    accessTokenExpiresAt: expirationFromToken(accessToken),
    refreshExpiresAt: expiresAt.toISOString(),
    user: publicAuthUser(user),
    sessionId: session.sessionId,
  }
}

export const revokeRefreshSession = async (rawRefreshToken, rawAccessToken = "") => {
  for (const [token, secret] of [[rawRefreshToken, refreshSecret()], [rawAccessToken, accessSecret()]]) {
    if (!token) continue
    try {
      const claims = jwt.verify(token, secret, { ...jwtOptions(), algorithms: ["HS256"], ignoreExpiration: true })
      if (claims.sid && claims.sub) {
        const revoked = await revokeRefreshSessionById(claims.sid, claims.sub, "user_logout")
        auditAuthEvent("session.revoked", { sessionId: claims.sid, reason: "user_logout" })
        return revoked
      }
    } catch { /* Malformed cookies are still cleared by the controller. */ }
  }
}

export const revokeAllUserSessions = (userId, currentSessionId = "") => revokeUserSessions(userId, currentSessionId ? "logout_all" : "user_logout")
export const listSessions = (userId) => findUserSessions(userId)
export const revokeUserSession = (userId, sessionId) => revokeRefreshSessionById(sessionId, userId, "user_revoked")

const RefreshSessionActivity = (sessionId, metadata = {}) => touchRefreshSession(sessionId, metadata)

export const beginSignup = async (payload = {}, photoUrl = "") => {
  const name = typeof payload.name === "string" ? payload.name.trim() : ""
  const email = validator.normalizeEmail(typeof payload.email === "string" ? payload.email.trim() : "")
  const password = payload.password
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : ""
  if (!name || !email || !password || !phone) throw new HttpError(400, "All fields are required.")
  if (!validator.isEmail(email)) throw new HttpError(400, "Enter a valid email address.")
  if (name.length < 2 || name.length > 80 || typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new HttpError(400, "Name must be 2–80 characters and password 8–128 characters.")
  }
  if (!validator.isMobilePhone(phone, "any")) throw new HttpError(400, "Enter a valid phone number.")
  if (await findExistingUserByEmail(email)) throw new HttpError(409, "An account already exists for this email.")

  const otp = crypto.randomInt(100000, 1000000).toString()
  await deleteOtpRecordsByEmail(email)
  await createOtpRecord({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    phone,
    photo: photoUrl,
    otp: crypto.createHash("sha256").update(otp).digest("hex"),
    attempts: 0,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  })
  try {
    await sendEmailOTP(email, otp)
  } catch {
    await deleteOtpRecordsByEmail(email)
    throw new HttpError(502, "OTP email could not be sent. Please try again.")
  }
  return true
}

export const verifySignupOtp = async (rawEmail, rawOtp, metadata = {}) => {
  const email = validator.normalizeEmail(typeof rawEmail === "string" ? rawEmail.trim() : "")
  const otp = String(rawOtp || "")
  if (!validator.isEmail(email) || !/^\d{6}$/.test(otp)) throw new HttpError(400, "Enter a valid email and six-digit code.")
  const record = await findLatestOtpByEmail(email)
  if (!record) throw new HttpError(400, "OTP not found. Request a new code.")
  if (record.attempts >= 5) throw new HttpError(429, "Too many attempts. Request a new code.")
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex")
  if (record.otp !== otpHash) {
    await incrementOtpAttempts(record._id)
    throw new HttpError(400, "Invalid verification code.")
  }
  if (!record.password) throw new HttpError(400, "Signup data is missing. Please sign up again.")
  const claimedOtp = await claimOtpRecord(record._id, new Date())
  if (!claimedOtp) throw new HttpError(409, "OTP was already used or expired. Request a new code.")
  const user = await createUserFromOtp(claimedOtp)
  await deleteOtpRecordsByEmail(email)
  return { ...publicAuthUser(user), ...await issueSession(user, metadata) }
}

export const authenticateUser = async (rawEmail, password, metadata = {}) => {
  const email = validator.normalizeEmail(typeof rawEmail === "string" ? rawEmail.trim() : "")
  if (!validator.isEmail(email) || typeof password !== "string" || !password) throw new HttpError(400, "Invalid credentials.")
  const user = await findLoginAccount(email)
  if (!user || !await bcrypt.compare(password, user.password)) throw new HttpError(401, "Invalid credentials.", "UNAUTHENTICATED")
  if (user.isActive === false) throw new HttpError(403, "Account is deactivated.")
  return { ...publicAuthUser(user), ...await issueSession(user, metadata) }
}

export const getCurrentProfile = async (userId) => {
  const user = await findProfileById(userId)
  if (!user) throw new HttpError(404, "Account not found.")
  return user
}

export const updateCurrentProfile = async (userId, payload = {}) => {
  const name = typeof payload.name === "string" ? payload.name.trim() : ""
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : ""
  const department = typeof payload.department === "string" ? payload.department.trim() : ""
  if (name.length < 2 || name.length > 80) throw new HttpError(400, "Name must be between 2 and 80 characters.")
  if (phone && !validator.isMobilePhone(phone, "any")) throw new HttpError(400, "Enter a valid phone number.")
  if (department.length > 100) throw new HttpError(400, "Department must be 100 characters or fewer.")
  const user = await updateProfileById(userId, { name, phone, department })
  if (!user) throw new HttpError(404, "Account not found.")
  return user
}

export const updateCurrentPassword = async (userId, payload = {}, metadata = {}) => {
  const { currentPassword, newPassword } = payload
  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    throw new HttpError(400, "Current and new passwords are required.")
  }
  if (newPassword.length < 8 || newPassword.length > 128) throw new HttpError(400, "New password must be 8–128 characters.")
  const user = await findAccountWithCredentials(userId)
  if (!user) throw new HttpError(404, "Account not found.")
  if (!await bcrypt.compare(currentPassword, user.password)) throw new HttpError(400, "Current password is incorrect.")
  if (await bcrypt.compare(newPassword, user.password)) throw new HttpError(400, "Choose a password you have not used before.")
  user.password = await bcrypt.hash(newPassword, 12)
  user.authVersion = (user.authVersion || 0) + 1
  await user.save()
  await revokeUserSessions(user._id, "password_changed")
  return { ...publicAuthUser(user), ...await issueSession(user, metadata) }
}

export const requestPasswordReset = async (rawEmail) => {
  const email = validator.normalizeEmail(typeof rawEmail === "string" ? rawEmail.trim() : "")
  if (!email || !validator.isEmail(email)) throw new HttpError(400, "Enter a valid email address.")
  const response = { success: true, message: "If an account matches that email, a reset link will be sent shortly." }
  const user = await findAccountByEmail(email)
  if (!user) return { status: 202, body: response }

  const now = new Date()
  const cooldownBoundary = new Date(now.getTime() - 60 * 1000)
  if (!await claimPasswordResetRequest(user._id, now, cooldownBoundary)) return { status: 202, body: response }

  const resetToken = crypto.randomBytes(32).toString("hex")
  const tokenHash = crypto.createHash("sha256").update(resetToken).digest("hex")
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"
  const resetUrl = `${frontendUrl.replace(/\/$/, "")}/reset-password/${resetToken}`
  const devResetLinkEnabled = process.env.NODE_ENV !== "production" && process.env.DEV_PASSWORD_RESET_LINK === "true"
  if (!devResetLinkEnabled) {
    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your VisitFlow password",
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;color:#0f172a"><div style="font-size:13px;font-weight:700;letter-spacing:2px;color:#4f46e5">VISITFLOW</div><h1 style="margin:24px 0 12px;font-size:24px">Reset your password</h1><p style="font-size:15px;line-height:1.6;color:#475569">We received a request to reset the password for your account. Use the button below to choose a new one.</p><a href="${resetUrl}" style="display:inline-block;margin:18px 0;padding:13px 22px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:700">Create a new password</a><p style="font-size:13px;line-height:1.6;color:#64748b">This link expires in 15 minutes and can only be used once. If you did not request this, you can ignore this email.</p></div>`
      })
    } catch {
      throw new HttpError(503, "Password reset email is temporarily unavailable. Please try again shortly.")
    }
  }
  await savePasswordResetToken(user._id, now, tokenHash, new Date(now.getTime() + 15 * 60 * 1000))
  return { status: 202, body: { ...response, ...(devResetLinkEnabled ? { data: { devResetUrl: resetUrl } } : {}) } }
}

export const resetPasswordWithToken = async (token, password) => {
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new HttpError(400, "Password must be 8–128 characters.")
  }
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) throw new HttpError(400, "Invalid or expired reset link.")
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await consumePasswordResetToken(tokenHash, passwordHash)
  if (!user) throw new HttpError(400, "Invalid or expired reset link.")
  await revokeUserSessions(user._id, "password_reset")
  return true
}
