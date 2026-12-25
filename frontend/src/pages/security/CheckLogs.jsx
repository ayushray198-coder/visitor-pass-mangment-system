import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiActivity, FiCheck, FiChevronLeft, FiChevronRight, FiClock, FiDownload, FiLogIn, FiLogOut, FiRefreshCw, FiSearch, FiShield } from "react-icons/fi";
import { DashboardHeading, DashboardSection, MetricChart, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useCheckLogs } from "../../hooks/checkLogs/useCheckLogs.js";

const emptySummary = { total: 0, inside: 0, completed: 0, averageDurationMinutes: 0 };

function durationLabel(minutes) {
  if (!minutes || minutes < 1) return "—";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function csvEscape(value) {
  const safeValue = /^[=+\-@]/.test(String(value)) ? `'${value}` : value;
  return `"${String(safeValue ?? "").replaceAll('"', '""')}"`;
}

export default function CheckLogs() {
  const [search, setSearch] = useState("");
  const [committedSearch, setCommittedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => { setCommittedSearch(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const logsQuery = useCheckLogs({ page, limit: 10, search: committedSearch, status });
  const logs = logsQuery.data?.data || [];
  const summary = { ...emptySummary, ...logsQuery.data?.summary };
  const pagination = logsQuery.data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const loading = logsQuery.isLoading;
  const error = logsQuery.error?.response?.data?.message || (logsQuery.isError ? "Check logs could not be loaded." : "");
  const fetchLogs = logsQuery.refetch;

  const exportCurrentPage = () => {
    const columns = ["Visitor", "Email", "Pass code", "Check-in", "Check-out", "Duration", "Status"];
    const rows = logs.map((log) => {
      const start = new Date(log.checkInTime);
      const end = log.checkOutTime ? new Date(log.checkOutTime) : null;
      return [log.visitorId?.name || "Visitor", log.visitorId?.email || "", log.passId?.passCode || "", log.checkInTime ? start.toISOString() : "", log.checkOutTime ? end.toISOString() : "", end ? durationLabel((end - start) / 60000) : "", log.checkOutTime ? "Completed" : "Inside"];
    });
    const csv = [columns, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `visitflow-check-logs-page-${page}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const chartData = [
    { name: "Currently inside", value: summary.inside },
    { name: "Completed", value: summary.completed },
  ];

  return <div className="space-y-6">
    <DashboardHeading eyebrow="SECURITY AUDIT" title="Check logs" description="A traceable record of visitor entry and exit, with search and CSV export for the current page." action={<button type="button" disabled={loading || !logs.length} onClick={exportCurrentPage} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-slate-300 transition hover:border-indigo-400/20 hover:bg-indigo-500/[0.05] disabled:opacity-40"><FiDownload /> Export page</button>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="Total records" value={summary.total.toLocaleString()} icon={<FiActivity />} note="All recorded check-ins" /><StatCard title="Inside now" value={summary.inside.toLocaleString()} icon={<FiLogIn />} note="No check-out recorded yet" /><StatCard title="Completed visits" value={summary.completed.toLocaleString()} icon={<FiCheck />} note="Check-in and check-out both recorded" /><StatCard title="Average visit" value={durationLabel(summary.averageDurationMinutes)} icon={<FiClock />} note="Across completed visits" /></div>
    <MetricChart title="Visitor presence" description="Live presence based on check-out state in access logs" data={chartData} emptyMessage={loading ? "Loading access activity…" : "No access records have been recorded yet."} />

    <DashboardSection eyebrow="AUDIT TRAIL" title="Access history" description={`${pagination.total.toLocaleString()} record${pagination.total === 1 ? "" : "s"} match the current filters.`} action={<button type="button" onClick={fetchLogs} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/[0.05] disabled:opacity-50"><FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh</button>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_190px]"><label className="relative"><span className="sr-only">Search check logs</span><FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search visitor or pass code" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></label><label><span className="sr-only">Filter access status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-slate-300 outline-none focus:border-indigo-500/50"><option value="all">All records</option><option value="inside">Currently inside</option><option value="completed">Completed visits</option></select></label></div>
      {error ? <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">{error}<button type="button" onClick={fetchLogs} className="ml-3 text-indigo-300 underline">Retry</button></div> : loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />)}</div> : logs.length === 0 ? <div className="rounded-2xl border border-dashed border-white/[0.1] py-12 text-center"><p className="text-sm font-medium text-slate-300">No access records found</p><p className="mt-1 text-xs text-slate-500">Scanned visitor passes will appear here.</p><Link to="/dashboard/check-in" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-indigo-300">Open check-in <FiLogIn /></Link></div> : <div className="overflow-x-auto rounded-2xl border border-white/[0.06]"><table className="w-full min-w-[780px] text-left"><thead className="bg-white/[0.025] text-[10px] uppercase tracking-[0.14em] text-slate-500"><tr><th className="px-4 py-3">Visitor</th><th className="px-4 py-3">Pass</th><th className="px-4 py-3">Check-in</th><th className="px-4 py-3">Check-out</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">State</th></tr></thead><tbody className="divide-y divide-white/[0.05]">{logs.map((log) => {
        const start = new Date(log.checkInTime);
        const end = log.checkOutTime ? new Date(log.checkOutTime) : null;
        return <tr key={log._id} className="transition hover:bg-white/[0.025]"><td className="px-4 py-3"><span className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500/10 text-indigo-300"><FiShield /></span><span><span className="block text-xs font-medium text-slate-200">{log.visitorId?.name || "Visitor"}</span><span className="mt-1 block text-[10px] text-slate-500">{log.visitorId?.email || ""}</span></span></span></td><td className="px-4 py-3 font-mono text-xs text-indigo-300">{log.passId?.passCode || "—"}</td><td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 text-xs text-slate-300"><FiLogIn className="text-indigo-300" />{Number.isNaN(start.getTime()) ? "—" : start.toLocaleString()}</span></td><td className="px-4 py-3"><span className={`inline-flex items-center gap-1.5 text-xs ${end ? "text-slate-300" : "text-amber-300"}`}>{end ? <FiLogOut /> : <FiClock />}{end ? end.toLocaleString() : "Still inside"}</span></td><td className="px-4 py-3 text-xs text-slate-400">{end ? durationLabel((end - start) / 60000) : "In progress"}</td><td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-1 text-[10px] ${end ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : "border-indigo-400/15 bg-indigo-400/[0.06] text-indigo-300"}`}>{end ? "Completed" : "Inside"}</span></td></tr>;
      })}</tbody></table></div>}
      {!loading && !error && <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing {pagination.total ? (page - 1) * pagination.limit + 1 : 0}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}</p><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronLeft /></button><span className="min-w-20 text-center text-xs text-slate-400">Page {page} of {Math.max(1, pagination.totalPages)}</span><button type="button" aria-label="Next page" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronRight /></button></div></div>}
    </DashboardSection>
  </div>;
}
