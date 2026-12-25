import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiCalendar, FiCheck, FiChevronLeft, FiChevronRight, FiClock, FiRefreshCw, FiSearch, FiUsers, FiX } from "react-icons/fi";
import { DashboardHeading, DashboardSection, MetricChart, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useAppointments } from "../../hooks/appointments/useAppointments.js";
import { useCancelAppointment } from "../../hooks/appointments/useCancelAppointment.js";
import { useEditAppointment } from "../../hooks/appointments/useEditAppointment.js";
import { useReviewAppointment } from "../../hooks/appointments/useReviewAppointment.js";
import { useGeneratePass } from "../../hooks/passes/useGeneratePass.js";
import { useAuth } from "../../context/AuthContext.jsx";

const emptySummary = { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 };
const toDateTimeLocal = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

export default function Appointments() {
  const [search, setSearch] = useState("");
  const [committedSearch, setCommittedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ purpose: "", visitDate: "" });
  const [minVisitDate, setMinVisitDate] = useState("");
  const { user } = useAuth();
  const canReview = user?.role === "admin" || user?.role === "employee";
  const appointmentsQuery = useAppointments({ page, limit: 10, search: committedSearch, status });
  const appointments = appointmentsQuery.data?.data || [];
  const summary = { ...emptySummary, ...appointmentsQuery.data?.summary };
  const pagination = appointmentsQuery.data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const loading = appointmentsQuery.isLoading;
  const error = appointmentsQuery.error?.response?.data?.message || (appointmentsQuery.isError ? "Appointments could not be loaded." : "");
  const fetchAppointments = appointmentsQuery.refetch;
  const reviewMutation = useReviewAppointment();
  const generatePassMutation = useGeneratePass();
  const cancelMutation = useCancelAppointment();
  const editMutation = useEditAppointment();

  useEffect(() => {
    const timer = setTimeout(() => { setCommittedSearch(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const updateStatus = async (appointmentId, nextStatus) => {
    setBusyId(appointmentId);
    try {
      const data = await reviewMutation.mutateAsync({ id: appointmentId, status: nextStatus });
      if (nextStatus === "approved") {
        try {
          await generatePassMutation.mutateAsync(appointmentId);
          toast.success("Appointment approved and visitor pass generated");
        } catch (passError) {
          toast.error(passError.response?.data?.message || "Appointment approved, but pass generation needs a retry");
        }
      } else toast.success(data.message || "Appointment rejected");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Appointment could not be updated");
    } finally {
      setBusyId("");
    }
  };

  const cancelAppointment = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget._id);
    try {
      const data = await cancelMutation.mutateAsync(cancelTarget._id);
      toast.success(data.message || "Appointment cancelled");
      setCancelTarget(null);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Appointment could not be cancelled");
    } finally { setBusyId(""); }
  };

  const saveAppointment = async (event) => {
    event.preventDefault();
    if (!editTarget) return;
    setBusyId(editTarget._id);
    try {
      const data = await editMutation.mutateAsync({ id: editTarget._id, body: editForm });
      toast.success(data.message || "Appointment request updated");
      setEditTarget(null);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Appointment could not be updated");
    } finally { setBusyId(""); }
  };

  const chartData = [
    { name: "Pending", value: summary.pending },
    { name: "Approved", value: summary.approved },
    { name: "Rejected", value: summary.rejected },
    { name: "Cancelled", value: summary.cancelled },
  ];

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISIT SCHEDULING" title="Appointments" description="Review upcoming visits, keep request status clear, and issue passes when requests are approved." action={user?.role === "visitor" && <Link to="/dashboard/create-appointment" className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"><FiCalendar /> Request a visit</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="All requests" value={summary.total.toLocaleString()} icon={<FiCalendar />} note="Appointments on record" /><StatCard title="Awaiting review" value={summary.pending.toLocaleString()} icon={<FiClock />} accent="amber" note="Need an approval decision" /><StatCard title="Approved" value={summary.approved.toLocaleString()} icon={<FiCheck />} accent="emerald" note="Passes can be issued" /><StatCard title="Rejected" value={summary.rejected.toLocaleString()} icon={<FiX />} accent="cyan" note="Closed requests" /></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
      <MetricChart title="Request pipeline" description="Appointment requests grouped by their current decision" data={chartData} emptyMessage={loading ? "Loading appointment statusâ€¦" : "No appointment requests yet."} />
      <div className="rounded-3xl border border-indigo-500/15 bg-gradient-to-br from-indigo-900/30 via-slate-900/80 to-indigo-950/20 p-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-300"><FiUsers /></span><p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">Review flow</p><h2 className="mt-2 text-xl font-semibold text-white">Keep the next visit moving.</h2><p className="mt-2 text-sm leading-6 text-slate-400">Approving a request also creates the visitor pass. The visitor can then use it at check-in.</p>{canReview && <p className="mt-5 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3 text-xs text-slate-400">{summary.pending ? `${summary.pending} request${summary.pending === 1 ? " is" : "s are"} waiting for review.` : "No pending requests at the moment."}</p>}</div>
    </div>

    <DashboardSection eyebrow="REQUEST QUEUE" title="Visit requests" description={`${pagination.total.toLocaleString()} request${pagination.total === 1 ? "" : "s"} match these filters.`} action={<button type="button" onClick={fetchAppointments} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/[0.05] disabled:opacity-50"><FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh</button>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_190px]"><label className="relative"><span className="sr-only">Search appointments</span><FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search visitor or purpose" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></label><label><span className="sr-only">Filter appointment status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-slate-300 outline-none focus:border-indigo-500/50"><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></select></label></div>
      {error ? <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">{error}<button type="button" onClick={fetchAppointments} className="ml-3 text-indigo-300 underline">Retry</button></div> : loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-white/[0.04]" />)}</div> : appointments.length === 0 ? <div className="rounded-2xl border border-dashed border-white/[0.1] py-12 text-center"><p className="text-sm font-medium text-slate-300">No requests found</p><p className="mt-1 text-xs text-slate-500">Try another filter or check back later.</p></div> : <div className="space-y-3">{appointments.map((appointment) => {
        const date = new Date(appointment.visitDate);
        const isPast = date < new Date();
        const busy = busyId === appointment._id;
        return <article key={appointment._id} className="rounded-2xl border border-white/[0.07] bg-slate-950/30 p-4 transition hover:border-indigo-400/15 sm:p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-center"><div className="flex min-w-0 flex-1 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-500/10 text-indigo-300"><FiCalendar /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-100">{user?.role === "visitor" ? appointment.organizationId?.name || "Organization visit" : appointment.visitor?.name || "Visitor appointment"}</h3><span className={`rounded-full border px-2.5 py-1 text-[10px] capitalize ${appointment.status === "approved" ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : appointment.status === "rejected" || appointment.status === "cancelled" ? "border-rose-400/15 bg-rose-400/[0.06] text-rose-300" : "border-amber-400/15 bg-amber-400/[0.06] text-amber-300"}`}>{appointment.status}</span>{isPast && appointment.status === "pending" && <span className="text-[10px] text-rose-300">Past visit date</span>}</div><p className="mt-1 truncate text-xs text-slate-500">{user?.role === "visitor" ? appointment.organizationId?.address || "Visit request" : appointment.visitor?.email || ""}</p><p className="mt-3 text-sm text-slate-300">{appointment.purpose}</p></div></div><div className="shrink-0 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 lg:min-w-[160px]"><p className="text-[10px] uppercase tracking-wider text-slate-600">Visit date</p><p className="mt-1 text-xs font-medium text-slate-300">{date.toLocaleDateString(undefined, { dateStyle: "medium" })}</p><p className="mt-1 text-[10px] text-slate-500">{date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p></div>{user?.role === "visitor" && appointment.status === "pending" && <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => { setEditTarget(appointment); setEditForm({ purpose: appointment.purpose, visitDate: toDateTimeLocal(appointment.visitDate) }); setMinVisitDate(toDateTimeLocal(new Date().getTime() + 60000)); }} className="h-9 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/[0.05] disabled:opacity-50">Edit</button><button type="button" disabled={busy} onClick={() => setCancelTarget(appointment)} className="h-9 rounded-lg border border-rose-400/15 px-3 text-xs font-medium text-rose-300 hover:bg-rose-500/[0.08] disabled:opacity-50">Cancel</button></div>}{canReview && appointment.status === "pending" && <div className="flex shrink-0 gap-2"><button type="button" disabled={busy} onClick={() => updateStatus(appointment._id, "approved")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"><FiCheck />{busy ? "Saving…" : "Approve"}</button><button type="button" disabled={busy} onClick={() => updateStatus(appointment._id, "rejected")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-400/15 px-3 text-xs font-medium text-rose-300 transition hover:bg-rose-500/[0.08] disabled:opacity-50"><FiX /> Reject</button></div>}</div></article>;
      })}</div>}
      {!loading && !error && <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing {pagination.total ? (page - 1) * pagination.limit + 1 : 0}â€“{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}</p><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronLeft /></button><span className="min-w-20 text-center text-xs text-slate-400">Page {page} of {Math.max(1, pagination.totalPages)}</span><button type="button" aria-label="Next page" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronRight /></button></div></div>}
    </DashboardSection>
    {cancelTarget && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setCancelTarget(null); }}><section role="dialog" aria-modal="true" aria-labelledby="cancel-appointment-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"><h2 id="cancel-appointment-title" className="text-lg font-semibold text-white">Cancel this request?</h2><p className="mt-2 text-sm leading-6 text-slate-400">This pending appointment will be marked cancelled. You can submit a new request later.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={!!busyId} onClick={() => setCancelTarget(null)} className="h-10 rounded-lg border border-white/10 px-4 text-sm text-slate-300">Keep request</button><button type="button" disabled={!!busyId} onClick={cancelAppointment} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{busyId ? "Cancelling…" : "Cancel appointment"}</button></div></section></div>}
    {editTarget && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm"><form onSubmit={saveAppointment} role="dialog" aria-modal="true" aria-labelledby="edit-appointment-title" className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"><div><h2 id="edit-appointment-title" className="text-lg font-semibold text-white">Edit visit request</h2><p className="mt-1 text-xs text-slate-400">Only pending requests can be changed.</p></div><label className="block text-xs text-slate-300">Purpose<textarea required maxLength={500} rows={3} value={editForm.purpose} onChange={(event) => setEditForm((current) => ({ ...current, purpose: event.target.value }))} className="mt-2 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 p-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label><label className="block text-xs text-slate-300">Visit date and time<input required type="datetime-local" min={minVisitDate} value={editForm.visitDate} onChange={(event) => setEditForm((current) => ({ ...current, visitDate: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label><div className="flex justify-end gap-2"><button type="button" disabled={!!busyId} onClick={() => setEditTarget(null)} className="h-10 rounded-lg border border-white/10 px-4 text-sm text-slate-300">Close</button><button type="submit" disabled={!!busyId} className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{busyId ? "Saving…" : "Save request"}</button></div></form></div>}
  </div>;
}
