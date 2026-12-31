import assert from "node:assert/strict"
import test from "node:test"
import { clearSessionCookies, sendSession, sessionCookieNames } from "./session-cookie.js"

const withEnvironment = async (changes, run) => {
  const previous = Object.fromEntries(Object.keys(changes).map((key) => [key, process.env[key]]))
  try {
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    await run()
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

test("session response sets both named HttpOnly cookies with scoped paths and lifetimes", async () => {
  await withEnvironment({ NODE_ENV: "development", AUTH_COOKIE_DOMAIN: undefined, AUTH_COOKIE_SAME_SITE: undefined }, () => {
    const cookies = []
    const cleared = []
    const response = {
      clearCookie(name, options) { cleared.push({ name, options }); return this },
      cookie(name, value, options) { cookies.push({ name, value, options }); return this },
      status(code) { this.statusCode = code; return this },
      json(body) { this.body = body; return this },
    }

    sendSession(response, {
      accessToken: "secret-access",
      accessTokenMaxAge: 86_400_000,
      refreshToken: "secret-refresh",
      refreshTokenMaxAge: 604_800_000,
      accessTokenExpiresAt: "2026-01-02T00:00:00.000Z",
      refreshExpiresAt: "2026-01-08T00:00:00.000Z",
      user: { id: "user-1" },
    }, 200, "Login successful.")

    assert.deepEqual(sessionCookieNames, { access: "accessToken", refresh: "refreshToken" })
    assert.deepEqual(cookies.map(({ name }) => name), ["accessToken", "refreshToken"])
    assert.equal(cookies[0].options.httpOnly, true)
    assert.equal(cookies[0].options.secure, false)
    assert.equal(cookies[0].options.sameSite, "lax")
    assert.equal(cookies[0].options.path, "/api")
    assert.equal(cookies[0].options.maxAge, 86_400_000)
    assert.equal(cookies[1].options.httpOnly, true)
    assert.equal(cookies[1].options.path, "/api/auth")
    assert.equal(cookies[1].options.maxAge, 604_800_000)
    assert.ok(cleared.some(({ name }) => name === "visitflow_refresh"))
    assert.equal(JSON.stringify(response.body).includes("secret-access"), false)
    assert.equal(JSON.stringify(response.body).includes("secret-refresh"), false)
  })
})

test("production cross-site cookies are Secure and cookie clearing uses matching names", async () => {
  await withEnvironment({ NODE_ENV: "production", AUTH_COOKIE_DOMAIN: ".example.test", AUTH_COOKIE_SAME_SITE: "none" }, () => {
    const cleared = []
    clearSessionCookies({ clearCookie(name, options) { cleared.push({ name, options }) } })
    const access = cleared.find(({ name }) => name === "accessToken")
    const refresh = cleared.find(({ name }) => name === "refreshToken")
    assert.equal(access.options.httpOnly, true)
    assert.equal(access.options.secure, true)
    assert.equal(access.options.sameSite, "none")
    assert.equal(access.options.domain, ".example.test")
    assert.equal(access.options.path, "/api")
    assert.equal(refresh.options.path, "/api/auth")
  })
})
