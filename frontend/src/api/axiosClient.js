import axios from "axios";
import { hasKnownSession, setSessionKnown } from "../utils/sessionSignal.js";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json", "X-VisitFlow-Request": "1" },
});

axiosClient.interceptors.request.use((config) => {
  delete config.headers.Authorization;
  return config;
});

let sessionDecision = null;
let sessionCheck = null;
let sessionCheckGeneration = 0;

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

const inspectSessionAndWait = async () => {
  if (!sessionCheck) {
    const generation = sessionCheckGeneration;
    sessionCheck = axiosClient.get("/auth/session", { skipSessionRecovery: true }).then(async (response) => {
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
        return { status: "recovery_required", data: await waitForSessionDecision(status) };
      }
      setSessionKnown(false);
      rejectSessionDecision(new Error("Session is no longer valid."));
      window.dispatchEvent(new Event("auth:session-ended"));
      return { status: "unauthenticated" };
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
