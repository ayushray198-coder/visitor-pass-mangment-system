import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiBriefcase, FiChevronLeft, FiChevronRight, FiRefreshCw, FiSearch, FiShield, FiUserCheck, FiUsers } from "react-icons/fi";
import { DashboardHeading, DashboardSection, MetricChart, StatCard, StatusBreakdown } from "../../components/dashboard/DashboardUI.jsx";
import { useRemoveUserAccess } from "../../hooks/users/useRemoveUserAccess.js";
import { useUpdateUserRole } from "../../hooks/users/useUpdateUserRole.js";
import { useUpdateUserStatus } from "../../hooks/users/useUpdateUserStatus.js";
import { useUsers } from "../../hooks/users/useUsers.js";
import { useAuth } from "../../context/AuthContext.jsx";

const emptySummary = { total: 0, active: 0, inactive: 0, admins: 0, employees: 0, security: 0, visitors: 0 };
const roles = ["admin", "employee", "security", "visitor"];
const roleLabels = { admin: "Admin", employee: "Employee", security: "Security", visitor: "Visitor" };

function roleTone(role) {
  return role === "admin" ? "border-indigo-400/20 bg-indigo-500/10 text-indigo-300" : role === "security" ? "border-cyan-400/20 bg-cyan-500/10 text-cyan-300" : role === "employee" ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300" : "border-slate-400/15 bg-slate-500/10 text-slate-300";
}

export default function ManageUsers() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState("");
  const [removeTarget, setRemoveTarget] = useState(null);
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?._id || currentUser?.id || "";
  const usersQuery = useUsers({ search, role: roleFilter, status: statusFilter, page, limit: 10 });
  const users = usersQuery.data?.data || [];
  const summary = { ...emptySummary, ...usersQuery.data?.summary };
  const pagination = usersQuery.data?.pagination || { page, limit: 10, total: 0, totalPages: 0 };
  const loading = usersQuery.isLoading;
  const error = usersQuery.error?.response?.data?.message || (usersQuery.isError ? "Users could not be loaded. Please try again." : "");
  const loadUsers = usersQuery.refetch;
  const roleMutation = useUpdateUserRole();
  const statusMutation = useUpdateUserStatus();
  const removeMutation = useRemoveUserAccess();

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const changeRole = async (user, nextRole) => {
    if (nextRole === user.role) return;
    setUpdatingId(user._id);
    try {
      const data = await roleMutation.mutateAsync({ id: user._id, role: nextRole });
      toast.success(data.message || "User role updated");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Role could not be updated");
    } finally {
      setUpdatingId("");
    }
  };

  const changeStatus = async (user) => {
    const nextStatus = user.isActive === false;
    setUpdatingId(user._id);
    try {
      const data = await statusMutation.mutateAsync({ id: user._id, isActive: nextStatus });
      toast.success(data.message || "User status updated");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "User status could not be updated");
    } finally {
      setUpdatingId("");
    }
  };

  const removeAccess = async () => {
    if (!removeTarget) return;
    setUpdatingId(removeTarget._id);
    try {
      const data = await removeMutation.mutateAsync(removeTarget._id);
      toast.success(data.message || "Organization access removed");
      setRemoveTarget(null);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Staff access could not be removed");
    } finally { setUpdatingId(""); }
  };

  const roleData = [
    { name: "Admins", value: summary.admins },
    { name: "Employees", value: summary.employees },
    { name: "Security", value: summary.security },
    { name: "Visitors", value: summary.visitors },
  ];

  return <div className="space-y-6">
    <DashboardHeading eyebrow="ORGANIZATION DIRECTORY" title="Manage users" description="Review organization membership, assign staff roles, and control account access." action={<Link to="/dashboard/create-staff" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"><FiUsers /> Add staff</Link>} />

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Organization users" value={summary.total.toLocaleString()} icon={<FiUsers />} note="All linked accounts" />
      <StatCard title="Active accounts" value={summary.active.toLocaleString()} icon={<FiUserCheck />} note="Can access the workspace" />
      <StatCard title="Employees" value={summary.employees.toLocaleString()} icon={<FiBriefcase />} note="Operations team members" />
      <StatCard title="Security staff" value={summary.security.toLocaleString()} icon={<FiShield />} note="Access control team" />
    </div>

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(280px,0.95fr)]">
      <MetricChart title="People by role" description="Organization membership grouped by assigned role" data={roleData} emptyMessage={loading ? "Loading organization roles…" : "No users are linked to this organization yet."} />
      <DashboardSection eyebrow="ACCESS HEALTH" title="Account availability" description="Active accounts can sign in; inactive accounts are blocked from protected APIs.">
        {loading ? <div className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" /> : <StatusBreakdown items={[{ label: "Active", value: summary.active }, { label: "Inactive", value: summary.inactive }]} />}
        <div className="mt-5 rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.05] p-4"><p className="text-sm font-medium text-indigo-200">Organization scoped</p><p className="mt-1 text-xs leading-5 text-slate-500">Only accounts linked to your organization are included in this directory.</p></div>
      </DashboardSection>
    </div>

    <DashboardSection eyebrow="TEAM DIRECTORY" title="Users and permissions" description={`${pagination.total.toLocaleString()} account${pagination.total === 1 ? "" : "s"} match the current filters.`} action={<button type="button" onClick={loadUsers} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"><FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh</button>}>
      <div className="mb-5 grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_180px]">
        <label className="relative block"><span className="sr-only">Search people</span><FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name, email, department" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
        <label><span className="sr-only">Filter by role</span><select value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-slate-300 outline-none focus:border-indigo-500/50"><option value="all">All roles</option>{roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}</select></label>
        <label><span className="sr-only">Filter by account status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-slate-300 outline-none focus:border-indigo-500/50"><option value="all">Any status</option><option value="active">Active accounts</option><option value="inactive">Inactive accounts</option></select></label>
      </div>

      {error ? <div role="alert" className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] p-5"><p className="text-sm text-rose-200">{error}</p><button type="button" onClick={loadUsers} className="mt-3 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500">Try again</button></div> : loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />)}</div> : users.length === 0 ? <div className="rounded-2xl border border-dashed border-white/[0.1] px-5 py-12 text-center"><p className="text-sm font-medium text-slate-300">No users found</p><p className="mt-1 text-xs text-slate-500">Try a different search or filter.</p></div> : <>
        <div className="overflow-x-auto rounded-2xl border border-white/[0.06]"><table className="w-full min-w-[760px] text-left">
          <thead className="bg-white/[0.025] text-[10px] uppercase tracking-[0.14em] text-slate-500"><tr><th className="px-4 py-3 font-semibold">User</th><th className="px-4 py-3 font-semibold">Department</th><th className="px-4 py-3 font-semibold">Role</th><th className="px-4 py-3 font-semibold">Account</th><th className="px-4 py-3 text-right font-semibold">Access</th></tr></thead>
          <tbody className="divide-y divide-white/[0.05]">{users.map((user) => {
            const active = user.isActive !== false;
            const self = user._id === currentUserId;
            const busy = updatingId === user._id;
            return <tr key={user._id} className="transition hover:bg-white/[0.025]">
              <td className="px-4 py-3"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-xs font-semibold text-indigo-200">{(user.name || "U").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><span className="min-w-0"><span className="block max-w-[220px] truncate text-sm font-medium text-slate-200">{user.name}{self && <span className="ml-2 text-[10px] font-normal text-indigo-300">You</span>}</span><span className="mt-1 block max-w-[220px] truncate text-xs text-slate-500">{user.email}</span></span></div></td>
              <td className="px-4 py-3 text-xs text-slate-400">{user.department || "—"}</td>
              <td className="px-4 py-3"><select aria-label={`Role for ${user.name}`} value={user.role} disabled={busy || self || user.role === "visitor"} onChange={(event) => changeRole(user, event.target.value)} className={`h-8 rounded-lg border px-2 text-xs font-medium outline-none disabled:cursor-not-allowed disabled:opacity-60 ${roleTone(user.role)} bg-slate-950`}>{roles.filter((role) => role !== "visitor" || user.role === "visitor").map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}</select></td>
              <td className="px-4 py-3"><span className={`inline-flex items-center gap-2 text-xs ${active ? "text-emerald-300" : "text-slate-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-400" : "bg-slate-600"}`} />{active ? "Active" : "Inactive"}</span></td>
              <td className="px-4 py-3 text-right"><div className="flex justify-end gap-2"><button type="button" disabled={busy || self} onClick={() => changeStatus(user)} className={`rounded-lg border px-3 py-2 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-white/[0.08] text-slate-400 hover:border-rose-400/20 hover:bg-rose-400/[0.05] hover:text-rose-300" : "border-indigo-400/20 bg-indigo-500/[0.06] text-indigo-300 hover:bg-indigo-500/10"}`}>{busy ? "Saving…" : active ? "Deactivate" : "Activate"}</button>{user.role !== "visitor" && <button type="button" disabled={busy || self} onClick={() => setRemoveTarget(user)} className="rounded-lg border border-rose-400/15 px-3 py-2 text-[11px] font-medium text-rose-300 hover:bg-rose-500/[0.08] disabled:opacity-40">Remove access</button>}</div></td>
            </tr>;
          })}</tbody>
        </table></div>
        <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing {pagination.total ? (page - 1) * pagination.limit + 1 : 0}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}</p><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:bg-white/[0.05] disabled:opacity-30"><FiChevronLeft /></button><span className="min-w-20 text-center text-xs text-slate-400">Page {page} of {Math.max(1, pagination.totalPages)}</span><button type="button" aria-label="Next page" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((current) => current + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:bg-white/[0.05] disabled:opacity-30"><FiChevronRight /></button></div></div>
      </>}
    </DashboardSection>
    {removeTarget && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !updatingId) setRemoveTarget(null); }}><section role="dialog" aria-modal="true" aria-labelledby="remove-staff-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"><h2 id="remove-staff-title" className="text-lg font-semibold text-white">Remove {removeTarget.name} from this organization?</h2><p className="mt-2 text-sm leading-6 text-slate-400">They will lose staff access and become a visitor account. Their sign-in account and history are kept.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={!!updatingId} onClick={() => setRemoveTarget(null)} className="h-10 rounded-lg border border-white/10 px-4 text-sm text-slate-300">Keep access</button><button type="button" disabled={!!updatingId} onClick={removeAccess} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{updatingId ? "Removing…" : "Remove access"}</button></div></section></div>}
  </div>;
}
