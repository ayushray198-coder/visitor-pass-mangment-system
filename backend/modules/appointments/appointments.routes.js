import express from "express";
import protect  from "../../middleware/authMiddleware.js";
import { cancelAppointment, createAppointment, editAppointment, getAppointment, getAppointmentById, updateAppointmentStatus} from "./appointments.controller.js";
import { allowRoles } from "../../middleware/roleMiddleware.js";
const router = express.Router()

router.post("/",protect,allowRoles("visitor"),createAppointment);
router.get("/",protect,getAppointment)
router.get("/:appointmentId", protect, getAppointmentById)
router.patch("/:appointmentId/status",protect,allowRoles("admin", "employee"), updateAppointmentStatus)
router.patch("/:appointmentId/cancel", protect, allowRoles("visitor"), cancelAppointment)
router.patch("/:appointmentId", protect, allowRoles("visitor"), editAppointment)
export default router
