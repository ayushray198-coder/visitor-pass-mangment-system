import mongoose from "mongoose"

const refreshSessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  tokenFamilyId: { type: String, required: true, index: true },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null, index: true },
  refreshTokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false,
  },
  usedRefreshTokenHashes: { type: [String], default: [], select: false },
  authVersion: {
    type: Number,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 },
  },
  absoluteExpiresAt: {
    type: Date,
    required: true,
    index: true,
  },
  lastUsedAt: {
    type: Date,
    default: Date.now,
  },
  lastActivityAt: { type: Date, default: Date.now },
  revokedAt: { type: Date, default: null, index: true },
  revocationReason: { type: String, default: "", select: false },
  userAgent: { type: String, maxlength: 512, default: "" },
  deviceLabel: { type: String, maxlength: 120, default: "Unknown device" },
}, { timestamps: true, autoIndex: false })

refreshSessionSchema.index({ userId: 1, expiresAt: 1 })

export default mongoose.model("RefreshSession", refreshSessionSchema)
