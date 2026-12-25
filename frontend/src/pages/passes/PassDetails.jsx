import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiBriefcase, FiCalendar, FiCheckCircle, FiClock, FiDownload, FiHash, FiInfo, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { DashboardHeading, DashboardSection } from "../../components/dashboard/DashboardUI.jsx";
import { usePass } from "../../hooks/passes/usePass.js";
import { useRevokePass } from "../../hooks/passes/useRevokePass.js";
import { useAuth } from "../../context/AuthContext.jsx";

const statusStyles = {
  active: "border-emerald-400/20 bg-emerald-500/[0.07] text-emerald-300",
  used: "border-indigo-400/20 bg-indigo-500/[0.07] text-indigo-300",
  expired: "border-slate-400/15 bg-slate-500/[0.06] text-slate-400",
  revoked: "border-rose-400/20 bg-rose-500/[0.07] text-rose-300",
};

export default function PassDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const passQuery = usePass(id);
  const pass = passQuery.data?.data;
  const loading = passQuery.isLoading;
  const error = passQuery.error?.response?.data?.message || (passQuery.isError ? "Pass details could not be loaded." : "");
  const revokeMutation = useRevokePass(id);
  const revoking = revokeMutation.isPending;

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(pass.passCode); toast.success("Pass code copied"); }
    catch { toast.error("Could not copy pass code"); }
  };

  const revoke = async () => {
    try {
      const data = await revokeMutation.mutateAsync();
      setConfirmRevoke(false);
      toast.success(data.message || "Pass revoked");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Pass could not be revoked");
    }
  };

  if (loading) return <div className="space-y-4" role="status"><div className="h-20 animate-pulse rounded-3xl bg-white/[0.04]" /><div className="h-80 animate-pulse rounded-3xl bg-white/[0.04]" /></div>;
  if (error || !pass) return <div className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-7"><p className="text-sm text-rose-200">{error || "Pass not found."}</p><Link to="/dashboard/passes" className="mt-4 inline-flex items-center gap-2 text-sm text-indigo-300"><FiArrowLeft /> Back to passes</Link></div>;

  const status = pass.status || "active";
  const validTill = new Date(pass.validTill || pass.appointmentId?.visitDate);

  return <div className="space-y-6">
    <DashboardHeading eyebrow="DIGITAL ACCESS PASS" title="Pass details" description="Keep this QR code ready for the security check at your visit." action={<Link to="/dashboard/passes" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-300 hover:bg-white/[0.04]"><FiArrowLeft /> All passes</Link>} />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.62fr)]">
      <DashboardSection eyebrow="PASS HOLDER" title={pass.visitorId?.name || "Visitor"} description={pass.organizationId?.name || "Organization visit"}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiMail /> Email</p><p className="mt-2 break-all text-sm text-slate-200">{pass.visitorId?.email || "Not available"}</p></div>
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiPhone /> Phone</p><p className="mt-2 text-sm text-slate-200">{pass.visitorId?.phone || "Not available"}</p></div>
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiCalendar /> Visit time</p><p className="mt-2 text-sm text-slate-200">{Number.isNaN(validTill.getTime()) ? "Not available" : validTill.toLocaleString()}</p></div>
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiBriefcase /> Organization</p><p className="mt-2 text-sm text-slate-200">{pass.organizationId?.name || "Organization"}</p></div>
        </div>
        {(pass.organizationId?.address || pass.organizationId?.visitorInstructions) && <div className="mt-4 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.035] p-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200">Before you arrive</p>{pass.organizationId?.address && <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-300"><FiMapPin className="mt-1 shrink-0 text-cyan-300" />{pass.organizationId.address}</p>}{pass.organizationId?.visitorInstructions && <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-slate-400"><FiInfo className="mt-0.5 shrink-0 text-indigo-300" />{pass.organizationId.visitorInstructions}</p>}</div>}
        <div className="mt-4 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.04] p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-indigo-300"><FiHash /> Pass code</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><code className="break-all text-lg font-semibold tracking-[0.15em] text-white">{pass.passCode}</code><button type="button" onClick={copyCode} className="rounded-lg border border-indigo-400/20 px-3 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/10">Copy code</button></div></div>
        <div className="mt-4 rounded-2xl border border-white/[0.06] p-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Visit purpose</p><p className="mt-2 text-sm leading-6 text-slate-300">{pass.appointmentId?.purpose || "No purpose was provided."}</p></div>
      </DashboardSection>

      <div className="space-y-5">
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"><div className="min-w-0"><p className="text-xs font-semibold text-slate-200">Access QR</p><p className="mt-1 max-w-32 text-[10px] leading-4 text-slate-500">Show this at the security desk.</p>{pass.qrCode && <a href={pass.qrCode} download={`visitflow-pass-${pass.passCode}.png`} className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-[10px] font-semibold text-slate-200 hover:bg-white/[0.04]"><FiDownload /> Download</a>}</div><div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-lg shadow-black/20">{pass.qrCode ? <img src={pass.qrCode} alt={`QR code for pass ${pass.passCode}`} className="h-full w-full object-contain" /> : <span className="text-center text-[9px] text-slate-500">QR unavailable</span>}</div></section>
        <section className={`rounded-3xl border p-5 ${statusStyles[status] || statusStyles.expired}`}><div className="flex items-center gap-2 text-sm font-semibold capitalize">{status === "active" ? <FiCheckCircle /> : <FiClock />}{status} pass</div><p className="mt-2 text-xs leading-5 text-slate-400">{status === "active" ? "This pass can be presented for check-in before its valid-until time." : status === "used" ? "This pass has already been checked in." : status === "revoked" ? "An organization staff member revoked this pass. It cannot be used for entry." : "This pass is no longer valid for entry."}</p>{status === "active" && ["admin", "employee"].includes(user?.role) && <button type="button" onClick={() => setConfirmRevoke(true)} className="mt-4 h-9 rounded-lg border border-rose-400/20 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/[0.08]">Revoke pass</button>}</section>
        <DashboardSection eyebrow="VISIT FLOW" title="What to expect"><ol className="space-y-3 text-xs leading-5 text-slate-400"><li className="flex gap-2"><span className="text-indigo-300">1.</span> Show the QR code or pass code at the security desk.</li><li className="flex gap-2"><span className="text-indigo-300">2.</span> Security verifies the pass and records check-in.</li><li className="flex gap-2"><span className="text-indigo-300">3.</span> Check-out is recorded when your visit is complete.</li></ol></DashboardSection>
      </div>
    </div>
    {confirmRevoke && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !revoking) setConfirmRevoke(false); }}><section role="dialog" aria-modal="true" aria-labelledby="revoke-pass-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"><h2 id="revoke-pass-title" className="text-lg font-semibold text-white">Revoke this pass?</h2><p className="mt-2 text-sm leading-6 text-slate-400">The visitor’s QR and pass code will stop working immediately. This action can’t be undone.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={revoking} onClick={() => setConfirmRevoke(false)} className="h-10 rounded-lg border border-white/10 px-4 text-sm text-slate-300">Keep pass</button><button type="button" disabled={revoking} onClick={revoke} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{revoking ? "Revoking…" : "Revoke pass"}</button></div></section></div>}
  </div>;
}
