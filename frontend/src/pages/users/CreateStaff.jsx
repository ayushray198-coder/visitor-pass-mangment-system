import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiActivity, FiArrowRight, FiBriefcase, FiCheck, FiClipboard, FiFileText, FiLock, FiMail, FiShield, FiUserPlus, FiUsers } from "react-icons/fi";
import { DashboardHeading, DashboardSection, MetricChart, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useCreateStaff } from "../../hooks/users/useCreateStaff.js";
import { useUsers } from "../../hooks/users/useUsers.js";

const initialForm = { email: "", department: "", role: "employee", notes: "", isActive: true };
const roleDetails = {
  employee: { title: "Employee", description: "Manage visitors, appointments, and passes.", icon: <FiBriefcase /> },
  security: { title: "Security", description: "Verify passes and manage visitor entry and exit.", icon: <FiShield /> },
  admin: { title: "Admin", description: "Manage organization users and operations.", icon: <FiLock /> },
};

export default function CreateStaff() {
  const [formData, setFormData] = useState(initialForm);
  const teamQuery = useUsers({ page: 1, limit: 10, sort: "recent", role: "all", status: "all" });
  const summary = teamQuery.data?.summary || { total: 0, active: 0, inactive: 0, admins: 0, employees: 0, security: 0, visitors: 0 };
  const recentStaff = (teamQuery.data?.data || []).filter((member) => member.role !== "visitor").slice(0, 5);
  const teamLoading = teamQuery.isLoading;
  const createStaff = useCreateStaff();
  const loading = createStaff.isPending;
  const [lastAdded, setLastAdded] = useState(null);

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;
    setFormData((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const data = await createStaff.mutateAsync({ ...formData, email: formData.email.trim().toLowerCase(), department: formData.department.trim(), notes: formData.notes.trim() });
      setLastAdded(data.data);
      toast.success(data.message || "Staff account assigned");
      setFormData(initialForm);
    } catch (error) {
      toast.error(error.response?.data?.message || "Staff account could not be assigned");
    }
  };

  const chartData = [
    { name: "Admins", value: summary.admins },
    { name: "Employees", value: summary.employees },
    { name: "Security", value: summary.security },
  ];

  return <div className="space-y-6">
    <DashboardHeading eyebrow="TEAM ADMINISTRATION" title="Add a staff member" description="Assign an existing VisitFlow account to your organization and give them the right workspace access." action={<Link to="/dashboard/manage-users" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-slate-300 transition hover:border-indigo-400/30 hover:bg-indigo-500/[0.06] hover:text-white"><FiUsers /> Manage users</Link>} />

    {lastAdded && <div className="flex flex-col gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-400/10 text-emerald-300"><FiCheck /></span><div><p className="text-sm font-semibold text-emerald-200">{lastAdded.name} is now on your team</p><p className="mt-1 text-xs text-slate-400">{lastAdded.email} · {lastAdded.role} · {lastAdded.isActive ? "Active access" : "Inactive access"}</p></div></div><Link to="/dashboard/manage-users" className="text-xs font-semibold text-emerald-200 hover:text-white">Open team directory <FiArrowRight className="ml-1 inline" /></Link></div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Team members" value={teamLoading ? "—" : (summary.employees + summary.security + summary.admins).toLocaleString()} icon={<FiUsers />} note="Staff accounts in your organization" />
      <StatCard title="Employees" value={teamLoading ? "—" : summary.employees.toLocaleString()} icon={<FiBriefcase />} note="Operations and visitor management" />
      <StatCard title="Security staff" value={teamLoading ? "—" : summary.security.toLocaleString()} icon={<FiShield />} note="Visitor access team" />
      <StatCard title="Active accounts" value={teamLoading ? "—" : summary.active.toLocaleString()} icon={<FiActivity />} note={`${summary.inactive} inactive account${summary.inactive === 1 ? "" : "s"}`} />
    </div>

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
      <DashboardSection eyebrow="STAFF SETUP" title="Assign account access" description="The person must already have a VisitFlow account registered with this email.">
        <div className="mb-5 flex gap-3 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.05] p-4"><span className="mt-0.5 text-indigo-300"><FiMail /></span><p className="text-xs leading-5 text-slate-400">We’ll link their existing account to your organization. If they haven’t signed up yet, ask them to create an account first, then return here to assign their role.</p></div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Registered email <span className="text-rose-300">*</span></span><input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="person@company.com" autoComplete="email" required className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Department <span className="text-rose-300">*</span></span><input type="text" name="department" value={formData.department} onChange={handleChange} placeholder="Operations" required maxLength={80} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
          </div>

          <fieldset><legend className="mb-2 text-xs font-medium text-slate-300">Choose a workspace role</legend><div className="grid gap-2 sm:grid-cols-3">{Object.entries(roleDetails).map(([role, details]) => <button key={role} type="button" aria-pressed={formData.role === role} onClick={() => setFormData((current) => ({ ...current, role }))} className={`rounded-xl border p-3 text-left transition ${formData.role === role ? "border-indigo-400/40 bg-indigo-500/[0.1] ring-1 ring-indigo-400/20" : "border-white/[0.07] bg-slate-950/30 hover:border-white/15"}`}><span className={`grid h-8 w-8 place-items-center rounded-lg ${formData.role === role ? "bg-indigo-500/15 text-indigo-300" : "bg-white/[0.04] text-slate-500"}`}>{details.icon}</span><span className="mt-2 block text-xs font-semibold text-slate-200">{details.title}</span><span className="mt-1 block text-[10px] leading-4 text-slate-500">{details.description}</span></button>)}</div></fieldset>

          <label className="block"><span className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-300"><FiFileText className="text-slate-500" /> Notes <span className="font-normal text-slate-600">(optional)</span></span><textarea name="notes" rows={3} value={formData.notes} onChange={handleChange} maxLength={500} placeholder="Add onboarding details or an internal note" className="w-full resize-y rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500/50" /><span className="mt-1 block text-right text-[10px] text-slate-600">{formData.notes.length}/500</span></label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-slate-950/40 p-3.5"><span><span className="block text-xs font-medium text-slate-200">Activate account access</span><span className="mt-1 block text-[10px] text-slate-500">Inactive users cannot sign in or use protected workspace features.</span></span><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} className="h-4 w-4 accent-indigo-500" /></label>

          <button type="submit" disabled={loading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-wait disabled:opacity-60 sm:w-auto">{loading ? "Assigning account…" : <><FiUserPlus /> Assign staff access</>}</button>
        </form>
      </DashboardSection>

      <div className="space-y-6">
        <MetricChart title="Staff role mix" description="Current admin, employee, and security accounts" data={chartData} emptyMessage={teamLoading ? "Loading staff roles…" : "No staff accounts yet. Add your first teammate."} />
        <DashboardSection eyebrow="RECENT TEAM" title="Recently added staff" description="Latest staff accounts linked to this organization." action={<Link to="/dashboard/manage-users" className="text-xs font-medium text-indigo-300 hover:text-white">View all</Link>}>
          {teamLoading ? <div className="h-28 animate-pulse rounded-xl bg-white/[0.04]" /> : recentStaff.length ? <div className="divide-y divide-white/[0.06]">{recentStaff.slice(0, 5).map((staff) => <div key={staff._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-[10px] font-semibold text-indigo-200">{(staff.name || "U").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-200">{staff.name}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{staff.email}</span></span><span className={`rounded-full border px-2 py-1 text-[9px] capitalize ${staff.isActive === false ? "border-slate-500/20 bg-slate-500/10 text-slate-500" : "border-indigo-400/15 bg-indigo-500/[0.06] text-indigo-300"}`}>{staff.role}</span></div>)}</div> : <div className="rounded-xl border border-dashed border-white/[0.08] p-5 text-center"><p className="text-xs text-slate-400">No staff linked yet</p><p className="mt-1 text-[10px] text-slate-600">Assign your first employee or security account.</p></div>}
        </DashboardSection>
      </div>
    </div>

    <DashboardSection eyebrow="ROLE GUIDE" title={`Access preview: ${roleDetails[formData.role].title}`} description="Use the role that matches the person’s day-to-day responsibilities.">
      <div className="grid gap-3 sm:grid-cols-3">{Object.entries(roleDetails).map(([role, details]) => <div key={role} className={`rounded-2xl border p-4 transition ${formData.role === role ? "border-indigo-400/20 bg-indigo-500/[0.05]" : "border-white/[0.06] bg-slate-950/20"}`}><span className="flex items-center gap-2 text-xs font-semibold text-slate-200">{details.icon}{details.title}</span><p className="mt-2 text-[11px] leading-5 text-slate-500">{details.description}</p></div>)}</div>
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3"><FiClipboard className="mt-0.5 shrink-0 text-slate-500" /><p className="text-[11px] leading-5 text-slate-500">Selected access: <span className="font-medium text-indigo-200">{roleDetails[formData.role].title}</span>. You can change staff roles or deactivate accounts later from <Link to="/dashboard/manage-users" className="text-indigo-300 hover:text-white">Manage users</Link>.</p></div>
    </DashboardSection>
  </div>;
}
