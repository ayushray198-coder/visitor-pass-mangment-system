import assert from "node:assert/strict"
import test from "node:test"
import { auditAuthEvent } from "./auth-audit.js"

test("auth audit events stay quiet unless explicitly enabled", () => {
  const previousSetting = process.env.AUTH_AUDIT_LOGS
  const previousInfo = console.info
  const output = []

  try {
    console.info = (message) => output.push(message)
    delete process.env.AUTH_AUDIT_LOGS
    auditAuthEvent("session.checked", { reason: "authenticated" })
    assert.equal(output.length, 0)

    process.env.AUTH_AUDIT_LOGS = "true"
    auditAuthEvent("session.checked", { reason: "authenticated" })
    assert.equal(output.length, 1)
    assert.match(output[0], /"event":"session.checked"/)
  } finally {
    console.info = previousInfo
    if (previousSetting === undefined) delete process.env.AUTH_AUDIT_LOGS
    else process.env.AUTH_AUDIT_LOGS = previousSetting
  }
})
