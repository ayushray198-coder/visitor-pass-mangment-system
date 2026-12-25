import User from "../users/user.model.js"
import Otp from "./otp.model.js"
import RefreshSession from "./refresh-session.model.js"
import Organization from "../organizations/organization.model.js"

export const findExistingUserByEmail = (email) => User.exists({ email })
export const deleteOtpRecordsByEmail = (email) => Otp.deleteMany({ email })
export const createOtpRecord = (data) => Otp.create(data)
export const findLatestOtpByEmail = (email) => Otp.findOne({ email }).select("+otp").sort({ createdAt: -1 })
export const incrementOtpAttempts = (id) => Otp.updateOne({ _id: id, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } })
export const claimOtpRecord = (id, now) => Otp.findOneAndUpdate(
  { _id: id, consumedAt: { $exists: false }, attempts: { $lt: 5 }, expiresAt: { $gt: now } },
  { $set: { consumedAt: now } },
  { returnDocument: "after" }
)
export const createUserFromOtp = (otp) => User.create({
  name: otp.name,
  email: otp.email,
  password: otp.password,
  role: "visitor",
  phone: otp.phone,
  photo: otp.photo,
})
export const findLoginAccount = (email) => User.findOne({ email }).select("+password +authVersion")

const profileFields = "name email phone department role organizationId isActive lastLogin createdAt"

export const findProfileById = (id) => User.findById(id).select(profileFields).populate("organizationId", "name slug")
export const updateProfileById = (id, data) => User.findByIdAndUpdate(id, { $set: data }, { returnDocument: "after", runValidators: true, select: profileFields }).populate("organizationId", "name slug")
export const findAccountWithCredentials = (id) => User.findById(id).select("+password +authVersion")
export const findAccountForRefresh = (id) => User.findById(id).select("+authVersion")
export const createRefreshSession = (data) => RefreshSession.create(data)
export const findRefreshSessionById = (sessionId) => RefreshSession.findOne({ sessionId }).select("+refreshTokenHash +usedRefreshTokenHashes +revocationReason")
export const rotateRefreshSession = (sessionId, previousHash, nextHash, expiry, now) => RefreshSession.findOneAndUpdate(
  { sessionId, refreshTokenHash: previousHash, revokedAt: null, expiresAt: { $gt: now }, absoluteExpiresAt: { $gt: now } },
  { $set: { refreshTokenHash: nextHash, expiresAt: expiry, lastUsedAt: now }, $addToSet: { usedRefreshTokenHashes: previousHash } },
  { returnDocument: "after" }
)
export const revokeRefreshSessionById = (sessionId, userId, reason, now = new Date()) => RefreshSession.findOneAndUpdate(
  { sessionId, ...(userId ? { userId } : {}), revokedAt: null },
  { $set: { revokedAt: now, revocationReason: reason } },
  { returnDocument: "after" }
)
export const revokeUserSessions = (userId, reason, exceptSessionId = "") => RefreshSession.updateMany(
  { userId, revokedAt: null, ...(exceptSessionId ? { sessionId: { $ne: exceptSessionId } } : {}) },
  { $set: { revokedAt: new Date(), revocationReason: reason } }
)
export const revokeOrganizationSessions = (tenantId, reason) => RefreshSession.updateMany(
  { tenantId, revokedAt: null },
  { $set: { revokedAt: new Date(), revocationReason: reason } }
)
export const touchRefreshSession = (sessionId, metadata = {}) => RefreshSession.updateOne(
  { sessionId, revokedAt: null },
  { $set: { lastActivityAt: new Date(), ...metadata } }
)
export const findUserSessions = (userId, now = new Date()) => RefreshSession.find({ userId, revokedAt: null, expiresAt: { $gt: now }, absoluteExpiresAt: { $gt: now } })
  .select("sessionId deviceLabel userAgent createdAt lastUsedAt lastActivityAt expiresAt absoluteExpiresAt")
  .sort({ lastUsedAt: -1 })
export const activeOrganizationExists = (id) => Organization.exists({ _id: id, isActive: true })
export const findAccountByEmail = (email) => User.findOne({ email })
export const claimPasswordResetRequest = (userId, now, cooldownBoundary) => User.findOneAndUpdate(
  { _id: userId, $or: [{ passwordResetRequestedAt: { $exists: false } }, { passwordResetRequestedAt: null }, { passwordResetRequestedAt: { $lte: cooldownBoundary } }] },
  { $set: { passwordResetRequestedAt: now } },
  { returnDocument: "after" }
)
export const savePasswordResetToken = (userId, requestTime, tokenHash, expiry) => User.updateOne(
  { _id: userId, passwordResetRequestedAt: requestTime },
  { $set: { resetPasswordToken: tokenHash, resetPasswordExpire: expiry } }
)
export const consumePasswordResetToken = (tokenHash, passwordHash) => User.findOneAndUpdate(
  { resetPasswordToken: tokenHash, resetPasswordExpire: { $gt: new Date() } },
  { $set: { password: passwordHash }, $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 }, $inc: { authVersion: 1 } },
  { returnDocument: "after", select: "_id" }
)
