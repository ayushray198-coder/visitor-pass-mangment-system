import mongoose from "mongoose";


const appointmentSchema = new mongoose.Schema({
    visitor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    host: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
       
    },

    purpose: {
        type: String,
        required: true,
        trim: true
    },

    visitDate: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ["pending", "approved", "rejected", "cancelled"],
        default: "pending",

    },

    cancelledAt: { type: Date, default: null },

    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    organizationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true
    }
}, { timestamps: true })


export default mongoose.model("Appointment", appointmentSchema)
