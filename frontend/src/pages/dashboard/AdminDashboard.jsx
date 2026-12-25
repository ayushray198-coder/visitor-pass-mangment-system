import { FiActivity, FiCalendar, FiClock, FiUsers } from "react-icons/fi";
import { ActivityList, DashboardHeading, DashboardSection, MetricChart, StatCard, StatusBreakdown } from "../../components/dashboard/DashboardUI.jsx";
import { useAppointments } from "../../hooks/appointments/useAppointments.js";
import { useCheckLogs } from "../../hooks/checkLogs/useCheckLogs.js";
import { useDashboardAnalytics } from "../../hooks/analytics/useDashboardAnalytics.js";

const initialAnalytics = { totalVisitors: 0, totalAppointments: 0, totalCheckIns: 0, pendingAppointments: 0 };

export default function AdminDashboard() {
  const analyticsQuery = useDashboardAnalytics();
  const appointmentsQuery = useAppointments({ page: 1, limit: 5 });
  const logsQuery = useCheckLogs({ page: 1, limit: 5 });
  const analytics = { ...initialAnalytics, ...analyticsQuery.data?.data };
  const appointments = appointmentsQuery.data?.data || [];
  const appointmentSummary = { pending: 0, approved: 0, rejected: 0, ...appointmentsQuery.data?.summary };
  const logs = logsQuery.data?.data || [];
  const loading = analyticsQuery.isLoading || appointmentsQuery.isLoading || logsQuery.isLoading;
  const error = analyticsQuery.error?.response?.data?.message || (analyticsQuery.isError ? "Dashboard analytics could not be loaded." : "");

  const stats = [
    { title: "Total visitors", value: analytics.totalVisitors, icon: <FiUsers />, accent: "violet", note: "Registered across your organization" },
    { title: "Appointments", value: analytics.totalAppointments, icon: <FiCalendar />, accent: "cyan", note: "All appointment requests" },
    { title: "Check-ins recorded", value: analytics.totalCheckIns, icon: <FiActivity />, accent: "emerald", note: "Entry and exit log records" },
    { title: "Pending requests", value: analytics.pendingAppointments, icon: <FiClock />, accent: "amber", note: "Waiting for a decision" },
  ];
  const chartData = [
    { name: "Visitors", value: analytics.totalVisitors },
    { name: "Appointments", value: analytics.totalAppointments },
    { name: "Check-in logs", value: analytics.totalCheckIns },
    { name: "Pending", value: analytics.pendingAppointments },
  ];
  const appointmentStatuses = ["Pending", "Approved", "Rejected"].map((label) => ({ label, value: appointmentSummary[label.toLowerCase()] || 0 }));
  const recentActivity = [
    ...appointments.map((appointment) => ({ id: `appointment-${appointment._id}`, title: appointment.visitor?.name || "Visitor request", description: appointment.purpose || "Appointment request", status: appointment.status, date: new Date(appointment.createdAt || appointment.visitDate).toLocaleDateString(), sortTime: new Date(appointment.createdAt || appointment.visitDate).getTime() })),
    ...logs.map((log) => ({ id: `log-${log._id}`, title: log.visitorId?.name || "Visitor access", description: log.checkOutTime ? "Visitor checked out" : "Visitor checked in", status: log.checkOutTime ? "checked out" : "inside", date: new Date(log.checkInTime || log.createdAt).toLocaleDateString(), sortTime: new Date(log.checkInTime || log.createdAt).getTime() })),
  ].sort((a, b) => b.sortTime - a.sortTime).slice(0, 5);

  return <div className="space-y-6">
    <DashboardHeading eyebrow="ADMIN CONTROL CENTER" title="Good to have you back." description="A clear view of visitor activity, appointments, and the latest access operations across your organization." />
    {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item) => <StatCard key={item.title} {...item} value={loading ? "—" : item.value.toLocaleString()} />)}</div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
      <MetricChart title="Organization snapshot" description="Compare the current recorded totals" data={chartData} />
      <div className="space-y-6">
        <div className="ui-card rounded-3xl border border-indigo-300/10 bg-gradient-to-br from-indigo-500/[0.13] via-slate-900/80 to-indigo-500/[0.06] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">Operations pulse</p>
          <p className="mt-5 text-2xl font-semibold text-white">{loading ? "Loading activity…" : analytics.pendingAppointments ? "Requests need attention" : "You’re all caught up"}</p>
          <p className="mt-2 text-sm leading-6 text-slate-400">{loading ? "Fetching your organization metrics." : analytics.pendingAppointments ? `${analytics.pendingAppointments} appointment request${analytics.pendingAppointments === 1 ? " is" : "s are"} waiting for review.` : "There are no pending appointment requests right now."}</p>
          <div className="mt-6 flex items-center gap-2 text-xs text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" /> Dashboard connected</div>
        </div>
        <div className="ui-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5">
          <p className="text-sm font-medium text-slate-300">Quick note</p><p className="mt-2 text-sm leading-6 text-slate-500">The chart summarizes stored totals. Trend reporting can be added when dated analytics are available.</p>
        </div>
      </div>
    </div>
    <div className="grid gap-6 xl:grid-cols-2">
      <DashboardSection eyebrow="REQUEST PIPELINE" title="Appointment status" description="Keep an eye on requests waiting for a decision.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={appointmentStatuses} />}
      </DashboardSection>
      <DashboardSection eyebrow="LATEST UPDATES" title="Recent organization activity" description="The latest appointment and access events.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <ActivityList items={recentActivity} emptyTitle="No recent activity" emptyDescription="New requests and access events will appear here." />}
      </DashboardSection>
    </div>
  </div>;
}
