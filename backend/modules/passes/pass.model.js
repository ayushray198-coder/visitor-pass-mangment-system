import mongoose from "mongoose"

const passSchema = new mongoose.Schema({
    appointmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Appointment",
        required: true
    },

    visitorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    qrCode: {
        type: String,
        required: true,
    },

    passCode: {
        type: String,
        required: true,
        unique: true
    },

    validTill: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ["active", "used", "expired", "revoked"],
        default: "active"
    },

    revokedAt: { type: Date, default: null },

    revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    organizationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true,
        index: true
    }

}, { timestamps: true })

export default mongoose.model("Pass", passSchema)
