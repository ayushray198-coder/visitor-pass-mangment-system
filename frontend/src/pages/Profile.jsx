import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowRight, FiBriefcase, FiCalendar, FiCheckCircle, FiMail, FiPhone, FiSave, FiShield, FiUser } from "react-icons/fi";
import { DashboardHeading, DashboardSection, QuickLink } from "../components/dashboard/DashboardUI.jsx";
import { useChangePassword } from "../hooks/auth/useChangePassword.js";
import { useMe } from "../hooks/auth/useMe.js";
import { useUpdateProfile } from "../hooks/auth/useUpdateProfile.js";
import { useAuth } from "../context/AuthContext.jsx";
import SessionManager from "../components/common/SessionManager.jsx";

const emptyProfile = { name: "", email: "", phone: "", department: "", role: "visitor", organizationId: null, isActive: true, createdAt: null };

export default function Profile() {
  const auth = useAuth();
  const [form, setForm] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const profileQuery = useMe();
  const cachedUser = auth.user || {};
  const profile = { ...emptyProfile, ...(profileQuery.data?.data || cachedUser) };
  const loading = profileQuery.isLoading;
  const apiAvailable = profileQuery.error?.response?.status !== 404;
  const error = profileQuery.isError && apiAvailable ? profileQuery.error?.response?.data?.message || "Your profile could not be loaded." : "";
  const updateProfile = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const saving = updateProfile.isPending;
  const passwordSaving = changePasswordMutation.isPending;

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!apiAvailable) return;
    try {
      const data = await updateProfile.mutateAsync({ name: form?.name ?? profile.name, phone: form?.phone ?? profile.phone, department: form?.department ?? profile.department });
      const nextProfile = { ...emptyProfile, ...data.data };
      setForm({ name: nextProfile.name || "", phone: nextProfile.phone || "", department: nextProfile.department || "" });
      auth.updateUser({ name: nextProfile.name, email: nextProfile.email, role: nextProfile.role, organizationId: nextProfile.organizationId?._id || nextProfile.organizationId || null });
      window.dispatchEvent(new Event("user-profile-updated"));
      toast.success(data.message || "Profile updated");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Profile could not be updated");
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (!apiAvailable) return;
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    try {
      const data = await changePasswordMutation.mutateAsync({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success(data.message || "Password changed");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Password could not be changed");
    }
  };

  const initials = (profile.name || "User").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const organization = typeof profile.organizationId === "object" ? profile.organizationId?.name : "";

  return <div className="space-y-6">
    <DashboardHeading eyebrow="ACCOUNT CENTER" title="Your profile" description="Keep your contact details current and review your workspace access." />
    {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">{error}<button type="button" onClick={() => window.location.reload()} className="ml-3 underline">Retry</button></div>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
      <DashboardSection eyebrow="PERSONAL DETAILS" title="Profile information" description="These details help your team identify and contact you.">
        {loading ? <div className="h-72 animate-pulse rounded-2xl bg-white/[0.04]" /> : <form onSubmit={saveProfile} className="space-y-4">
          <div className="mb-5 flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-500/10 text-base font-semibold text-indigo-200 ring-1 ring-indigo-400/15">{initials}</span><span className="min-w-0"><span className="block truncate text-base font-semibold text-white">{profile.name || "Your account"}</span><span className="mt-1 block text-xs capitalize text-slate-500">{profile.role} account</span></span><span className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] ${profile.isActive ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : "border-rose-400/15 bg-rose-400/[0.06] text-rose-300"}`}><FiCheckCircle />{profile.isActive ? "Active" : "Inactive"}</span></div>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Full name</span><span className="relative block"><FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input disabled={!apiAvailable} required minLength={2} maxLength={80} value={form?.name ?? profile.name ?? ""} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none focus:border-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-60" /></span></label>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Email address</span><span className="relative block"><FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={profile.email} readOnly className="h-12 w-full rounded-xl border border-white/[0.06] bg-slate-950/30 pl-10 pr-3 text-sm text-slate-500" /></span><span className="mt-1.5 block text-[10px] text-slate-600">Email is used to sign in and cannot be changed here.</span></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Phone</span><span className="relative block"><FiPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input disabled={!apiAvailable} type="tel" value={form?.phone ?? profile.phone ?? ""} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none focus:border-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-60" placeholder="Add a phone number" /></span></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Department</span><span className="relative block"><FiBriefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input disabled={!apiAvailable} maxLength={100} value={form?.department ?? profile.department ?? ""} onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))} className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none focus:border-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-60" placeholder="Optional" /></span></label>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-[10px] text-slate-600">Profile and password controls are secured to your account.</p><button type="submit" disabled={saving || loading || !apiAvailable} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"><FiSave />{saving ? "Saving…" : "Save changes"}</button></div>
        </form>}
      </DashboardSection>
      <div className="space-y-6">
        <DashboardSection eyebrow="WORKSPACE" title="Your access"><div className="space-y-3"><div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500/10 text-indigo-300"><FiShield /></span><span className="min-w-0"><span className="block text-xs font-medium capitalize text-slate-200">{profile.role} access</span><span className="mt-1 block text-[10px] text-slate-500">Role permissions control available pages</span></span></div><div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500/10 text-indigo-300"><FiBriefcase /></span><span className="min-w-0"><span className="block truncate text-xs font-medium text-slate-200">{organization || "No organization linked"}</span><span className="mt-1 block text-[10px] text-slate-500">Current organization</span></span></div><div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500/10 text-indigo-300"><FiCalendar /></span><span><span className="block text-xs font-medium text-slate-200">Member since</span><span className="mt-1 block text-[10px] text-slate-500">{profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}</span></span></div></div></DashboardSection>
        <DashboardSection eyebrow="ACCOUNT SECURITY" title="Change password"><form onSubmit={changePassword} className="space-y-3"><label className="block"><span className="mb-1.5 block text-[10px] font-medium text-slate-400">Current password</span><input disabled={!apiAvailable} required autoComplete="current-password" type="password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} className="h-10 w-full rounded-lg border border-white/[0.08] bg-slate-950/60 px-3 text-xs text-white outline-none focus:border-indigo-500/50 disabled:opacity-50" /></label><label className="block"><span className="mb-1.5 block text-[10px] font-medium text-slate-400">New password</span><input disabled={!apiAvailable} required minLength={8} maxLength={128} autoComplete="new-password" type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} className="h-10 w-full rounded-lg border border-white/[0.08] bg-slate-950/60 px-3 text-xs text-white outline-none focus:border-indigo-500/50 disabled:opacity-50" /></label><label className="block"><span className="mb-1.5 block text-[10px] font-medium text-slate-400">Confirm new password</span><input disabled={!apiAvailable} required minLength={8} maxLength={128} autoComplete="new-password" type="password" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} className="h-10 w-full rounded-lg border border-white/[0.08] bg-slate-950/60 px-3 text-xs text-white outline-none focus:border-indigo-500/50 disabled:opacity-50" /></label><button type="submit" disabled={passwordSaving || !apiAvailable} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50">{passwordSaving ? "Updating…" : "Update password"}</button></form><p className="mt-3 text-[10px] leading-4 text-slate-600">Changing your password signs out your other sessions.</p><Link to="/forgot-password" className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-indigo-300 hover:text-white">Forgot password? <FiArrowRight /></Link></DashboardSection>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">{profile.role === "visitor" ? <><QuickLink to="/dashboard/appointments" icon={<FiCalendar />} title="My requests" description="Track visit approvals" /><QuickLink to="/dashboard/passes" icon={<FiShield />} title="My passes" description="Open access passes" /></> : <><QuickLink to="/dashboard/appointments" icon={<FiCalendar />} title="Appointments" description="Review visit activity" /><QuickLink to={profile.role === "employee" ? "/dashboard/visitors" : "/dashboard/check-logs"} icon={<FiShield />} title={profile.role === "employee" ? "Visitor directory" : "Access activity"} description={profile.role === "employee" ? "Open visitor records" : "Review check-in logs"} /></>}</div>
      </div>
    </div>
    <SessionManager />
  </div>;
}
