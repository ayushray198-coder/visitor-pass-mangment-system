import { HttpError } from "../shared/http-error.js"
import {
  aggregateCheckLogSummary,
  completeCheckLog,
  countCheckLogs,
  createCheckLog,
  deleteCheckLog,
  expireActivePass,
  findCheckLogs,
  findOpenCheckLog,
  findPassByCode,
  findPassIdsBySearch,
  findUserIdsBySearch,
  markPassExpired,
  markPassUsed,
  updateVisitorStatus,
} from "./check-logs.repository.js"

export const checkInVisitor = async (user, rawPassCode) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const passCode = typeof rawPassCode === "string" ? rawPassCode.trim() : ""
  if (!passCode) throw new HttpError(400, "Pass code is required.")
  const pass = await findPassByCode(passCode, user.organizationId)
  if (!pass) throw new HttpError(404, "Pass not found.")
  if (pass.status === "used") throw new HttpError(409, "Pass has already been checked in.")
  if (pass.status !== "active") throw new HttpError(400, "Pass is not active.")
  const now = new Date()
  if (new Date(pass.validTill) < now) {
    await expireActivePass(pass._id, user.organizationId, now)
    throw new HttpError(400, "Pass has expired.")
  }

  const log = await createCheckLog({ passId: pass._id, visitorId: pass.visitorId._id, checkInTime: now, checkedInBy: user._id, organizationId: user.organizationId })
  const updatedPass = await markPassUsed(pass._id, user.organizationId, now)
  if (!updatedPass) {
    await deleteCheckLog(log._id)
    throw new HttpError(409, "Pass was checked in by another operator. Refresh and try again.")
  }
  if (pass.visitorId?.email) await updateVisitorStatus(user.organizationId, pass.visitorId.email, "checked-in")
  return log.populate([{ path: "visitorId", select: "name email" }, { path: "passId", select: "passCode" }])
}

export const checkOutVisitor = async (user, rawPassCode) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const passCode = typeof rawPassCode === "string" ? rawPassCode.trim() : ""
  if (!passCode) throw new HttpError(400, "Pass code is required.")
  const pass = await findPassByCode(passCode, user.organizationId)
  if (!pass) throw new HttpError(404, "Pass not found.")
  const log = await findOpenCheckLog(pass._id, user.organizationId)
  if (!log) throw new HttpError(404, "An open check-in log was not found for this pass.")
  const updatedLog = await completeCheckLog(log._id, user.organizationId, { checkOutTime: new Date(), checkedOutBy: user._id })
  if (!updatedLog) throw new HttpError(409, "This visitor was already checked out. Refresh and try again.")
  await markPassExpired(pass._id, user.organizationId)
  if (pass.visitorId?.email) await updateVisitorStatus(user.organizationId, pass.visitorId.email, "checked-out")
  return updatedLog.populate([{ path: "visitorId", select: "name email" }, { path: "passId", select: "passCode" }])
}

export const listCheckLogs = async (user, params = {}) => {
  if (!user.organizationId) throw new HttpError(400, "Your account is not linked to an organization.")
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 10))
  const status = params.status || "all"
  if (!["all", "inside", "completed"].includes(status)) throw new HttpError(400, "Invalid check-log status filter.")
  const baseFilter = { organizationId: user.organizationId }
  const filter = { ...baseFilter }
  if (status === "inside") filter.checkOutTime = null
  if (status === "completed") filter.checkOutTime = { $ne: null }
  const search = String(params.search || "").trim().slice(0, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    const [userIds, passIds] = await Promise.all([
      findUserIdsBySearch(expression),
      findPassIdsBySearch(user.organizationId, expression),
    ])
    filter.$or = [...(userIds.length ? [{ visitorId: { $in: userIds } }] : []), ...(passIds.length ? [{ passId: { $in: passIds } }] : [])]
    if (!filter.$or.length) filter._id = null
  }
  const [data, total, summaryRows] = await Promise.all([
    findCheckLogs(filter, { page, limit }),
    countCheckLogs(filter),
    aggregateCheckLogSummary(baseFilter),
  ])
  return { data, page, limit, total, totalPages: Math.ceil(total / limit), summary: summaryRows[0] || { total: 0, inside: 0, completed: 0, averageDurationMinutes: 0 } }
}
