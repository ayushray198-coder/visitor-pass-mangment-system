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
  assert.equal(calls.touched, 1)
  assert.equal(calls.revoked, 0)
})

test("expired access with a valid refresh credential requires explicit recovery", async () => {
  const { resolver, calls } = makeResolver({
    validateAccess: async () => { throw new HttpError(401, "Access token expired.", "ACCESS_TOKEN_EXPIRED") },
  })

  const status = await resolver("expired-access-cookie", "valid-refresh-cookie")

  assert.equal(status.status, "recovery_required")
  assert.equal(status.canRecoverSession, true)
  assert.equal(status.user.id, user._id)
  assert.equal(calls.touched, 0)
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

test("an invalid refresh cookie revokes the access session and asks the browser to clear cookies", async () => {
  const { resolver, calls } = makeResolver({
    getRefresh: async () => { throw new HttpError(401, "Refresh token is invalid.", "REFRESH_TOKEN_INVALID") },
  })

  const status = await resolver("access-cookie", "invalid-refresh-cookie")

  assert.equal(status.status, "unauthenticated")
  assert.equal(status.clearCookies, true)
  assert.equal(status.code, "REFRESH_TOKEN_INVALID")
  assert.equal(calls.revoked, 1)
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
