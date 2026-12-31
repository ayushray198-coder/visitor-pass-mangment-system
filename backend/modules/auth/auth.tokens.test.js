import assert from "node:assert/strict"
import test from "node:test"
import jwt from "jsonwebtoken"
import { createAccessToken, createRefreshToken } from "./auth.service.js"

process.env.ACCESS_TOKEN_SECRET = "access-secret-used-only-for-auth-token-tests-84c8a2"
process.env.REFRESH_TOKEN_SECRET = "refresh-secret-used-only-for-auth-token-tests-a019d4"

const user = { _id: "507f1f77bcf86cd799439011", role: "visitor", authVersion: 3 }
const verifyOptions = { algorithms: ["HS256"], issuer: "visitflow", audience: "visitflow-web" }

test("access JWT uses the dedicated secret and expires after exactly 24 hours", () => {
  const token = createAccessToken(user, "session-1")
  const claims = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, verifyOptions)
  assert.equal(claims.tokenUse, "access")
  assert.equal(claims.sid, "session-1")
  assert.equal(claims.exp - claims.iat, 24 * 60 * 60)
  assert.throws(() => jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, verifyOptions))
})

test("development can use a short access-token lifetime for expiration tests", () => {
  const previous = {
    nodeEnv: process.env.NODE_ENV,
    accessTtl: process.env.ACCESS_TOKEN_TTL_SECONDS,
  }
  try {
    process.env.NODE_ENV = "development"
    process.env.ACCESS_TOKEN_TTL_SECONDS = "90"
    const claims = jwt.verify(createAccessToken(user, "session-short"), process.env.ACCESS_TOKEN_SECRET, verifyOptions)
    assert.equal(claims.exp - claims.iat, 90)
  } finally {
    if (previous.nodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previous.nodeEnv
    if (previous.accessTtl === undefined) delete process.env.ACCESS_TOKEN_TTL_SECONDS
    else process.env.ACCESS_TOKEN_TTL_SECONDS = previous.accessTtl
  }
})

test("refresh JWT uses a separate secret and expires after exactly seven days", () => {
  const token = createRefreshToken(user, "session-1")
  const claims = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, verifyOptions)
  assert.equal(claims.tokenUse, "refresh")
  assert.equal(claims.sid, "session-1")
  assert.ok(claims.jti)
  assert.equal(claims.exp - claims.iat, 7 * 24 * 60 * 60)
  assert.throws(() => jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, verifyOptions))
})

test("refresh JWT lifetime follows the configured day count", () => {
  const previous = process.env.REFRESH_TOKEN_TTL_DAYS
  try {
    process.env.REFRESH_TOKEN_TTL_DAYS = "3"
    const claims = jwt.verify(createRefreshToken(user, "session-configured"), process.env.REFRESH_TOKEN_SECRET, verifyOptions)
    assert.equal(claims.exp - claims.iat, 3 * 24 * 60 * 60)
  } finally {
    if (previous === undefined) delete process.env.REFRESH_TOKEN_TTL_DAYS
    else process.env.REFRESH_TOKEN_TTL_DAYS = previous
  }
})
