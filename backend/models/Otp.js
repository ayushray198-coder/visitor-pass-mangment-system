import mongoose from "mongoose";


const otpSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    password: String,
    photo:String,
    orgName: String,
    otp: { type: String, required: true, select: false },
    attempts: { type: Number, default: 0, min: 0, max: 5 },
    consumedAt: Date,
    expiresAt: { type: Date, required: true }
}, { timestamps: true })

otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model("Otp", otpSchema)
