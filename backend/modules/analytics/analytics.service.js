import { getOrganizationDashboardCounts } from "./analytics.repository.js"

export const getDashboardAnalytics = async (user) => {
  if (!user?.organizationId) {
    return { totalVisitors: 0, totalAppointments: 0, totalCheckIns: 0, pendingAppointments: 0 }
  }
  return getOrganizationDashboardCounts(user.organizationId)
}
