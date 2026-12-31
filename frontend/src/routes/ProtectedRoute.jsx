import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectAuth } from "../store/slices/authSlice.js";
import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = () => {
  const auth = useSelector(selectAuth);
  const { checkSessionStatus, setProtectedRouteActive } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);
  const [checkError, setCheckError] = useState("");
  const previousLocation = useRef(`${location.pathname}${location.search}`);

  const verifySession = useCallback(async (options = {}) => {
    try {
      return await checkSessionStatus(options);
    } catch (error) {
      setCheckError(error.response?.data?.message || "Your session could not be checked. Retry when your connection is available.");
      throw error;
    } finally {
      setIsChecking(false);
    }
  }, [checkSessionStatus]);
  const retrySession = useCallback((options = {}) => {
    setCheckError("");
    setIsChecking(true);
    return verifySession(options);
  }, [verifySession]);

  useEffect(() => {
    setProtectedRouteActive(true);
    const retryWhenOnline = () => { void retrySession({ showRecoveryOnUnavailable: true }).catch(() => {}); };
    window.addEventListener("online", retryWhenOnline);
    const initialCheck = window.setTimeout(() => { void verifySession().catch(() => {}); }, 0);
    return () => {
      window.clearTimeout(initialCheck);
      window.removeEventListener("online", retryWhenOnline);
      setProtectedRouteActive(false);
    };
  }, [retrySession, setProtectedRouteActive, verifySession]);

  useEffect(() => {
    const currentLocation = `${location.pathname}${location.search}`;
    const navigated = previousLocation.current !== currentLocation;
    previousLocation.current = currentLocation;
    if (navigated && auth.authStatus === "authenticated") {
      void verifySession({ showRecoveryOnUnavailable: true }).catch(() => {});
    }
  }, [auth.authStatus, location.pathname, location.search, verifySession]);

  useEffect(() => {
    if (auth.authStatus !== "authenticated") return undefined;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      void verifySession({ showRecoveryOnUnavailable: true }).catch(() => {});
    };
    const expiry = auth.accessTokenExpiresAt ? Date.parse(auth.accessTokenExpiresAt) : 0;
    const expiryTimer = expiry > 0 ? window.setTimeout(check, Math.max(0, expiry - Date.now())) : null;
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    // HttpOnly cookies have no deletion event; check infrequently while the
    // protected page is visible so a deleted access cookie is still detected.
    const interval = window.setInterval(check, 60_000);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(interval);
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
    };
  }, [auth.accessTokenExpiresAt, auth.authStatus, verifySession]);

  if (auth.authStatus === "initializing") {
    if (checkError && !isChecking) {
      return <main className="grid min-h-[50vh] place-items-center px-5 text-center">
        <div role="alert" className="max-w-md rounded-2xl border border-white/10 bg-slate-900/80 p-6">
          <p className="text-sm text-slate-300">{checkError}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" onClick={() => { void retrySession().catch(() => {}); }} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Retry</button>
            <button type="button" onClick={() => navigate("/login", { replace: true, state: { from: location } })} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300">Login</button>
          </div>
        </div>
      </main>;
    }
    return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-400" role="status">Checking your secure session…</div>;
  }

  const paused = ["session_expired", "refreshing", "logging_out"].includes(auth.authStatus);
  if (!paused && (auth.authStatus !== "authenticated" || !auth.user)) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <div aria-hidden={paused ? "true" : undefined} className={paused ? "invisible pointer-events-none select-none" : undefined}><Outlet /></div>;
};

export default ProtectedRoute;
