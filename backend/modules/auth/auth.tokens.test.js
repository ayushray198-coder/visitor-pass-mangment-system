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

test("refresh JWT uses a separate secret and expires after exactly seven days", () => {
  const token = createRefreshToken(user, "session-1")
  const claims = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, verifyOptions)
  assert.equal(claims.tokenUse, "refresh")
  assert.equal(claims.sid, "session-1")
  assert.ok(claims.jti)
  assert.equal(claims.exp - claims.iat, 7 * 24 * 60 * 60)
  assert.throws(() => jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, verifyOptions))
})
