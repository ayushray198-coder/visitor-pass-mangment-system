import {
  Navigate,
  Outlet
} from "react-router-dom";
import { useSelector } from "react-redux";
import { selectAuth } from "../store/slices/authSlice.js";
import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = () => {

  const { user, authStatus, isInitializing } = useSelector(selectAuth);
  const { loading } = useAuth();

  if (loading || isInitializing) return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-400" role="status">Checking your secure session…</div>;

  const paused = ["recovery_required", "refreshing", "logging_out"].includes(authStatus);

  if (!paused && (authStatus !== "authenticated" || !user)) {

    return (
      <Navigate
        to="/login"
        replace
      />
    );

  }

  return <div aria-hidden={paused ? "true" : undefined} className={paused ? "invisible pointer-events-none select-none" : undefined}><Outlet /></div>;

};

export default ProtectedRoute;
