import { cancelAppointment as cancelAppointmentService, createAppointment as createAppointmentService, editAppointment as editAppointmentService, getAppointmentDetails, listAppointments, reviewAppointment } from "./appointments.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const createAppointment = async (req, res) => {
  try {
    const data = await createAppointmentService(req.user, req.body)
    return res.status(201).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getAppointment = async (req, res) => {
  try {
    const result = await listAppointments(req.user, req.query)
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: { page: result.page, limit: result.limit, total: result.total, totalPages: result.totalPages },
      summary: result.summary,
    })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getAppointmentById = async (req, res) => {
  try {
    const data = await getAppointmentDetails(req.params.appointmentId, req.user)
    return res.status(200).json({ success: true, data })
  } catch (error) { return sendControllerError(res, error) }
}

export const updateAppointmentStatus = async (req, res) => {
  try {
    const data = await reviewAppointment(req.params.appointmentId, req.user.organizationId, req.body.status)
    return res.status(200).json({ success: true, message: `Appointment ${data.status}`, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const cancelAppointment = async (req, res) => {
  try {
    const data = await cancelAppointmentService(req.params.appointmentId, req.user)
    return res.status(200).json({ success: true, message: "Appointment cancelled.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const editAppointment = async (req, res) => {
  try {
    const data = await editAppointmentService(req.params.appointmentId, req.user, req.body)
    return res.status(200).json({ success: true, message: "Appointment request updated.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
