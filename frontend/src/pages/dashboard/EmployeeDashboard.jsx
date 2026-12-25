import { Link } from "react-router-dom";
import { FiCalendar, FiShield, FiUsers } from "react-icons/fi";
import { ActivityList, DashboardHeading, DashboardSection, MetricChart, StatCard, StatusBreakdown } from "../../components/dashboard/DashboardUI.jsx";
import { useAppointments } from "../../hooks/appointments/useAppointments.js";
import { useDashboardAnalytics } from "../../hooks/analytics/useDashboardAnalytics.js";
import { usePasses } from "../../hooks/passes/usePasses.js";

export default function EmployeeDashboard() {
  const analyticsQuery = useDashboardAnalytics();
  const appointmentsQuery = useAppointments({ page: 1, limit: 5 });
  const passesQuery = usePasses({ page: 1, limit: 5 });
  const analytics = analyticsQuery.data?.data || { totalVisitors: 0, totalAppointments: 0, totalCheckIns: 0 };
  const appointments = appointmentsQuery.data?.data || [];
  const appointmentSummary = { pending: 0, approved: 0, rejected: 0, ...appointmentsQuery.data?.summary };
  const passSummary = { active: 0, used: 0, expired: 0, ...passesQuery.data?.summary };
  const loading = analyticsQuery.isLoading || appointmentsQuery.isLoading || passesQuery.isLoading;

  const chartData = [
    { name: "Visitors", value: analytics.totalVisitors },
    { name: "Appointments", value: analytics.totalAppointments },
    { name: "Access log records", value: analytics.totalActivePasses },
  ];
  const appointmentStatuses = ["Pending", "Approved", "Rejected"].map((label) => ({ label, value: appointmentSummary[label.toLowerCase()] || 0 }));
  const passStatuses = ["Active", "Used", "Expired"].map((label) => ({ label, value: passSummary[label.toLowerCase()] || 0 }));
  const recentAppointments = [...appointments].sort((a, b) => new Date(b.createdAt || b.visitDate) - new Date(a.createdAt || a.visitDate)).slice(0, 4).map((appointment) => ({
    id: appointment._id,
    title: appointment.visitor?.name || "Visitor appointment",
    description: appointment.purpose || "Appointment request",
    status: appointment.status,
    date: new Date(appointment.visitDate).toLocaleDateString(),
  }));

  return <div className="space-y-6">
    <DashboardHeading eyebrow="TEAM WORKSPACE" title="Your day at a glance." description="Keep visitor records, appointments, and access activity moving smoothly from one place." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="Visitors" value={loading ? "—" : analytics.totalVisitors.toLocaleString()} icon={<FiUsers />} accent="violet" note="Registered visitors" />
      <StatCard title="Appointments" value={loading ? "—" : analytics.totalAppointments.toLocaleString()} icon={<FiCalendar />} accent="cyan" note="Recorded appointments" />
      <StatCard title="Access log records" value={loading ? "—" : analytics.totalActivePasses.toLocaleString()} icon={<FiShield />} accent="emerald" note="Check-in and check-out activity" />
    </div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
      <MetricChart title="Activity overview" description="Compare current visitor, appointment, and access log totals" data={chartData} />
      <div className="ui-card flex flex-col justify-between rounded-3xl border border-white/[0.07] bg-gradient-to-br from-indigo-500/[0.08] via-slate-900/80 to-indigo-500/[0.04] p-6">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Your workspace</p><h2 className="mt-4 text-2xl font-semibold text-white">Everything in one flow.</h2><p className="mt-2 max-w-md text-sm leading-6 text-slate-400">Review appointment details, update visitor records, and keep access information current.</p></div>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/40 p-4"><p className="text-xs text-slate-500">Visitors on record</p><p className="mt-2 text-xl font-semibold text-white">{loading ? "—" : analytics.totalVisitors.toLocaleString()}</p></div>
          <div className="rounded-2xl border border-white/[0.06] bg-slate-950/40 p-4"><p className="text-xs text-slate-500">Appointments</p><p className="mt-2 text-xl font-semibold text-white">{loading ? "—" : analytics.totalAppointments.toLocaleString()}</p></div>
        </div>
      </div>
    </div>
    <div className="grid gap-6 xl:grid-cols-2">
      <DashboardSection eyebrow="REQUEST PIPELINE" title="Appointments by status" description="Spot pending work and completed decisions.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={appointmentStatuses} />}
      </DashboardSection>
      <DashboardSection eyebrow="PASS MANAGEMENT" title="Pass status" description="Current generated pass lifecycle.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={passStatuses} />}
      </DashboardSection>
    </div>
    <DashboardSection eyebrow="LATEST UPDATES" title="Upcoming and recent appointments" description="The latest visitor requests in your organization." action={<Link to="/dashboard/appointments" className="text-sm font-medium text-indigo-300 hover:text-white">View appointments</Link>}>
      {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <ActivityList items={recentAppointments} emptyTitle="No appointments yet" emptyDescription="New visitor requests will appear here." />}
    </DashboardSection>
  </div>;
}
