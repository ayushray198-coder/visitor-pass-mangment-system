import { queryClient } from "../api/queryClient.js";
import { queryKeys } from "../api/queryKeys.js";
import { getDashboardAnalytics } from "../api/analytics.api.js";
import { listAppointments } from "../api/appointments.api.js";
import { listCheckLogs } from "../api/checkLogs.api.js";
import { getCurrentOrganization } from "../api/organizations.api.js";
import { listPasses } from "../api/passes.api.js";
import { listUsers } from "../api/users.api.js";
import { listVisitors } from "../api/visitors.api.js";

const loaders = {
  "/dashboard": () => import("../pages/dashboard/VisitorDashboard.jsx"),
  "/dashboard/admin": () => import("../pages/dashboard/AdminDashboard.jsx"),
  "/dashboard/employee": () => import("../pages/dashboard/EmployeeDashboard.jsx"),
  "/dashboard/security": () => import("../pages/dashboard/SecurityDashboard.jsx"),
  "/dashboard/visitors": () => import("../pages/visitors/Visitors.jsx"),
  "/dashboard/appointments": () => import("../pages/appoinments/Appointments.jsx"),
  "/dashboard/passes": () => import("../pages/passes/Passes.jsx"),
  "/dashboard/manage-users": () => import("../pages/users/ManageUsers.jsx"),
  "/dashboard/check-logs": () => import("../pages/security/CheckLogs.jsx"),
  "/dashboard/organization-settings": () => import("../pages/organizations/OrganizationSettings.jsx"),
  "/dashboard/profile": () => import("../pages/Profile.jsx"),
};

const queryPrefetchers = {
  "/dashboard": [
    [[...queryKeys.appointments, { page: 1, limit: 5 }], () => listAppointments({ page: 1, limit: 5 })],
    [[...queryKeys.passes, { page: 1, limit: 5 }], () => listPasses({ page: 1, limit: 5 })],
  ],
  "/dashboard/admin": [
    [queryKeys.analytics, getDashboardAnalytics],
    [[...queryKeys.appointments, { page: 1, limit: 5 }], () => listAppointments({ page: 1, limit: 5 })],
    [[...queryKeys.checkLogs, { page: 1, limit: 5 }], () => listCheckLogs({ page: 1, limit: 5 })],
  ],
  "/dashboard/employee": [
    [queryKeys.analytics, getDashboardAnalytics],
    [[...queryKeys.appointments, { page: 1, limit: 5 }], () => listAppointments({ page: 1, limit: 5 })],
    [[...queryKeys.passes, { page: 1, limit: 5 }], () => listPasses({ page: 1, limit: 5 })],
  ],
  "/dashboard/security": [[[...queryKeys.checkLogs, { page: 1, limit: 6 }], () => listCheckLogs({ page: 1, limit: 6 })]],
  "/dashboard/visitors": [[[...queryKeys.visitors, { page: 1, limit: 10, search: "", status: "all" }], () => listVisitors({ page: 1, limit: 10, search: "", status: "all" })]],
  "/dashboard/appointments": [[[...queryKeys.appointments, { page: 1, limit: 10, search: "", status: "all" }], () => listAppointments({ page: 1, limit: 10, search: "", status: "all" })]],
  "/dashboard/passes": [[[...queryKeys.passes, { page: 1, limit: 10, search: "", status: "all" }], () => listPasses({ page: 1, limit: 10, search: "", status: "all" })]],
  "/dashboard/manage-users": [[[...queryKeys.users, { search: "", role: "all", status: "all", page: 1, limit: 10 }], () => listUsers({ search: "", role: "all", status: "all", page: 1, limit: 10 })]],
  "/dashboard/check-logs": [[[...queryKeys.checkLogs, { page: 1, limit: 10, search: "", status: "all" }], () => listCheckLogs({ page: 1, limit: 10, search: "", status: "all" })]],
  "/dashboard/organization-settings": [[queryKeys.organization, getCurrentOrganization]],
};

export function prefetchDashboardRoute(path) {
  const promises = [];
  if (loaders[path]) promises.push(loaders[path]().catch(() => undefined));
  for (const [queryKey, queryFn] of queryPrefetchers[path] || []) {
    promises.push(queryClient.prefetchQuery({ queryKey, queryFn }));
  }
  return Promise.all(promises);
}
