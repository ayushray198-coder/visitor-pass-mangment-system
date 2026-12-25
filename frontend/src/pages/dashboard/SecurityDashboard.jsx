import { FiArrowUpRight, FiClipboard, FiLogIn, FiLogOut, FiShield } from "react-icons/fi";
import { ActivityList, DashboardHeading, DashboardSection, MetricChart, QuickLink, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useCheckLogs } from "../../hooks/checkLogs/useCheckLogs.js";

export default function SecurityDashboard() {
  const logsQuery = useCheckLogs({ page: 1, limit: 6 });
  const logs = logsQuery.data?.data || [];
  const summary = { total: 0, inside: 0, completed: 0, ...logsQuery.data?.summary };
  const loading = logsQuery.isLoading;
  const error = logsQuery.error?.response?.data?.message || (logsQuery.isError ? "Access activity could not be loaded." : "");

  const inside = summary.inside;
  const checkedOut = summary.completed;

  return <div className="space-y-6">
    <DashboardHeading eyebrow="SECURITY OPERATIONS" title="Access control, at a glance." description="Scan visitor passes at entry or exit, then review recorded activity when you need it." />
    <section className="ui-card relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-900/40 via-slate-900/90 to-indigo-950/30 p-6 sm:p-8">
      <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-indigo-500/[0.08] blur-3xl" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-500/10 text-xl text-indigo-300"><FiShield /></span><div><span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/15 bg-indigo-300/[0.06] px-3 py-1 text-xs font-medium text-indigo-200"><span className="h-1.5 w-1.5 rounded-full bg-indigo-300" /> Scanner station ready</span><h2 className="mt-3 text-xl font-semibold text-white">Keep the entry line moving.</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-400">Open a scanner to validate a pass and record a visitor’s movement.</p></div></div>
        <div className="flex items-center gap-2 text-xs text-slate-500"><span className="hidden h-px w-8 bg-white/10 sm:block" /> Secure access workflow <FiArrowUpRight /></div>
      </div>
    </section>
    {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard title="Access records" value={loading ? "—" : summary.total.toLocaleString()} icon={<FiClipboard />} note="All recorded check-ins" />
      <StatCard title="Currently inside" value={loading ? "—" : inside.toLocaleString()} icon={<FiLogIn />} note="Check-in recorded, no check-out yet" />
      <StatCard title="Checked out" value={loading ? "—" : checkedOut.toLocaleString()} icon={<FiLogOut />} note="Visits with a completed check-out" />
    </div>
    <MetricChart title="Access activity" description="Current visitor presence based on recorded check-in and check-out logs" data={[
      { name: "Currently inside", value: inside },
      { name: "Checked out", value: checkedOut },
    ]} emptyMessage={loading ? "Loading access logs…" : "No access records have been recorded yet."} />
    <div className="grid gap-4 lg:grid-cols-2">
      <QuickLink to="/dashboard/check-in" icon={<FiLogIn />} title="Visitor check-in" description="Scan and verify a pass at the entrance" label="Open scanner" />
      <QuickLink to="/dashboard/check-out" icon={<FiLogOut />} title="Visitor check-out" description="Record a visitor’s departure" label="Open scanner" />
    </div>
    <DashboardSection eyebrow="AUDIT TRAIL" title="Recent access activity" description="The latest check-in and check-out records." action={<QuickLink to="/dashboard/check-logs" icon={<FiClipboard />} title="Check logs" description="Browse access history" />}>
      {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <ActivityList items={[...logs].sort((a, b) => new Date(b.checkInTime || b.createdAt) - new Date(a.checkInTime || a.createdAt)).slice(0, 6).map((log) => ({
        id: log._id,
        title: log.visitorId?.name || "Visitor",
        description: log.checkOutTime ? "Checked out" : "Currently inside",
        status: log.checkOutTime ? "checked out" : "inside",
        date: new Date(log.checkOutTime || log.checkInTime || log.createdAt).toLocaleString(),
      }))} emptyTitle="No access activity yet" emptyDescription="Scanned visitor passes will be listed here." />}
    </DashboardSection>
  </div>;
}
