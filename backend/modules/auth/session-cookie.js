const refreshCookieName = "visitflow_refresh"
const accessCookieName = "accessToken"

const refreshCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/api/auth",
  ...(process.env.AUTH_COOKIE_DOMAIN ? { domain: process.env.AUTH_COOKIE_DOMAIN } : {}),
  ...(maxAge ? { maxAge } : {}),
})

const accessCookieOptions = (maxAge) => ({ ...refreshCookieOptions(maxAge), path: "/api" })

export const clearSessionCookies = (res) => {
  res.clearCookie(refreshCookieName, refreshCookieOptions())
  res.clearCookie(accessCookieName, accessCookieOptions())
}

const readCookie = (req, name) => {
  const entry = (req.headers.cookie || "").split(";").map((item) => item.trim()).find((item) => item.startsWith(`${name}=`))
  if (!entry) return ""
  try { return decodeURIComponent(entry.slice(name.length + 1)) } catch { return "" }
}

export const readRefreshCookie = (req) => readCookie(req, refreshCookieName)
export const readAccessCookie = (req) => readCookie(req, accessCookieName)
export const requestSessionMetadata = (req) => ({ userAgent: req.get("user-agent") || "", deviceLabel: req.get("x-visitflow-device") || "Browser" })

export const sendSession = (res, data, status, message) => {
  const { accessToken, accessTokenMaxAge, refreshToken, refreshTokenMaxAge, ...publicData } = data
  res.cookie(accessCookieName, accessToken, accessCookieOptions(accessTokenMaxAge))
  res.cookie(refreshCookieName, refreshToken, refreshCookieOptions(refreshTokenMaxAge))
  return res.status(status).json({ success: true, message, data: publicData })
}
