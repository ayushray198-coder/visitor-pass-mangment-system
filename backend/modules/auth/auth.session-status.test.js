import assert from "node:assert/strict"
import test from "node:test"
import { HttpError } from "../shared/http-error.js"
import { createSessionStatusResolver } from "./auth.service.js"

const user = { _id: "507f1f77bcf86cd799439011", name: "Test Visitor", email: "visitor@example.test", role: "visitor" }
const session = { sessionId: "session-1" }
const activeSession = { user, session }

const makeResolver = (overrides = {}) => {
  const calls = { revoked: 0, touched: 0, refreshChecked: 0 }
  const resolver = createSessionStatusResolver({
    validateAccess: async () => activeSession,
    getRefresh: async () => { calls.refreshChecked += 1; return activeSession },
    revokeSession: async () => { calls.revoked += 1 },
    touchSession: async () => { calls.touched += 1 },
    ...overrides,
  })
  return { resolver, calls }
}

test("valid access and matching refresh credentials return an authenticated session", async () => {
  const { resolver, calls } = makeResolver()

  const status = await resolver("access-cookie", "refresh-cookie")

  assert.equal(status.status, "authenticated")
  assert.equal(status.user.id, user._id)
  assert.equal(status.sessionId, session.sessionId)
  assert.equal(status.refreshSessionAvailable, true)
  assert.equal(calls.touched, 1)
  assert.equal(calls.revoked, 0)
})

test("expired access with a valid refresh credential requires explicit recovery", async () => {
  const { resolver, calls } = makeResolver({
    validateAccess: async () => { throw new HttpError(401, "Access token expired.", "ACCESS_TOKEN_EXPIRED") },
    getAccessExpiry: () => "2026-01-01T00:00:00.000Z",
  })

  const status = await resolver("expired-access-cookie", "valid-refresh-cookie")

  assert.equal(status.status, "recovery_required")
  assert.equal(status.canRecoverSession, true)
  assert.equal(status.user.id, user._id)
  assert.equal(status.refreshSessionAvailable, true)
  assert.equal(status.accessTokenExpiresAt, "2026-01-01T00:00:00.000Z")
  assert.equal(calls.touched, 0)
})

test("missing access cookie with a valid refresh session reports recovery without exposing credentials", async () => {
  const { resolver } = makeResolver()

  const status = await resolver("", "valid-refresh-cookie")

  assert.equal(status.status, "recovery_required")
  assert.equal(status.canRecoverSession, true)
  assert.equal(status.accessTokenExpiresAt, null)
  assert.equal(status.refreshSessionAvailable, true)
  assert.equal("accessToken" in status, false)
  assert.equal("refreshToken" in status, false)
})

test("missing both cookies produces an unauthenticated status", async () => {
  const { resolver } = makeResolver()

  const status = await resolver("", "")

  assert.equal(status.status, "unauthenticated")
  assert.equal(status.code, "SESSION_COOKIE_MISSING")
})

test("a just-rotated cookie is reported as pending without revoking or clearing the session", async () => {
  const { resolver, calls } = makeResolver({
    validateAccess: async () => { throw new HttpError(401, "Access token expired.", "ACCESS_TOKEN_EXPIRED") },
    getRefresh: async () => { throw new HttpError(409, "Refresh token rotated.", "REFRESH_TOKEN_ROTATED") },
  })

  const status = await resolver("expired-access-cookie", "previous-refresh-cookie")

  assert.equal(status.status, "refresh_pending")
  assert.equal(status.retryAfterMs, 250)
  assert.equal(status.clearCookies, undefined)
  assert.equal(calls.revoked, 0)
})

test("credentials changing between tabs are retried instead of clearing a newly-set cookie", async () => {
  const { resolver } = makeResolver({
    getRefresh: async () => ({ user, session: { sessionId: "session-2" } }),
  })

  const status = await resolver("valid-access-cookie", "new-session-refresh-cookie")

  assert.equal(status.status, "refresh_pending")
  assert.equal(status.clearCookies, undefined)
})

test("access validation infrastructure errors propagate without checking refresh or clearing session state", async () => {
  const databaseError = new Error("MongoNetworkError")
  const { resolver, calls } = makeResolver({
    validateAccess: async () => { throw databaseError },
  })

  await assert.rejects(resolver("access-cookie", "refresh-cookie"), (error) => error === databaseError)
  assert.equal(calls.refreshChecked, 0)
  assert.equal(calls.revoked, 0)
})

test("refresh validation infrastructure errors do not revoke a valid access session", async () => {
  const databaseError = new Error("MongoNetworkError")
  const { resolver, calls } = makeResolver({
    getRefresh: async () => { throw databaseError },
  })

  await assert.rejects(resolver("access-cookie", "refresh-cookie"), (error) => error === databaseError)
  assert.equal(calls.revoked, 0)
})

test("an invalid refresh cookie does not revoke a still-valid access session", async () => {
  const { resolver, calls } = makeResolver({
    getRefresh: async () => { throw new HttpError(401, "Refresh token is invalid.", "REFRESH_TOKEN_INVALID") },
  })

  const status = await resolver("access-cookie", "invalid-refresh-cookie")

  assert.equal(status.status, "authenticated")
  assert.equal(status.refreshSessionAvailable, false)
  assert.equal(calls.revoked, 0)
})

test("expired access and refresh credentials return unauthenticated and request cookie clearing", async () => {
  const { resolver } = makeResolver({
    validateAccess: async () => { throw new HttpError(401, "Access token expired.", "ACCESS_TOKEN_EXPIRED") },
    getRefresh: async () => { throw new HttpError(401, "Refresh token expired.", "REFRESH_TOKEN_EXPIRED") },
  })

  const status = await resolver("expired-access-cookie", "expired-refresh-cookie")

  assert.equal(status.status, "unauthenticated")
  assert.equal(status.clearCookies, true)
})
