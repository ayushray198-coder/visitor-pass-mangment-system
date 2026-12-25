import { Link } from "react-router-dom";
import { FiArrowRight, FiBriefcase, FiCalendar, FiCreditCard, FiSearch, FiShield } from "react-icons/fi";
import { ActivityList, DashboardHeading, DashboardSection, MetricChart, QuickLink, StatCard, StatusBreakdown } from "../../components/dashboard/DashboardUI.jsx";
import { useAppointments } from "../../hooks/appointments/useAppointments.js";
import { usePasses } from "../../hooks/passes/usePasses.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function VisitorDashboard() {
  const { user } = useAuth();
  const appointmentsQuery = useAppointments({ page: 1, limit: 5 });
  const passesQuery = usePasses({ page: 1, limit: 5 });
  const appointments = appointmentsQuery.data?.data || [];
  const appointmentSummary = { total: 0, pending: 0, approved: 0, rejected: 0, ...appointmentsQuery.data?.summary };
  const passSummary = { total: 0, active: 0, used: 0, expired: 0, ...passesQuery.data?.summary };
  const stats = { pendingRequests: appointmentSummary.pending, visitRequests: appointmentSummary.total, activePasses: passSummary.active };
  const loading = appointmentsQuery.isLoading || passesQuery.isLoading;

  const appointmentStatuses = ["Pending", "Approved", "Rejected"].map((label) => ({ label, value: appointmentSummary[label.toLowerCase()] || 0 }));
  const passStatuses = ["Active", "Used", "Expired"].map((label) => ({ label, value: passSummary[label.toLowerCase()] || 0 }));
  const upcomingAppointments = [...appointments].filter((appointment) => new Date(appointment.visitDate) >= new Date() && appointment.status !== "rejected").sort((a, b) => new Date(a.visitDate) - new Date(b.visitDate)).slice(0, 4).map((appointment) => ({
    id: appointment._id,
    title: appointment.organizationId?.name || "Organization visit",
    description: appointment.purpose || "Visit request",
    status: appointment.status,
    date: new Date(appointment.visitDate).toLocaleDateString(),
  }));

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISITOR PORTAL" title={`Welcome${user?.name ? `, ${user.name.split(" ")[0]}` : " back"}.`} description="Find the company you want to visit, send a request, and follow its approval and pass from here." action={<Link to="/organizations" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-500"><FiSearch /> Find an organization</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="Awaiting approval" value={loading ? "..." : stats.pendingRequests} icon={<FiBriefcase />} accent="violet" note="Requests waiting for company review" />
      <StatCard title="Visit requests" value={loading ? "..." : stats.visitRequests} icon={<FiCalendar />} accent="cyan" note="Requests submitted by you" />
      <StatCard title="Active passes" value={loading ? "..." : stats.activePasses} icon={<FiShield />} accent="emerald" note="Ready for your upcoming visits" />
    </div>
    <MetricChart title="Your visit activity" description="Track requests waiting for review and passes issued for your visits" data={[
      { name: "Awaiting approval", value: stats.pendingRequests },
      { name: "Visit requests", value: stats.visitRequests },
      { name: "Active passes", value: stats.activePasses },
    ]} emptyMessage={loading ? "Loading your visit activity..." : "Your visit activity will appear here."} />
    <div className="grid gap-6 xl:grid-cols-2">
      <DashboardSection eyebrow="REQUEST TRACKER" title="Visit request status" description="See where your requests stand.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={appointmentStatuses} />}
      </DashboardSection>
      <DashboardSection eyebrow="ACCESS PASSES" title="Pass status" description="Check your active and used passes.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={passStatuses} />}
      </DashboardSection>
    </div>
    <DashboardSection eyebrow="UPCOMING VISITS" title="Upcoming visits" description="Your next approved or pending visits." action={<Link to="/dashboard/appointments" className="text-sm font-medium text-indigo-300 hover:text-white">All requests</Link>}>
      {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <ActivityList items={upcomingAppointments} emptyTitle="No upcoming visits" emptyDescription="Once you request a visit, its details will appear here." />}
    </DashboardSection>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)]">
      <section className="ui-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-6">
        <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Get started</p><h2 className="mt-2 text-xl font-semibold text-white">What would you like to do?</h2></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <QuickLink to="/organizations" icon={<FiSearch />} title="Find an organization" description="Choose the company you want to visit" />
          <QuickLink to="/dashboard/create-appointment" icon={<FiCalendar />} title="Request a visit" description="Choose a company, date, and purpose" />
          <QuickLink to="/dashboard/passes" icon={<FiCreditCard />} title="View your passes" description="Open pass details and status" />
          {!user?.organizationId && <QuickLink to="/create-organization" icon={<FiBriefcase />} title="Set up a company workspace" description="For teams that manage visitor requests" />}
        </div>
      </section>
      <div className="ui-card relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-900/40 via-slate-900/90 to-indigo-950/30 p-6">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-500/10 text-xl text-indigo-400"><FiShield /></span><p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">VisitFlow</p><h2 className="mt-2 text-2xl font-semibold text-white">Your next visit, made simple.</h2><p className="mt-2 text-sm leading-6 text-slate-400">Keep your visit requests and access passes together, so the details you need are always close by.</p><Link to="/dashboard/appointments" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-300 hover:text-white">See my requests <FiArrowRight /></Link></div>
      </div>
    </div>
  </div>;
}
