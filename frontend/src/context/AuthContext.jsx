import { AnimatePresence, motion } from "framer-motion";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { queryClient } from "../api/queryClient.js";
import { queryKeys } from "../api/queryKeys.js";
import { continueSession, getSessionStatus, logoutAllSessions, logoutSession } from "../api/auth.api.js";
import { invalidateSessionCheck, rejectSessionDecision, resolveSessionDecision } from "../api/axiosClient.js";
import { setSessionKnown } from "../utils/sessionSignal.js";
import {
  selectAuth,
  sessionAuthenticated,
  sessionEnded,
  sessionInitializationFailed,
  sessionLogoutFailed,
  sessionLogoutStarted,
  sessionRecoveryFailed,
  sessionRecoveryRequired,
  sessionRefreshing,
  userUpdated,
} from "../store/slices/authSlice.js";
import { FiArrowRight, FiCheck, FiClock, FiLogOut, FiRefreshCw, FiShield } from "react-icons/fi";

const AuthContext = createContext(null);
const authTabId = crypto.randomUUID();
const handledAuthEventNonces = new Set();

const broadcastAuthEvent = (type) => {
  const payload = { type, sourceId: authTabId, at: Date.now(), nonce: crypto.randomUUID() };
  try {
    const channel = new BroadcastChannel("visitflow-auth");
    channel.postMessage(payload);
    channel.close();
  } catch { /* Older browsers use the storage event below. */ }
  try { localStorage.setItem("visitflow:auth-event", JSON.stringify(payload)); } catch { /* Private browsing may block storage. */ }
};

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const auth = useSelector(selectAuth);
  const sessionQuery = useQuery({ queryKey: queryKeys.authSession, queryFn: ({ signal }) => getSessionStatus({ signal }), enabled: auth.isInitializing, retry: false, staleTime: 0, refetchOnWindowFocus: false });
  const recoveryMutation = useMutation({ mutationFn: continueSession, retry: false });
  const logoutMutation = useMutation({ mutationFn: logoutSession, retry: false });
  const logoutAllMutation = useMutation({ mutationFn: logoutAllSessions, retry: false });
  const { user } = auth;
  const [sessionPromptOpen, setSessionPromptOpen] = useState(false);
  const [sessionPromptMode, setSessionPromptMode] = useState("recovery");
  const [promptError, setPromptError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);
  const authCheckEpoch = useRef(0);

  const applySessionStatus = useCallback((status) => {
    invalidateSessionCheck();
    if (status?.status === "authenticated" && status.user) {
      setSessionKnown(true);
      dispatch(sessionAuthenticated(status.user));
      queryClient.setQueryData(queryKeys.profile, { success: true, data: status.user });
      resolveSessionDecision(status);
      setSessionPromptOpen(false);
      setPromptError("");
      return;
    }
    if (status?.status === "recovery_required" && status.canRecoverSession) {
      setSessionKnown(true);
      dispatch(sessionRecoveryRequired(status));
      void queryClient.cancelQueries();
      setSessionPromptMode("recovery");
      setSessionPromptOpen(true);
      return;
    }
    setSessionKnown(false);
    rejectSessionDecision(new Error("Session is no longer valid."));
    void queryClient.cancelQueries();
    queryClient.removeQueries({ predicate: (query) => !(query.queryKey[0] === "auth" && query.queryKey[1] === "session") });
    dispatch(sessionEnded());
    setSessionPromptOpen(false);
    setPromptError("");
  }, [dispatch]);

  useEffect(() => {
    try {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    } catch { /* Storage can be disabled in private browsing. */ }
  }, []);

  useEffect(() => {
    if (sessionQuery.isPending) return;
    const epoch = authCheckEpoch.current;
    const timer = window.setTimeout(() => {
      if (epoch !== authCheckEpoch.current) return;
      if (sessionQuery.isError) {
        setSessionKnown(false);
        dispatch(sessionInitializationFailed());
      } else {
        applySessionStatus(sessionQuery.data?.data);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [applySessionStatus, dispatch, sessionQuery.data, sessionQuery.isError, sessionQuery.isPending]);

  useEffect(() => {
    const onRecoveryRequired = (event) => {
      setPromptError("");
      setSessionPromptMode("recovery");
      setSessionPromptOpen(true);
      dispatch(sessionRecoveryRequired(event.detail || { canRecoverSession: true }));
      void queryClient.cancelQueries();
    };
    const onSessionRestored = (event) => applySessionStatus(event.detail);
    const onSessionEnded = () => {
      setSessionKnown(false);
      rejectSessionDecision(new Error("Session ended."));
      queryClient.cancelQueries();
      queryClient.clear();
      dispatch(sessionEnded());
      setSessionPromptOpen(false);
    };
    window.addEventListener("auth:session-recovery-required", onRecoveryRequired);
    window.addEventListener("auth:session-restored", onSessionRestored);
    window.addEventListener("auth:session-ended", onSessionEnded);
    return () => {
      window.removeEventListener("auth:session-recovery-required", onRecoveryRequired);
      window.removeEventListener("auth:session-restored", onSessionRestored);
      window.removeEventListener("auth:session-ended", onSessionEnded);
    };
  }, [applySessionStatus, dispatch]);

  useEffect(() => {
    const syncEvent = async (event) => {
      if (event?.sourceId === authTabId) return;
      if (event?.nonce) {
        if (handledAuthEventNonces.has(event.nonce)) return;
        handledAuthEventNonces.add(event.nonce);
        if (handledAuthEventNonces.size > 100) handledAuthEventNonces.delete(handledAuthEventNonces.values().next().value);
      }
      if (event?.type === "logout") {
        const epoch = ++authCheckEpoch.current;
        try {
          invalidateSessionCheck();
          await queryClient.cancelQueries({ queryKey: queryKeys.authSession });
          const response = await getSessionStatus();
          if (epoch === authCheckEpoch.current) applySessionStatus(response.data?.data);
        } catch { /* Keep the current state until the server can confirm the shared session. */ }
      } else if (event?.type === "login" || event?.type === "session-restored") {
        const epoch = ++authCheckEpoch.current;
        try {
          invalidateSessionCheck();
          await queryClient.cancelQueries({ queryKey: queryKeys.authSession });
          const response = await getSessionStatus();
          if (epoch === authCheckEpoch.current) applySessionStatus(response.data?.data);
        } catch { /* Keep the current tab blocked until its session can be checked. */ }
      }
    };
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("visitflow-auth") : null;
    if (channel) channel.onmessage = (event) => { void syncEvent(event.data); };
    const onStorage = (event) => {
      if (event.key !== "visitflow:auth-event" || !event.newValue) return;
      try { void syncEvent(JSON.parse(event.newValue)); } catch { /* Ignore malformed cross-tab signals. */ }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [applySessionStatus, dispatch]);

  useEffect(() => {
    if (auth.authStatus !== "authenticated") return undefined;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const epoch = authCheckEpoch.current;
      try {
        const response = await getSessionStatus();
        if (epoch === authCheckEpoch.current && response.data?.data?.status !== "authenticated") applySessionStatus(response.data?.data);
      } catch { /* Protected API calls and the modal handle transient failures separately. */ }
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    const interval = window.setInterval(check, 30_000);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(interval);
    };
  }, [auth.authStatus, applySessionStatus]);

  useEffect(() => {
    if (!sessionPromptOpen) return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = dialogRef.current;
    const focusable = () => [...(dialog?.querySelectorAll("button:not(:disabled)") || [])];
    focusable()[0]?.focus();
    const keepFocusInside = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
      } else if (event.key === "Tab") {
        const buttons = focusable();
        if (!buttons.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", keepFocusInside);
    return () => {
      document.removeEventListener("keydown", keepFocusInside);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [sessionPromptOpen, sessionPromptMode]);

  const login = useCallback(async (userData) => {
    const loginUser = userData?.user || userData || {};
    if (!loginUser.id && !loginUser._id) throw new Error("Login did not return valid account details.");
    const loginEpoch = ++authCheckEpoch.current;
    invalidateSessionCheck();
    await queryClient.cancelQueries({ queryKey: queryKeys.authSession });
    const sessionResponse = await getSessionStatus();
    const confirmedSession = sessionResponse?.data;
    if (loginEpoch !== authCheckEpoch.current) throw new Error("Login verification was interrupted. Please try again.");
    if (confirmedSession?.status !== "authenticated" || (!confirmedSession.user?.id && !confirmedSession.user?._id)) {
      const error = new Error("Login completed, but the server could not confirm your browser session. Please check the connection and sign in again.");
      error.code = "LOGIN_SESSION_NOT_CONFIRMED";
      throw error;
    }
    const safeUser = { ...confirmedSession.user };
    authCheckEpoch.current += 1;
    delete safeUser.sessionId;
    queryClient.clear();
    queryClient.setQueryData(queryKeys.profile, { success: true, data: safeUser });
    queryClient.setQueryData(queryKeys.authSession, { success: true, data: { status: "authenticated", user: safeUser } });
    setSessionKnown(true);
    dispatch(sessionAuthenticated(safeUser));
    setSessionPromptOpen(false);
    broadcastAuthEvent("login");
  }, [dispatch]);

  const updateUser = useCallback((patch, clearCache = false) => {
    if (clearCache) queryClient.clear();
    dispatch(userUpdated(patch));
    queryClient.setQueryData(queryKeys.profile, (current) => current ? { ...current, data: { ...current.data, ...patch } } : current);
  }, [dispatch]);

  const logout = useCallback(async ({ redirect = true } = {}) => {
    authCheckEpoch.current += 1;
    invalidateSessionCheck();
    setBusy(true);
    setPromptError("");
    setSessionPromptMode("logout");
    setSessionPromptOpen(false);
    setSessionKnown(false);
    await queryClient.cancelQueries();
    queryClient.clear();
    rejectSessionDecision(new Error("Signing out."));
    dispatch(sessionLogoutStarted());
    try {
      await logoutMutation.mutateAsync();
      dispatch(sessionEnded());
      setSessionPromptOpen(false);
      broadcastAuthEvent("logout");
      if (redirect) window.location.replace("/login");
      return true;
    } catch (error) {
      const message = error.response?.data?.message || "The server could not confirm logout. Your protected screens are locked; retry when the connection is available.";
      setPromptError(message);
      dispatch(sessionLogoutFailed(message));
      setSessionPromptMode("logout-failure");
      setSessionPromptOpen(true);
      return false;
    } finally {
      setBusy(false);
    }
  }, [dispatch, logoutMutation]);

  const logoutAll = useCallback(async () => {
    authCheckEpoch.current += 1;
    invalidateSessionCheck();
    setBusy(true);
    setSessionPromptOpen(false);
    setSessionKnown(false);
    await queryClient.cancelQueries();
    queryClient.clear();
    dispatch(sessionLogoutStarted());
    try {
      await logoutAllMutation.mutateAsync();
      dispatch(sessionEnded());
      broadcastAuthEvent("logout");
      window.location.replace("/login");
      return true;
    } catch (error) {
      const message = error.response?.data?.message || "The server could not confirm that all devices were signed out. Retry when the connection is available.";
      setPromptError(message);
      setSessionPromptMode("logout-all-failure");
      setSessionPromptOpen(true);
      dispatch(sessionLogoutFailed(message));
      return false;
    } finally {
      setBusy(false);
    }
  }, [dispatch, logoutAllMutation]);

  const continueCurrentSession = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    authCheckEpoch.current += 1;
    invalidateSessionCheck();
    setPromptError("");
    dispatch(sessionRefreshing());
    try {
      const result = await recoveryMutation.mutateAsync();
      if (!result?.user || result.status !== "authenticated") throw new Error("The authentication service did not confirm this session.");
      setSessionKnown(true);
      dispatch(sessionAuthenticated(result.user));
      queryClient.setQueryData(queryKeys.profile, { success: true, data: result.user });
      queryClient.setQueryData(queryKeys.authSession, { success: true, data: { status: "authenticated", user: result.user } });
      await queryClient.invalidateQueries();
      resolveSessionDecision(result);
      broadcastAuthEvent("session-restored");
      setSessionPromptOpen(false);
    } catch (error) {
      if (error.unrecoverableSession || error.response?.status === 401 || error.response?.status === 403) {
        rejectSessionDecision(error);
        setSessionKnown(false);
        queryClient.clear();
        dispatch(sessionEnded());
        setSessionPromptOpen(false);
        window.location.replace("/login");
      } else {
        const message = error.response?.data?.message || error.message || "Could not reach the authentication service. Check your connection and retry.";
        setPromptError(message);
        dispatch(sessionRecoveryFailed(message));
      }
    } finally {
      setBusy(false);
    }
  }, [busy, dispatch, recoveryMutation]);

  const value = useMemo(() => ({
    ...auth,
    user,
    loading: auth.isInitializing,
    login,
    logout,
    logoutAll,
    updateUser,
  }), [auth, user, login, logout, logoutAll, updateUser]);

  const logoutFailed = sessionPromptMode === "logout-failure" || sessionPromptMode === "logout-all-failure";
  const logoutAllFailed = sessionPromptMode === "logout-all-failure";
  return <>
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    <AnimatePresence>
      {sessionPromptOpen && <motion.div key="session-dialog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }} className="fixed inset-0 z-[200] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#050812]/80 px-4 py-6 backdrop-blur-xl sm:px-6" role="presentation">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/[0.12] blur-[110px]" />
        <motion.section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="session-expired-title" aria-describedby="session-expired-copy" initial={{ opacity: 0, y: 22, scale: 0.975 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.985 }} transition={{ type: "spring", stiffness: 250, damping: 25 }} className="relative my-auto w-full max-w-[460px] overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#101522] shadow-[0_32px_100px_rgba(0,0,0,.68),0_0_60px_rgba(79,70,229,.14)]">
          <div aria-hidden="true" className="h-px bg-gradient-to-r from-transparent via-indigo-300/70 to-transparent" />
          <div className="p-5 sm:p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-300/15 bg-indigo-400/[0.08] text-indigo-200"><FiShield className="text-base" /></span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.17em] text-slate-300">Account security</span>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${logoutFailed ? "border-amber-300/15 bg-amber-300/[0.06] text-amber-200" : "border-emerald-300/15 bg-emerald-300/[0.055] text-emerald-200"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${logoutFailed ? "bg-amber-300" : "bg-emerald-300"}`} />
                {logoutFailed ? "Action needed" : "Secure"}
              </span>
            </div>

            <div className="mt-7 flex h-[58px] w-[58px] items-center justify-center rounded-[19px] border border-indigo-300/20 bg-gradient-to-br from-indigo-400/[0.18] via-indigo-500/[0.1] to-violet-400/[0.08] text-2xl text-indigo-200 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]">
              {logoutFailed ? <FiLogOut /> : <FiRefreshCw />}
            </div>
            <h2 id="session-expired-title" className="mt-5 text-[25px] font-semibold tracking-tight text-white sm:text-[28px]">
              {logoutFailed ? "Sign out needs a retry" : "Continue your session"}
            </h2>
            <p id="session-expired-copy" className="mt-2.5 text-sm leading-6 text-slate-400">
              {logoutFailed
                ? logoutAllFailed
                  ? "We couldn't confirm that every device was signed out. Retry to finish signing out securely."
                  : "We couldn't confirm your sign out. Retry when your connection is available."
                : "Your secure session is ready to be renewed. Continue to get back to your account and keep working."}
            </p>

            {!logoutFailed && <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3.5 sm:px-4">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/10 text-[11px] text-emerald-300"><FiCheck /></span>
              <div><p className="text-xs font-medium text-slate-200">One quick secure refresh</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Your session renews only after you choose Continue Session.</p></div>
            </div>}

            {promptError && <div role="alert" aria-live="polite" className="mt-4 rounded-2xl border border-amber-300/15 bg-amber-300/[0.055] px-4 py-3 text-xs leading-5 text-amber-100">{promptError}</div>}

            <div className="mt-6 grid gap-2.5">
              {logoutFailed
                ? <button type="button" disabled={busy} onClick={() => void (logoutAllFailed ? logoutAll() : logout())} className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(79,70,229,.25)] transition hover:bg-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 disabled:cursor-wait disabled:opacity-60"><FiRefreshCw className={busy ? "animate-spin" : "transition-transform group-hover:rotate-45"} />{busy ? "Retrying…" : logoutAllFailed ? "Retry all-device sign out" : "Retry sign out"}</button>
                : <button type="button" disabled={busy} onClick={() => void continueCurrentSession()} className="group inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 text-sm font-semibold text-white shadow-[0_10px_32px_rgba(79,70,229,.3)] transition hover:from-indigo-400 hover:to-violet-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 disabled:cursor-wait disabled:opacity-60">
                  <FiRefreshCw className={busy ? "animate-spin" : ""} />
                  <span>{busy ? "Reconnecting…" : "Continue Session"}</span>
                  {!busy && <FiArrowRight className="ml-auto text-base transition-transform group-hover:translate-x-0.5" />}
                </button>}
              {!logoutFailed && <button type="button" disabled={busy} onClick={() => void logout()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-sm font-medium text-slate-300 transition hover:border-rose-300/20 hover:bg-rose-500/[0.055] hover:text-rose-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 disabled:cursor-wait disabled:opacity-50"><FiLogOut className="text-sm" />Sign out</button>}
            </div>

            {!logoutFailed && <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] leading-5 text-slate-600"><FiClock className="shrink-0" />No session renewal happens until you continue.</p>}
          </div>
        </motion.section>
      </motion.div>}
    </AnimatePresence>
  </>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
