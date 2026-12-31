import axios from "axios";
import { hasKnownSession, setSessionKnown, waitForSessionRecovery } from "../utils/sessionSignal.js";

const resolveApiBaseUrl = () => {
  const configuredUrl = import.meta.env.VITE_API_URL || "/api";
  const apiUrl = new URL(configuredUrl, window.location.origin);
  const localHosts = ["localhost", "127.0.0.1"];
  if (localHosts.includes(window.location.hostname) && localHosts.includes(apiUrl.hostname)) {
    apiUrl.hostname = window.location.hostname;
  }
  return `${apiUrl.origin}${apiUrl.pathname.replace(/\/$/, "")}`;
};

const axiosClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json", "X-VisitFlow-Request": "1" },
});

axiosClient.interceptors.request.use((config) => {
  delete config.headers.Authorization;
  if (config.signal && typeof AbortSignal.any === "function") {
    config.signal = AbortSignal.any([config.signal, activeRequestController.signal]);
  } else {
    config.signal = activeRequestController.signal;
  }
  return config;
});

let sessionDecision = null;
let sessionCheck = null;
let sessionCheckGeneration = 0;
let activeRequestController = new AbortController();

export const cancelActiveRequests = () => {
  activeRequestController.abort();
  activeRequestController = new AbortController();
};

export const invalidateSessionCheck = () => {
  sessionCheckGeneration += 1;
  sessionCheck = null;
};

const waitForSessionDecision = (sessionStatus) => {
  if (!sessionDecision) {
    sessionDecision = {};
    sessionDecision.promise = new Promise((resolve, reject) => {
      sessionDecision.resolve = resolve;
      sessionDecision.reject = reject;
    });
    window.dispatchEvent(new CustomEvent("auth:session-recovery-required", { detail: sessionStatus }));
  }
  return sessionDecision.promise;
};

export const resolveSessionDecision = (result) => {
  if (!sessionDecision) return;
  const pending = sessionDecision;
  sessionDecision = null;
  pending.resolve(result);
};

export const rejectSessionDecision = (error = new Error("Session ended.")) => {
  if (!sessionDecision) return;
  const pending = sessionDecision;
  sessionDecision = null;
  pending.reject(error);
};

const requestSessionStatus = async () => {
  let response;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    response = await axiosClient.get("/auth/session", { skipSessionRecovery: true });
    if (response.data?.data?.status !== "refresh_pending") return response;
    await new Promise((resolve) => window.setTimeout(resolve, 250));
  }
  const error = new Error("Session recovery is still being applied in another tab.");
  error.code = "SESSION_REFRESH_PENDING";
  throw error;
};

const inspectSessionAndWait = async () => {
  if (!sessionCheck) {
    const generation = sessionCheckGeneration;
    sessionCheck = waitForSessionRecovery().then(requestSessionStatus).then(async (response) => {
      if (generation !== sessionCheckGeneration) {
        return { status: hasKnownSession() ? "authenticated" : "unauthenticated" };
      }
      const status = response.data?.data;
      if (status?.status === "authenticated") {
        setSessionKnown(true);
        window.dispatchEvent(new CustomEvent("auth:session-restored", { detail: status }));
        return { status: "authenticated", data: status };
      }
      if (status?.status === "recovery_required" && status.canRecoverSession) {
        setSessionKnown(true);
        const recovered = await waitForSessionDecision(status);
        return { status: recovered?.status === "authenticated" ? "authenticated" : "recovery_required", data: recovered };
      }
      setSessionKnown(false);
      rejectSessionDecision(new Error("Session is no longer valid."));
      window.dispatchEvent(new Event("auth:session-ended"));
      return { status: "unauthenticated" };
    }).catch(async (error) => {
      if (error.response && error.response.status < 500) throw error;
      // A protected API already returned 401. If status inspection is temporarily
      // unavailable, keep the request suspended behind the same user-controlled
      // recovery dialog and let Continue Session retry the backend check.
      const recovered = await waitForSessionDecision({ canRecoverSession: true, statusCheckUnavailable: true });
      return { status: recovered?.status === "authenticated" ? "authenticated" : "recovery_required", data: recovered };
    }).finally(() => {
      if (generation === sessionCheckGeneration) sessionCheck = null;
    });
  }
  return sessionCheck;
};

axiosClient.interceptors.response.use((response) => response, async (error) => {
  const config = error.config;
  if (error.response?.status !== 401 || !config || config.skipSessionRecovery || config._sessionHandled || !hasKnownSession()) {
    return Promise.reject(error);
  }
  config._sessionHandled = true;
  try {
    const decision = await inspectSessionAndWait();
    if (decision.status !== "authenticated") return Promise.reject(error);
    const method = String(config.method || "get").toLowerCase();
    if (method !== "get" && method !== "head") {
      const retryError = new Error("Session restored. Please submit this action again.");
      retryError.code = "SESSION_RECOVERED_RETRY_REQUIRED";
      retryError.response = error.response;
      return Promise.reject(retryError);
    }
    return axiosClient(config);
  } catch (recoveryError) {
    return Promise.reject(recoveryError);
  }
});

export default axiosClient;
