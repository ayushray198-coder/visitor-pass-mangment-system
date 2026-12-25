import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiCalendar, FiChevronLeft, FiChevronRight, FiRefreshCw, FiSearch, FiUserPlus, FiUsers } from "react-icons/fi";
import { DashboardHeading, DashboardSection, MetricChart, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useVisitors } from "../../hooks/visitors/useVisitors.js";

const emptySummary = { total: 0, pending: 0, checkedIn: 0, checkedOut: 0 };

export default function Visitors() {
  const [search, setSearch] = useState("");
  const [committedSearch, setCommittedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => { setCommittedSearch(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const visitorsQuery = useVisitors({ page, limit: 10, search: committedSearch, status });
  const visitors = visitorsQuery.data?.data || [];
  const summary = { ...emptySummary, ...visitorsQuery.data?.summary };
  const pagination = visitorsQuery.data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const loading = visitorsQuery.isLoading;
  const error = visitorsQuery.error?.response?.data?.message || (visitorsQuery.isError ? "Visitor records could not be loaded." : "");
  const fetchVisitors = visitorsQuery.refetch;

  const chartData = [
    { name: "Pending", value: summary.pending },
    { name: "Checked in", value: summary.checkedIn },
    { name: "Checked out", value: summary.checkedOut },
  ];

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISITOR OPERATIONS" title="Visitor directory" description="Review visitor records, keep contact details close, and open a profile for more context." action={<Link to="/dashboard/create-visitor" className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"><FiUserPlus /> Add visitor</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="All visitors" value={summary.total.toLocaleString()} icon={<FiUsers />} note="Organization visitor records" />
      <StatCard title="Pending" value={summary.pending.toLocaleString()} icon={<FiCalendar />} note="Awaiting a visit" />
      <StatCard title="Checked in" value={summary.checkedIn.toLocaleString()} icon={<FiArrowRight />} note="Currently on site" />
      <StatCard title="Checked out" value={summary.checkedOut.toLocaleString()} icon={<FiUsers />} note="Visit completed" />
    </div>
    <MetricChart title="Visitor status overview" description="Current visitor record statuses in your organization" data={chartData} emptyMessage={loading ? "Loading visitor activity…" : "No visitor records yet. Add the first visitor to get started."} />

    <DashboardSection eyebrow="DIRECTORY" title="All visitor records" description="Search by visitor, email, phone, or visit purpose." action={<button type="button" onClick={fetchVisitors} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"><FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh</button>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_190px]">
        <label className="relative"><span className="sr-only">Search visitors</span><FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search visitors…" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
        <label><span className="sr-only">Filter visitor status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-slate-300 outline-none focus:border-indigo-500/50"><option value="all">All statuses</option><option value="pending">Pending</option><option value="checked-in">Checked in</option><option value="checked-out">Checked out</option></select></label>
      </div>
      {error ? <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">{error}<button type="button" onClick={fetchVisitors} className="ml-3 text-indigo-300 underline">Retry</button></div> : loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />)}</div> : visitors.length === 0 ? <div className="rounded-2xl border border-dashed border-white/[0.1] py-12 text-center"><p className="text-sm font-medium text-slate-300">No visitors match these filters</p><p className="mt-1 text-xs text-slate-500">Try a different search or add a visitor.</p></div> : <>
        <div className="overflow-x-auto rounded-2xl border border-white/[0.06]"><table className="w-full min-w-[680px] text-left"><thead className="bg-white/[0.025] text-[10px] uppercase tracking-[0.14em] text-slate-500"><tr><th className="px-4 py-3">Visitor</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Purpose</th><th className="px-4 py-3">Added</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Details</th></tr></thead><tbody className="divide-y divide-white/[0.05]">{visitors.map((visitor) => <tr key={visitor._id} className="transition hover:bg-white/[0.025]"><td className="px-4 py-3"><span className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500/10 text-xs font-semibold text-indigo-200">{(visitor.name || "V").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><span className="text-sm font-medium text-slate-200">{visitor.name}</span></span></td><td className="px-4 py-3"><span className="block text-xs text-slate-300">{visitor.email}</span><span className="mt-1 block text-[10px] text-slate-500">{visitor.phone || "No phone"}</span></td><td className="max-w-[200px] truncate px-4 py-3 text-xs text-slate-400">{visitor.purpose}</td><td className="px-4 py-3 text-xs text-slate-500">{new Date(visitor.createdAt).toLocaleDateString()}</td><td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-1 text-[10px] capitalize ${visitor.status === "checked-in" ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : visitor.status === "checked-out" ? "border-slate-400/15 bg-slate-400/[0.06] text-slate-400" : "border-amber-400/15 bg-amber-400/[0.06] text-amber-300"}`}>{visitor.status || "pending"}</span></td><td className="px-4 py-3 text-right"><Link to={`/dashboard/visitors/${visitor._id}`} className="rounded-lg border border-indigo-400/15 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/[0.08]">View</Link></td></tr>)}</tbody></table></div>
        <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing {pagination.total ? (page - 1) * pagination.limit + 1 : 0}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}</p><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronLeft /></button><span className="min-w-20 text-center text-xs text-slate-400">Page {page} of {Math.max(1, pagination.totalPages)}</span><button type="button" aria-label="Next page" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => current + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 disabled:opacity-30"><FiChevronRight /></button></div></div>
      </>}
    </DashboardSection>
  </div>;
}
