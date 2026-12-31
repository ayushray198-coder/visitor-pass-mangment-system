import crypto from "crypto"
import mongoose from "mongoose"
import { auditAuthDenial } from "../modules/auth/auth-audit.js"

const authRateBucketSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { versionKey: false })

const AuthRateBucket = mongoose.models.AuthRateBucket || mongoose.model("AuthRateBucket", authRateBucketSchema)

const consume = async (key, expiresAt, attempt = 0) => {
  try {
    return await AuthRateBucket.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).lean()
  } catch (error) {
    if (error.code === 11000 && attempt < 2) return consume(key, expiresAt, attempt + 1)
    throw error
  }
}

export const authRateLimit = ({ limit, windowMs, includeEmail = false, code = "AUTH_RATE_LIMITED", message = "Too many authentication attempts. Please wait and try again." }) => async (req, res, next) => {
  const email = includeEmail && typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""
  const identity = crypto.createHash("sha256").update(`${req.ip || "unknown"}:${email}`).digest("hex")
  const windowId = Math.floor(Date.now() / windowMs)
  const key = crypto.createHash("sha256").update(`${req.baseUrl}${req.path}:${identity}:${windowId}`).digest("hex")
  try {
    const bucket = await consume(key, new Date((windowId + 2) * windowMs))
    if (bucket.count > limit) {
      const retryAfter = Math.max(1, Math.ceil(((windowId + 1) * windowMs - Date.now()) / 1000))
      res.setHeader("Retry-After", String(retryAfter))
      auditAuthDenial("auth.rate_limited", { requestId: req.id, reason: code })
      return res.status(429).json({ success: false, code, message })
    }
    return next()
  } catch {
    return res.status(503).json({ success: false, code: "AUTH_RATE_LIMIT_UNAVAILABLE", message: "Authentication is temporarily unavailable. Please retry shortly." })
  }
}
