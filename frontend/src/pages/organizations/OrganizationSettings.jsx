import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiBriefcase, FiCopy, FiImage, FiSave, FiSlash } from "react-icons/fi";
import { DashboardHeading, DashboardSection } from "../../components/dashboard/DashboardUI.jsx";
import { useCurrentOrganization } from "../../hooks/organizations/useCurrentOrganization.js";
import { useDeactivateOrganization } from "../../hooks/organizations/useDeactivateOrganization.js";
import { useUpdateOrganization } from "../../hooks/organizations/useUpdateOrganization.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function OrganizationSettings() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [form, setForm] = useState(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const organizationQuery = useCurrentOrganization();
  const organization = organizationQuery.data?.data;
  const loading = organizationQuery.isLoading;
  const error = organizationQuery.error?.response?.data?.message || (organizationQuery.isError ? "Organization settings could not be loaded." : "");
  const updateMutation = useUpdateOrganization();
  const deactivateMutation = useDeactivateOrganization();
  const saving = updateMutation.isPending;
  const deactivating = deactivateMutation.isPending;
  const publicVisitUrl = organization?.slug
    ? `${window.location.origin}/organizations?search=${encodeURIComponent(organization.slug)}`
    : "";

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(publicVisitUrl);
      toast.success("Visitor invite link copied");
    } catch {
      toast.error("Could not copy the invite link");
    }
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      const data = await updateMutation.mutateAsync({
        name: form?.name ?? organization.name,
        logo: form?.logo ?? organization.logo ?? "",
        address: form?.address ?? organization.address ?? "",
        visitorInstructions: form?.visitorInstructions ?? organization.visitorInstructions ?? "",
      });
      setForm({ name: data.data.name, logo: data.data.logo || "", address: data.data.address || "", visitorInstructions: data.data.visitorInstructions || "" });
      toast.success(data.message || "Organization settings saved");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Organization settings could not be saved");
    }
  };

  const deactivate = async () => {
    try {
      const data = await deactivateMutation.mutateAsync();
      toast.success(data.message || "Organization deactivated");
      await auth.logout();
      navigate("/login", { replace: true });
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Organization could not be deactivated");
    }
  };

  return <div className="mx-auto max-w-4xl space-y-6">
    <DashboardHeading eyebrow="WORKSPACE ADMIN" title="Organization settings" description="Update your organization identity or deactivate this workspace." action={<Link to="/dashboard/manage-users" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-300 hover:bg-white/[0.04]"><FiArrowLeft /> Manage users</Link>} />
    {error && <div role="alert" className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] p-4 text-sm text-rose-200">{error}<button type="button" onClick={() => organizationQuery.refetch()} className="ml-3 underline">Retry</button></div>}
    <DashboardSection eyebrow="ORGANIZATION PROFILE" title={organization?.name || "Workspace details"} description="These details help visitors recognize the right company and know where to go.">
      {loading ? <div className="h-48 animate-pulse rounded-2xl bg-white/[0.04]" /> : <form onSubmit={save} className="space-y-5">
        <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Organization name</span><span className="relative block"><FiBriefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input required minLength={2} maxLength={120} value={form?.name ?? organization?.name ?? ""} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-4 text-sm text-white outline-none focus:border-indigo-500/50" /></span></label>
        <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Logo URL <span className="text-slate-500">(optional, HTTPS)</span></span><span className="relative block"><FiImage className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input type="url" value={form?.logo ?? organization?.logo ?? ""} onChange={(event) => setForm((current) => ({ ...current, logo: event.target.value }))} placeholder="https://example.com/logo.png" className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></span></label>
        <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Office address <span className="text-slate-500">(helps visitors find the right location)</span></span><textarea value={form?.address ?? organization?.address ?? ""} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} rows={2} maxLength={300} placeholder="Building, street, area, city" className="w-full resize-y rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
        <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Visitor instructions <span className="text-slate-500">(optional)</span></span><textarea value={form?.visitorInstructions ?? organization?.visitorInstructions ?? ""} onChange={(event) => setForm((current) => ({ ...current, visitorInstructions: event.target.value }))} rows={3} maxLength={600} placeholder="For example: bring a photo ID and check in at reception." className="w-full resize-y rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></label>
        <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Workspace slug: <span className="text-slate-300">{organization?.slug || "—"}</span></p><button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"><FiSave />{saving ? "Saving…" : "Save settings"}</button></div>
      </form>}
    </DashboardSection>
    <DashboardSection eyebrow="VISITOR INVITE" title="Help visitors find your company" description="Share this public link with visitors. It opens the directory with your organization already selected for search.">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center"><div className="min-w-0 flex-1 rounded-xl border border-white/[0.07] bg-slate-950/50 px-3.5 py-3 text-xs text-slate-400"><span className="block truncate">{publicVisitUrl || "Loading organization link…"}</span></div><button type="button" onClick={copyInviteLink} disabled={!publicVisitUrl} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"><FiCopy /> Copy visitor link</button><Link to={`/organizations?search=${encodeURIComponent(organization?.slug || "")}`} className="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-slate-300 transition hover:bg-white/[0.04]">Preview</Link></div>
    </DashboardSection>
    <section className="rounded-2xl border border-rose-400/15 bg-rose-500/[0.035] p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold text-rose-200">Deactivate organization</h2><p className="mt-1 max-w-xl text-xs leading-5 text-slate-400">This removes the organization from new appointment requests and signs you out. Existing history remains stored.</p></div><button type="button" disabled={loading || deactivating || !organization} onClick={() => setConfirmDeactivate(true)} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-400/20 px-4 text-sm font-semibold text-rose-300 hover:bg-rose-500/[0.08] disabled:opacity-40"><FiSlash /> Deactivate</button></div></section>
    {confirmDeactivate && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deactivating) setConfirmDeactivate(false); }}><section role="dialog" aria-modal="true" aria-labelledby="deactivate-organization-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"><h2 id="deactivate-organization-title" className="text-lg font-semibold text-white">Deactivate {organization?.name}?</h2><p className="mt-2 text-sm leading-6 text-slate-400">Visitors can no longer request new appointments with this organization. Existing records are retained. You’ll be signed out after deactivation.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={deactivating} onClick={() => setConfirmDeactivate(false)} className="h-10 rounded-lg border border-white/10 px-4 text-sm text-slate-300">Keep active</button><button type="button" disabled={deactivating} onClick={deactivate} className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{deactivating ? "Deactivating…" : "Deactivate organization"}</button></div></section></div>}
  </div>;
}
