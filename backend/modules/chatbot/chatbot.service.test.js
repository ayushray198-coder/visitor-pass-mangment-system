import assert from "node:assert/strict"
import test from "node:test"
import "dotenv/config"

process.env.GEMINI_API_KEY ||= "chatbot-regression-test-key"
process.env.GEMINI_MODEL = "gemini-3.1-flash-lite"

const [
  { default: gemini },
  { default: Organization },
  { GEMINI_MAX_OUTPUT_TOKENS, GEMINI_MODEL, GEMINI_REQUEST_TIMEOUT_MS },
  { replyToChat },
] = await Promise.all([
  import("../../config/gemini.js"),
  import("../organizations/organization.model.js"),
  import("../../config/gemini.js"),
  import("./chatbot.service.js"),
])

test("Gemini chatbot request omits model-specific thinking configuration", async () => {
  const interactions = gemini.interactions
  const originalCreate = interactions.create
  let request
  let requestOptions

  interactions.create = async (body, options) => {
    request = body
    requestOptions = options
    return { output_text: "Hello! I can guide you through VisitFlow." }
  }

  try {
    const result = await replyToChat(null, "Hello")

    assert.equal(result.mode, "gemini")
    assert.equal(request.model, GEMINI_MODEL)
    assert.equal(request.model, "gemini-3.1-flash-lite")
    assert.deepEqual(request.generation_config, { max_output_tokens: GEMINI_MAX_OUTPUT_TOKENS })
    assert.equal(request.generation_config.max_output_tokens, 256)
    assert.equal(request.thinking_level, undefined)
    assert.equal(request.thinkingConfig, undefined)
    assert.equal(request.thinkingBudget, undefined)
    assert.match(request.system_instruction, /register a visitor/i)
    assert.match(request.system_instruction, /do not send a guest to a protected dashboard/i)
    assert.equal(requestOptions.timeout_ms, GEMINI_REQUEST_TIMEOUT_MS)
  } finally {
    interactions.create = originalCreate
  }
})

test("chatbot rejects empty and oversized messages before calling Gemini", async () => {
  await assert.rejects(replyToChat(null, "   "), { statusCode: 400 })
  await assert.rejects(replyToChat(null, "x".repeat(501)), { statusCode: 400 })
})

test("chatbot redacts credentials and personal identifiers from current and prior turns", async () => {
  const interactions = gemini.interactions
  const originalCreate = interactions.create
  let request
  interactions.create = async (body) => {
    request = body
    return { output_text: "I can help with account guidance." }
  }

  try {
    await replyToChat(
      null,
      "Email private.visitor@example.com, phone +91 9876543210, Aadhaar 1234 5678 9012, OTP: 482619, password: privatepass.",
      [{ role: "user", text: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiIxMjMifQ.signature_token_here" }],
    )

    const serializedInput = JSON.stringify(request.input)
    for (const sensitiveValue of [
      "private.visitor@example.com",
      "9876543210",
      "1234 5678 9012",
      "482619",
      "privatepass",
      "eyJhbGciOiJIUzI1NiJ9",
    ]) {
      assert.equal(serializedInput.includes(sensitiveValue), false)
    }
    assert.match(serializedInput, /\[redacted/)
  } finally {
    interactions.create = originalCreate
  }
})

test("organization tool results are scoped and sent back as synthetic function results", async () => {
  const interactions = gemini.interactions
  const originalCreate = interactions.create
  const originalFind = Organization.find
  const requests = []

  Organization.find = (filter) => {
    assert.equal(filter.isActive, true)
    return {
      select() { return this },
      sort() { return this },
      limit() { return this },
      async lean() { return [{ name: "Synthetic VisitFlow Office", address: "Test City" }] },
    }
  }
  interactions.create = async (body) => {
    requests.push(body)
    return requests.length === 1
      ? {
        steps: [{
          type: "function_call",
          id: "synthetic-call-id",
          name: "search_organizations",
          arguments: { query: "synthetic" },
        }],
      }
      : { output_text: "I found Synthetic VisitFlow Office in Test City." }
  }

  try {
    const result = await replyToChat(null, "Find an organization named synthetic.")
    assert.match(result.message, /Synthetic VisitFlow Office/)
    assert.equal(requests.length, 2)
    const functionResultInput = JSON.stringify(requests[1].input)
    assert.match(functionResultInput, /Synthetic VisitFlow Office/)
    assert.match(functionResultInput, /Test City/)
    assert.match(functionResultInput, /search_organizations/)
  } finally {
    interactions.create = originalCreate
    Organization.find = originalFind
  }
})

test("Gemini invalid-request errors are not retried", async () => {
  const interactions = gemini.interactions
  const originalCreate = interactions.create
  const originalWarn = console.warn
  let calls = 0

  interactions.create = async () => {
    calls += 1
    throw Object.assign(new Error("invalid request"), { status: 400 })
  }
  console.warn = () => {}

  try {
    await assert.rejects(replyToChat(null, "Hello"), {
      statusCode: 503,
      code: "CHATBOT_AI_UNAVAILABLE",
    })
    assert.equal(calls, 1)
  } finally {
    interactions.create = originalCreate
    console.warn = originalWarn
  }
})

test("temporary Gemini 503 errors receive only one retry", async () => {
  const interactions = gemini.interactions
  const originalCreate = interactions.create
  let calls = 0

  interactions.create = async () => {
    calls += 1
    if (calls === 1) throw Object.assign(new Error("temporary service error"), { status: 503 })
    return { output_text: "VisitFlow helps you manage visit requests." }
  }

  try {
    const result = await replyToChat(null, "What does VisitFlow do?")
    assert.equal(result.mode, "gemini")
    assert.equal(calls, 2)
  } finally {
    interactions.create = originalCreate
  }
})
