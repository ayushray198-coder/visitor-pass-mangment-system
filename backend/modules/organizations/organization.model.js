import mongoose from "mongoose";

const orgSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        required:true,
        unique: true,
        lowercase:true,
        trim:true
    },
    logo: {
        type: String
    },
    address: {
        type: String,
        trim: true,
        maxlength: 300,
        default: ""
    },
    visitorInstructions: {
        type: String,
        trim: true,
        maxlength: 600,
        default: ""
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true })

export default mongoose.model("Organization", orgSchema)
