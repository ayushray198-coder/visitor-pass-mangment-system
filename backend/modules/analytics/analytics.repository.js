import Appointment from "../appointments/appointment.model.js"
import CheckLog from "../check-logs/check-log.model.js"
import User from "../users/user.model.js"
import Visitor from "../visitors/visitor.model.js"

export const getOrganizationDashboardCounts = async (organizationId) => {
  const [visitorEmails, appointmentVisitorIds, totalAppointments, totalCheckIns, pendingAppointments] = await Promise.all([
    Visitor.distinct("email", { organizationId }),
    Appointment.distinct("visitor", { organizationId }),
    Appointment.countDocuments({ organizationId }),
    CheckLog.countDocuments({ organizationId }),
    Appointment.countDocuments({ organizationId, status: "pending" }),
  ])

  const appointmentVisitorEmails = appointmentVisitorIds.length
    ? await User.find({ _id: { $in: appointmentVisitorIds } }).distinct("email")
    : []
  const totalVisitors = new Set([...visitorEmails, ...appointmentVisitorEmails]
    .filter(Boolean)
    .map((email) => email.toLowerCase())).size

  return { totalVisitors, totalAppointments, totalCheckIns, pendingAppointments }
}
