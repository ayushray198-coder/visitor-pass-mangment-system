import bcrypt from "bcryptjs"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import validator from "validator"
import { sendEmail, sendEmailOTP } from "../../services/emailService.js"
import { HttpError } from "../shared/http-error.js"
import {
  claimPasswordResetRequest,
  claimOtpRecord,
  consumePasswordResetToken,
  createOtpRecord,
  createUserFromOtp,
  deleteOtpRecordsByEmail,
  findExistingUserByEmail,
  findLatestOtpByEmail,
  findLoginAccount,
  findAccountByEmail,
  findAccountWithCredentials,
  findProfileById,
  incrementOtpAttempts,
  savePasswordResetToken,
  updateProfileById,
} from "./auth.repository.js"

const createAccessToken = (user) => jwt.sign(
  { id: user._id, role: user.role, authVersion: user.authVersion || 0 },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
)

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

export const verifySignupOtp = async (rawEmail, rawOtp) => {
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
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    token: createAccessToken(user),
  }
}

export const authenticateUser = async (rawEmail, password) => {
  const email = validator.normalizeEmail(typeof rawEmail === "string" ? rawEmail.trim() : "")
  if (!validator.isEmail(email) || typeof password !== "string" || !password) throw new HttpError(400, "Invalid credentials.")
  const user = await findLoginAccount(email)
  if (!user || !await bcrypt.compare(password, user.password)) throw new HttpError(401, "Invalid credentials.")
  if (user.isActive === false) throw new HttpError(403, "Account is deactivated.")
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    token: createAccessToken(user),
  }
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

export const updateCurrentPassword = async (userId, payload = {}) => {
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
  const token = jwt.sign({ id: user._id, role: user.role, authVersion: user.authVersion }, process.env.JWT_SECRET, { expiresIn: "1d" })
  return token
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
  return true
}
