import User from "../users/user.model.js"
import Otp from "./otp.model.js"

export const findExistingUserByEmail = (email) => User.exists({ email })
export const deleteOtpRecordsByEmail = (email) => Otp.deleteMany({ email })
export const createOtpRecord = (data) => Otp.create(data)
export const findLatestOtpByEmail = (email) => Otp.findOne({ email }).select("+otp").sort({ createdAt: -1 })
export const incrementOtpAttempts = (id) => Otp.updateOne({ _id: id, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } })
export const claimOtpRecord = (id, now) => Otp.findOneAndUpdate(
  { _id: id, consumedAt: { $exists: false }, attempts: { $lt: 5 }, expiresAt: { $gt: now } },
  { $set: { consumedAt: now } },
  { new: true }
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
export const updateProfileById = (id, data) => User.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true, select: profileFields }).populate("organizationId", "name slug")
export const findAccountWithCredentials = (id) => User.findById(id).select("+password +authVersion")
export const findAccountByEmail = (email) => User.findOne({ email })
export const claimPasswordResetRequest = (userId, now, cooldownBoundary) => User.findOneAndUpdate(
  { _id: userId, $or: [{ passwordResetRequestedAt: { $exists: false } }, { passwordResetRequestedAt: null }, { passwordResetRequestedAt: { $lte: cooldownBoundary } }] },
  { $set: { passwordResetRequestedAt: now } },
  { new: true }
)
export const savePasswordResetToken = (userId, requestTime, tokenHash, expiry) => User.updateOne(
  { _id: userId, passwordResetRequestedAt: requestTime },
  { $set: { resetPasswordToken: tokenHash, resetPasswordExpire: expiry } }
)
export const consumePasswordResetToken = (tokenHash, passwordHash) => User.findOneAndUpdate(
  { resetPasswordToken: tokenHash, resetPasswordExpire: { $gt: new Date() } },
  { $set: { password: passwordHash }, $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 }, $inc: { authVersion: 1 } },
  { new: true, select: "_id" }
)
