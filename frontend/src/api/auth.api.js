import { apiDelete, apiGet, apiPatch, apiPost } from "../services/api.service.js";
import API_ROUTES from "./apiRoutes.js";
import { beginSessionRecoverySignal, endSessionRecoverySignal, waitForSessionRecovery } from "../utils/sessionSignal.js";

export const login = (body) => apiPost(API_ROUTES.AUTH.LOGIN, body, { skipSessionRecovery: true });
export const register = (body) => apiPost(API_ROUTES.AUTH.REGISTER, body, { headers: { "Content-Type": "multipart/form-data" }, skipSessionRecovery: true });
export const verifyOtp = (body) => apiPost(API_ROUTES.AUTH.VERIFY_OTP, body, { skipSessionRecovery: true });
const refreshSessionRequest = () => apiPost(API_ROUTES.AUTH.REFRESH, {}, { skipSessionRecovery: true, headers: { "X-Refresh-Request": "1" } });
export const logoutSession = () => apiPost(API_ROUTES.AUTH.LOGOUT, {}, { skipSessionRecovery: true, headers: { "X-Refresh-Request": "1" } });
export const logoutAllSessions = () => apiPost(API_ROUTES.AUTH.LOGOUT_ALL, {}, { skipSessionRecovery: true });
export const forgotPassword = (email) => apiPost(API_ROUTES.AUTH.FORGOT_PASSWORD, { email }, { skipSessionRecovery: true });
export const resetPassword = (token, password) => apiPost(API_ROUTES.AUTH.RESET_PASSWORD(token), { password }, { skipSessionRecovery: true });
export const getCurrentProfile = () => apiGet(API_ROUTES.AUTH.ME);
const requestSessionStatus = async (requestConfig) => {
  let response;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    response = await apiGet(API_ROUTES.AUTH.SESSION, undefined, { ...requestConfig, skipSessionRecovery: true });
    if (response.data?.data?.status !== "refresh_pending") return response;
    await new Promise((resolve) => window.setTimeout(resolve, 250));
  }
  const error = new Error("Session recovery is still being applied in another tab.");
  error.code = "SESSION_REFRESH_PENDING";
  throw error;
};
export const getSessionStatus = async (config = {}) => {
  const { skipSessionRecoveryWait = false, ...requestConfig } = config;
  if (!skipSessionRecoveryWait) await waitForSessionRecovery();
  return requestSessionStatus(requestConfig);
};
export const getSessions = () => apiGet(API_ROUTES.AUTH.SESSIONS);
export const revokeSession = (sessionId) => apiDelete(API_ROUTES.AUTH.SESSION_BY_ID(sessionId));
export const updateCurrentProfile = (body) => apiPatch(API_ROUTES.AUTH.ME, body);
export const changePassword = (body) => apiPatch(API_ROUTES.AUTH.CHANGE_PASSWORD, body);

let recoveryPromise = null;
const recoverSessionUnlocked = async () => {
  const sessionResponse = await getSessionStatus({ skipSessionRecoveryWait: true });
  const currentSession = sessionResponse.data;
  if (currentSession?.status === "authenticated") return currentSession;
  if (currentSession?.status === "refresh_pending") {
    throw new Error("Another tab is restoring this session. Try again in a moment.");
  }
  if (currentSession?.status !== "recovery_required" || !currentSession.canRecoverSession) {
    const error = new Error("This session can no longer be recovered. Please sign in again.");
    error.unrecoverableSession = true;
    throw error;
  }
  const response = await refreshSessionRequest();
  return {
    status: "authenticated",
    user: response.data?.user,
    sessionId: response.data?.sessionId,
    accessTokenExpiresAt: response.data?.accessTokenExpiresAt,
    refreshExpiresAt: response.data?.refreshExpiresAt,
    refreshSessionAvailable: true,
  };
};

const recoverWithLocalLease = async () => {
  const lockKey = "visitflow:session-refresh-lock";
  const owner = crypto.randomUUID();
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    const now = Date.now();
    let current;
    try { current = JSON.parse(localStorage.getItem(lockKey) || "null"); } catch { current = null; }
    if (!current || current.expiresAt <= now) {
      try { localStorage.setItem(lockKey, JSON.stringify({ owner, expiresAt: now + 90_000 })); }
      catch { return recoverSessionUnlocked(); }
      await new Promise((resolve) => window.setTimeout(resolve, 80 + Math.random() * 80));
      let acquired;
      try { acquired = JSON.parse(localStorage.getItem(lockKey) || "null")?.owner === owner; } catch { acquired = false; }
      if (acquired) {
        await new Promise((resolve) => window.setTimeout(resolve, 80));
        try { acquired = JSON.parse(localStorage.getItem(lockKey) || "null")?.owner === owner; } catch { acquired = false; }
      }
      if (acquired) {
        try { return await recoverSessionUnlocked(); }
        finally {
          try { if (JSON.parse(localStorage.getItem(lockKey) || "null")?.owner === owner) localStorage.removeItem(lockKey); } catch { /* Storage may be unavailable. */ }
        }
      }
    }
    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }
  throw new Error("Session recovery is busy in another tab. Try again.");
};

export const continueSession = () => {
  if (!recoveryPromise) {
    const markerOwner = beginSessionRecoverySignal();
    const request = globalThis.navigator?.locks?.request
      ? globalThis.navigator.locks.request("visitflow-session-refresh", { mode: "exclusive" }, recoverSessionUnlocked)
      : recoverWithLocalLease();
    recoveryPromise = request.finally(() => {
      endSessionRecoverySignal(markerOwner);
      recoveryPromise = null;
    });
  }
  return recoveryPromise;
};
