const API_ROUTES = {
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/signup",
    VERIFY_OTP: "/auth/verify-otp",
    ME: "/auth/me",
    CHANGE_PASSWORD: "/auth/me/password",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: (token) => `/auth/reset-password/${token}`,
  },
  ANALYTICS: { DASHBOARD: "/analytics/dashboard" },
  APPOINTMENTS: {
    LIST: "/appointment",
    CREATE: "/appointment",
    DETAIL: (id) => `/appointment/${id}`,
    CANCEL: (id) => `/appointment/${id}/cancel`,
    REVIEW: (id) => `/appointment/${id}/status`,
  },
  CHECK_LOGS: { LIST: "/checklog", ACTION: (action) => `/checklog/${action}` },
  ORGANIZATIONS: {
    LIST: "/organization",
    CURRENT: "/organization/current",
    CREATE: "/organization/create",
  },
  PASSES: {
    LIST: "/pass",
    DETAIL: (id) => `/pass/${id}`,
    GENERATE: "/pass/generate",
  },
  USERS: {
    LIST: "/users",
    CREATE_STAFF: "/users/create-staff",
    ROLE: (id) => `/users/${id}/role`,
    STATUS: (id) => `/users/${id}/status`,
    ACCESS: (id) => `/users/${id}/access`,
  },
  VISITORS: { LIST: "/visitor", DETAIL: (id) => `/visitor/${id}` },
};

export default API_ROUTES;
