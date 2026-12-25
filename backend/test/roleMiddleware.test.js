import test from "node:test"
import assert from "node:assert/strict"
import { allowRoles } from "../middleware/roleMiddleware.js"

const responseDouble = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code
    return this
  },
  json(body) {
    this.body = body
    return this
  }
})

test("allowRoles calls next for an allowed role", () => {
  const req = { role: "admin" }
  const res = responseDouble()
  let nextCalled = false

  allowRoles("admin", "employee")(req, res, () => {
    nextCalled = true
  })

  assert.equal(nextCalled, true)
  assert.equal(res.statusCode, 200)
})

test("allowRoles rejects a role outside the allowlist", () => {
  const req = { role: "visitor" }
  const res = responseDouble()
  let nextCalled = false

  allowRoles("admin", "employee")(req, res, () => {
    nextCalled = true
  })

  assert.equal(nextCalled, false)
  assert.equal(res.statusCode, 403)
  assert.deepEqual(res.body, { success: false, code: "FORBIDDEN", message: "Access denied" })
})

test("allowRoles rejects a missing role", () => {
  const res = responseDouble()

  allowRoles("admin")({}, res, () => {
    assert.fail("next must not be called")
  })

  assert.equal(res.statusCode, 403)
})
