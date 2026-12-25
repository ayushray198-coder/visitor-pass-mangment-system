import Appointment from "../appointments/appointment.model.js"
import Pass from "../passes/pass.model.js"
import CheckLog from "../check-logs/check-log.model.js"
import Organization from "../organizations/organization.model.js"
import { HttpError } from "../shared/http-error.js"

const includesAny = (text, words) => words.some((word) => text.includes(word))
const hasToken = (text, word) => new RegExp(`(?:^|\\s)${word}(?:$|\\s)`, "i").test(text)
const normalizeMessage = (text) => text.normalize("NFKC").toLocaleLowerCase().replace(/[’']/g, " ").replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim()
const dateLabel = (date) => date ? new Date(date).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" }) : "Date not set"

const requestStatusReply = async (user, hinglish = false) => {
  if (user.role === "security") {
    const scope = { organizationId: user.organizationId }
    const [total, inside, recent] = await Promise.all([
      CheckLog.countDocuments(scope),
      CheckLog.countDocuments({ ...scope, checkOutTime: null }),
      CheckLog.find(scope).populate("visitorId", "name").sort({ checkInTime: -1, createdAt: -1 }).limit(4).lean(),
    ])
    const items = recent.map((item) => `${item.visitorId?.name || "Visitor"}: ${item.checkOutTime ? "checked out" : "currently inside"} (${dateLabel(item.checkOutTime || item.checkInTime || item.createdAt)})`)
    return { message: `${hinglish ? "Access log mein" : "Access log:"} ${total} records, ${inside} visitor${inside === 1 ? "" : "s"} ${hinglish ? "abhi andar hain." : "currently inside."}${items.length ? `${hinglish ? " Latest updates: " : " Recent: "}${items.join("; ")}` : hinglish ? " Abhi koi scan record nahi hai." : " No scans recorded yet."}`, suggestions: [{ label: "Open check-in", to: "/dashboard/check-in" }, { label: "View logs", to: "/dashboard/check-logs" }] }
  }

  const scope = user.role === "visitor" ? { visitor: user._id } : { organizationId: user.organizationId }
  const [pending, approved, rejected, cancelled, recent] = await Promise.all([
    Appointment.countDocuments({ ...scope, status: "pending" }),
    Appointment.countDocuments({ ...scope, status: "approved" }),
    Appointment.countDocuments({ ...scope, status: "rejected" }),
    Appointment.countDocuments({ ...scope, status: "cancelled" }),
    Appointment.find(scope).populate("organizationId", "name").populate("visitor", "name").sort({ createdAt: -1 }).limit(4).lean(),
  ])
  const items = recent.map((item) => {
    const owner = user.role === "visitor" ? item.organizationId?.name : item.visitor?.name
    return `${owner || "Visit"}: ${item.status}, ${dateLabel(item.visitDate)}`
  })
  const intro = hinglish
    ? user.role === "visitor" ? "Aapki visit requests" : "Organization ki visit requests"
    : user.role === "visitor" ? "Your visit requests" : "Organization visit requests"
  return { message: `${intro}: ${pending} pending, ${approved} approved, ${rejected} rejected, ${cancelled} cancelled.${items.length ? ` Latest: ${items.join("; ")}` : " No requests found yet."}`, suggestions: user.role === "visitor" ? [{ label: "Find an organization", to: "/organizations" }, { label: "My requests", to: "/dashboard/appointments" }] : [{ label: "Review appointments", to: "/dashboard/appointments" }] }
}

const passStatusReply = async (user, hinglish = false) => {
  const scope = user.role === "visitor" ? { visitorId: user._id } : { organizationId: user.organizationId }
  const [active, used, expired, recent] = await Promise.all([
    Pass.countDocuments({ ...scope, status: "active", validTill: { $gte: new Date() } }),
    Pass.countDocuments({ ...scope, status: "used" }),
    Pass.countDocuments({ ...scope, status: { $in: ["expired", "revoked"] } }),
    Pass.find(scope).populate("organizationId", "name").populate("visitorId", "name").sort({ createdAt: -1 }).limit(3).lean(),
  ])
  const items = recent.map((item) => `${item.passCode}: ${item.status}, valid until ${dateLabel(item.validTill)}`)
  return { message: `${hinglish ? "Aapke passes" : "Passes"}: ${active} active, ${used} used, ${expired} expired or revoked.${items.length ? `${hinglish ? " Latest: " : " Latest: "}${items.join("; ")}` : hinglish ? " Abhi koi pass nahi mila." : " No passes found yet."}`, suggestions: [{ label: "Open passes", to: "/dashboard/passes" }] }
}

const organizationReply = async (message, hinglish = false) => {
  const terms = normalizeMessage(message).replace(/\b(?:find|search|look|for|show|list|browse|company|companies|organization|organizations|org|visit|visiting|please|mujhe|dhundo|dhoondo|khojo|batao|koi|kisi|kaunsi|kaun|which|where|available|can|could|i|want|to|the|a|an|near|me|hai|he|mein|main|karna|kare|chahiye|request|apply)\b/gi, " ").replace(/\s+/g, " ").trim()
  const query = terms.length >= 2 ? terms.slice(0, 80) : ""
  const filter = { isActive: true }
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    filter.$or = [{ name: new RegExp(escaped, "i") }, { slug: new RegExp(escaped, "i") }, { address: new RegExp(escaped, "i") }]
  }
  const organizations = await Organization.find(filter).select("name address slug").sort({ name: 1 }).limit(5).lean()
  if (!organizations.length) return { message: query ? hinglish ? `“${query}” naam ki organization nahi mili. Chhota naam try karein ya poori directory dekhein.` : `I couldn't find an organization matching “${query}”. Try a shorter company name or browse the directory.` : hinglish ? "Abhi koi active organization listed nahi hai. Company se VisitFlow invite link maang sakte hain." : "No active organizations are listed yet. Ask the company to share its VisitFlow invite link.", suggestions: [{ label: "Open organization directory", to: "/organizations" }] }
  const list = organizations.map((item) => `${item.name}${item.address ? ` (${item.address})` : ""}`).join("; ")
  return { message: `${hinglish ? "Milti hui organizations" : query ? "Matching organizations" : "Available organizations"}: ${list}. ${hinglish ? "Company kholkar visit request bhej sakte hain." : "Open one to request a visit."}`, suggestions: [{ label: "Browse and request a visit", to: "/organizations" }] }
}

const visitGuide = (hinglish) => ({
  message: hinglish
    ? "Visit request bhejne ke liye: company dhoondhein → date, time aur visit ka reason bharein → request bhejein. Company approve karegi to pass aapke account mein aa jayega."
    : "To request a visit: find the company → choose a date and time and add your visit purpose → submit the request. Once the company approves it, your pass appears in your account.",
  suggestions: [{ label: "Find an organization", to: "/organizations" }, { label: "Sign in", to: "/login" }],
})

export const replyToChat = async (user, rawMessage) => {
  if (typeof rawMessage !== "string" || !rawMessage.trim()) throw new HttpError(400, "Enter a message to continue.")
  if (rawMessage.length > 500) throw new HttpError(400, "Messages can be up to 500 characters.")

  const message = normalizeMessage(rawMessage.trim())
  const hinglish = includesAny(message, ["mujhe", "meri", "mere", "mera", "kaise", "kya", "hai", "dikhao", "batao", "dhundo", "dhoondo", "khojo", "chahiye", "bheju", "bhejna", "karna", "kare"])
  if (user.role !== "visitor" && !user.organizationId) throw new HttpError(403, "Your account is not linked to an organization.")

  const asksForVisitHowTo = includesAny(message, ["how", "kaise", "steps", "process", "procedure", "kya karu", "kya karna", "request a visit", "visit request", "visit ke liye", "apply for visit", "visit kaise"])
  if (user.role === "visitor" && asksForVisitHowTo) return visitGuide(hinglish)

  const asksForPass = hasToken(message, "pass") || hasToken(message, "passes") || includesAny(message, ["qr", "access code", "entry pass", "mera pass", "mere pass", "pass dikhao"])
  if (user.role === "security" && asksForPass) {
    return { message: hinglish ? "Visitor ka QR scan karne ya pass code verify karne ke liye check-in scanner kholiye. Check-out ke waqt check-out scanner use karein." : "Security staff can verify visitor passes at the entrance. Open the check-in scanner and scan the visitor’s QR code or enter the pass code manually.", suggestions: [{ label: "Open check-in scanner", to: "/dashboard/check-in" }, { label: "Open check-out scanner", to: "/dashboard/check-out" }] }
  }
  if (asksForPass) return passStatusReply(user, hinglish)

  const asksForStatus = includesAny(message, ["status", "pending", "approved", "approval", "rejected", "cancelled", "canceled", "meri request", "mere request", "request ka", "meri application", "my request", "my requests", "my appointment", "my visits", "appointment status", "visit request status"])
  if (user.role === "security" && includesAny(message, ["inside", "check in", "check out", "scan", "log", "access", "status", "request", "appointment", "visit"])) return requestStatusReply(user, hinglish)
  if (asksForStatus) return requestStatusReply(user, hinglish)

  const explicitSearch = includesAny(message, ["find", "search", "look for", "browse", "list companies", "list organizations", "company directory", "organization directory", "dhundo", "dhoondo", "khojo", "batao", "kaunsi company", "kaun si company", "which company", "mujhe company"])
  const asksToVisitNamedCompany = /\b(?:visit|visiting)\b/.test(message) && !asksForVisitHowTo
  if (explicitSearch || asksToVisitNamedCompany) return organizationReply(rawMessage.trim(), hinglish)

  const guides = {
    visitor: hinglish ? "Main company dhoondhne, visit request bhejne, aur request/pass status dekhne mein help kar sakta hoon. Visit ke liye company chunein, reason aur time bhejein, approval ka wait karein, phir entry par pass dikhayein." : "I can help you find a company, send a visit request, and check your request or pass status. A visit flow is: choose a company → submit your purpose and preferred time → wait for approval → show your pass at reception.",
    admin: "I can help with organization activity and navigation. Review visitor requests, manage staff access, keep organization details current, and check entry logs from your dashboard.",
    employee: "I can help with your workspace. Review visit requests, keep visitor records current, and check issued passes from the dashboard.",
    security: "I can help with access operations. Open check-in or check-out to scan a pass, or view check logs to see recent visitor movement.",
  }
  const suggestions = user.role === "visitor"
    ? [{ label: "Find a company", to: "/organizations" }, { label: "Check request status", prompt: "Show my request status" }, { label: "Check my passes", prompt: "Show my pass status" }]
    : user.role === "security"
      ? [{ label: "Check-in scanner", to: "/dashboard/check-in" }, { label: "Check-out scanner", to: "/dashboard/check-out" }, { label: "Recent access logs", prompt: "Show access status" }]
      : [{ label: "Appointments", to: "/dashboard/appointments" }, { label: "Visitors", to: "/dashboard/visitors" }, { label: "Passes", prompt: "Show pass status" }]
  return { message: guides[user.role] || "I can guide you through the VisitFlow workspace.", suggestions }
}
