import Appointment from "../models/Appointment.js";
import Organization from "../models/Organization.js";
import mongoose from "mongoose";

export const createAppointment = async (req, res) => {
    try {
        const { organizationId, purpose, visitDate } = req.body;

        if (!organizationId || !purpose || !visitDate) {
            return res.status(400).json({ message: "All fields are required" })
        }

        if (!mongoose.isValidObjectId(organizationId)) {
            return res.status(400).json({ message: "Invalid organization" })
        }

        const normalizedPurpose = String(purpose).trim()
        if (!normalizedPurpose || normalizedPurpose.length > 500) {
            return res.status(400).json({ message: "Purpose must be between 1 and 500 characters" })
        }

        const organizationExists = await Organization.exists({ _id: organizationId, isActive: true })
        if (!organizationExists) {
            return res.status(404).json({ message: "Organization not found or inactive" })
        }

        const parsedVisitDate = new Date(visitDate)
        if (Number.isNaN(parsedVisitDate.getTime()) || parsedVisitDate <= new Date()) {
            return res.status(400).json({ message: "Visit date must be a valid future date" })
        }

        const appointment = await Appointment.create({
            visitor: req.user._id,
            purpose: normalizedPurpose,
            visitDate: parsedVisitDate,
            organizationId
        })


        res.status(201).json({
            success: true,
            data:appointment
        })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}


export const getAppointment = async (req, res) => {
    try {
        let data = []

        if(req.user.role === "visitor") {
            data = await Appointment.find({
                visitor: req.user._id
            })
            .populate(
                "organizationId",
                "name"
            )
        }else{
            data = await Appointment.find({
                organizationId: req.user.organizationId
            })
            .populate({
                path: "visitor",

                model: "User",
                select: "name email"
            })
            .populate({
                path: "organizationId",
                model: "Organization",
                select: "name"
            })
        }

        res.json({
            success: true,
            data
        })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}



export const updateAppointmentStatus = async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { status } = req.body

        const allowed = ["approved", "rejected"]

        if (!allowed.includes(status)) {
            return res.status(400).json({ message: "invalid status" })
        }

        const appointment = await Appointment.findOne({
            _id: appointmentId,
            organizationId: req.user.organizationId
        })

        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" })
        }

        if (appointment.status !== "pending") {
            return res.status(409).json({
                message: `Cannot change an appointment from ${appointment.status}`
            })
        }

        const updatedAppointment = await Appointment.findOneAndUpdate(
            {
                _id: appointmentId,
                organizationId: req.user.organizationId,
                status: "pending"
            },
            { $set: { status } },
            { new: true, runValidators: true }
        )

        if (!updatedAppointment) {
            return res.status(409).json({
                message: "Appointment status changed. Refresh and try again."
            })
        }

        res.json({
            success: true,
            message: `Appointment ${status}`,
            data: updatedAppointment
        })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}
