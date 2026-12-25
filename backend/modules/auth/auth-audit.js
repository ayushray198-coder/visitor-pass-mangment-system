const writeEvent = (level, event, details = {}) => {
  if (process.env.AUTH_AUDIT_LOGS !== "true") return
  const entry = {
    scope: "auth_security",
    event,
    at: new Date().toISOString(),
    ...(details.sessionId ? { sessionId: details.sessionId } : {}),
    ...(details.requestId ? { requestId: details.requestId } : {}),
    ...(details.reason ? { reason: details.reason } : {}),
  }
  console[level](JSON.stringify(entry))
}

export const auditAuthEvent = (event, details) => writeEvent("info", event, details)
export const auditAuthDenial = (event, details) => writeEvent("warn", event, details)
