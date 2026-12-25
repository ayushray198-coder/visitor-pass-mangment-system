import toast from "react-hot-toast";
import { FiMonitor, FiRefreshCw, FiShield, FiSmartphone, FiX } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext.jsx";
import { useRevokeSession, useSessions } from "../../hooks/auth/useSessions.js";

export default function SessionManager() {
  const auth = useAuth();
  const sessionsQuery = useSessions();
  const revokeMutation = useRevokeSession();
  const sessions = sessionsQuery.data?.data || [];

  const revoke = async (session) => {
    if (session.isCurrent) {
      await auth.logout();
      return;
    }
    try {
      await revokeMutation.mutateAsync(session.sessionId);
      toast.success("That device has been signed out.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Session could not be revoked.");
    }
  };

  return <section className="rounded-2xl border border-white/[0.07] bg-[#0e121d] p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-300">SECURITY</p><h3 className="mt-1 text-base font-semibold text-white">Active sessions</h3><p className="mt-1 text-xs text-slate-500">Review devices that can access your account.</p></div>
      <button type="button" disabled={auth.isLoggingOut} onClick={() => { if (window.confirm("Sign out every device, including this one?")) void auth.logoutAll(); }} className="rounded-xl border border-rose-300/15 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-400/[0.08] disabled:opacity-50">Log out all devices</button>
    </div>
    {sessionsQuery.isLoading ? <div className="mt-5 h-16 animate-pulse rounded-xl bg-white/[0.04]" />
      : sessionsQuery.isError ? <div role="alert" className="mt-5 rounded-xl border border-rose-400/15 bg-rose-400/[0.05] p-3 text-xs text-rose-200">Sessions could not be loaded. <button type="button" onClick={() => sessionsQuery.refetch()} className="underline">Retry</button></div>
        : <div className="mt-5 space-y-2">{sessions.map((session) => <div key={session.sessionId} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-500/10 text-indigo-300">{/Android|iPhone|Mobile/i.test(session.userAgent || "") ? <FiSmartphone /> : <FiMonitor />}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-200">{session.deviceLabel || "Browser"}{session.isCurrent && <span className="ml-2 text-[10px] text-emerald-300">This device</span>}</p><p className="mt-1 text-[10px] text-slate-500">Last active {new Date(session.lastActivityAt || session.lastUsedAt).toLocaleString()}</p></div>
          <button type="button" aria-label={`Revoke ${session.deviceLabel || "device"} session`} disabled={revokeMutation.isPending} onClick={() => void revoke(session)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-400/[0.08] hover:text-rose-200 disabled:opacity-40">{revokeMutation.isPending ? <FiRefreshCw className="animate-spin" /> : session.isCurrent ? <FiShield /> : <FiX />}</button>
        </div>)}{!sessions.length && <p className="rounded-xl border border-white/[0.05] p-4 text-xs text-slate-500">No active sessions were found.</p>}</div>}
  </section>;
}
