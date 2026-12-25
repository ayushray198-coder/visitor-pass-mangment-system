export const queryKeys = {
  analytics: ["analytics", "dashboard"],
  appointments: ["appointments"],
  checkLogs: ["check-logs"],
  organization: ["organization", "current"],
  organizations: ["organizations"],
  passes: ["passes"],
  pass: (id) => ["passes", "detail", id],
  profile: ["profile", "current"],
  users: ["users"],
  visitors: ["visitors"],
  visitor: (id) => ["visitors", "detail", id],
};
