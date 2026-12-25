import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiBriefcase, FiCalendar, FiCheckCircle, FiClock, FiFileText, FiShield } from "react-icons/fi";
import { DashboardHeading, DashboardSection } from "../../components/dashboard/DashboardUI.jsx";
import { useCreateAppointment } from "../../hooks/appointments/useCreateAppointment.js";
import { useOrganizations } from "../../hooks/organizations/useOrganizations.js";

const emptyOrganizations = [];

function getLocalMinimum() {
  const minDate = new Date(Date.now() + 15 * 60 * 1000);
  return new Date(minDate.getTime() - minDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function CreateAppointment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [minimumDate, setMinimumDate] = useState("");
  const [formData, setFormData] = useState({ organizationId: searchParams.get("organizationId") || "", purpose: "", visitDate: "" });
  const organizationsQuery = useOrganizations();
  const organizations = organizationsQuery.data?.data || emptyOrganizations;
  const organizationLoading = organizationsQuery.isLoading;
  const organizationError = organizationsQuery.error?.response?.data?.message || (organizationsQuery.isError ? "Organizations could not be loaded." : "");
  const createAppointment = useCreateAppointment();
  const loading = createAppointment.isPending;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinimumDate(getLocalMinimum());
    const timer = setInterval(() => setMinimumDate(getLocalMinimum()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const selectedOrganization = useMemo(() => organizations.find((organization) => organization._id === formData.organizationId), [formData.organizationId, organizations]);
  const updateField = (event) => setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submitRequest = async (event) => {
    event.preventDefault();
    const visitTime = new Date(formData.visitDate);
    if (!Number.isFinite(visitTime.getTime()) || visitTime <= new Date()) {
      toast.error("Choose a future visit date and time");
      return;
    }
    try {
      const data = await createAppointment.mutateAsync({ ...formData, purpose: formData.purpose.trim(), visitDate: visitTime.toISOString() });
      toast.success(data.message || "Visit request submitted");
      navigate("/dashboard/appointments");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Visit request could not be submitted");
    }
  };

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISITOR PORTAL" title="Request a visit" description="Choose an organization, share the visit purpose, and send a request for approval." action={<Link to="/dashboard/appointments" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-300 hover:bg-white/[0.04]"><FiArrowLeft /> My requests</Link>} />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.75fr)]">
      <DashboardSection eyebrow="NEW REQUEST" title="Visit details" description="Your request remains pending until the organization reviews it.">
        {organizationError && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-xs text-rose-200">{organizationError}<button type="button" onClick={() => window.location.reload()} className="ml-2 underline">Reload</button></div>}
        <form onSubmit={submitRequest} className="space-y-5">
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Organization *</span><span className="relative block"><FiBriefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><select name="organizationId" value={formData.organizationId} onChange={updateField} required disabled={organizationLoading || organizations.length === 0} className="h-12 w-full appearance-none rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-indigo-500/50 disabled:opacity-50"><option value="">{organizationLoading ? "Loading organizations…" : organizations.length ? "Select an organization" : "No active organizations available"}</option>{organizations.map((organization) => <option key={organization._id} value={organization._id}>{organization.name}</option>)}</select></span></label>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Visit purpose *</span><span className="relative block"><FiFileText className="absolute left-3.5 top-4 text-slate-500" /><textarea name="purpose" value={formData.purpose} onChange={updateField} required maxLength={500} rows={4} placeholder="Briefly explain the reason for your visit" className="w-full resize-y rounded-xl border border-white/[0.08] bg-slate-950/60 py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></span><span className="mt-1 block text-right text-[10px] text-slate-600">{formData.purpose.length}/500</span></label>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Preferred date and time *</span><span className="relative block"><FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input type="datetime-local" name="visitDate" value={formData.visitDate} onChange={updateField} min={minimumDate} required className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none focus:border-indigo-500/50" /></span><span className="mt-1 block text-[10px] text-slate-600">Choose a future time. The organization can approve or reject the request.</span></label>
          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:justify-end"><Link to="/dashboard/appointments" className="inline-flex h-10 items-center justify-center rounded-xl border border-white/[0.08] px-4 text-sm text-slate-400 hover:bg-white/[0.04]">Cancel</Link><button type="submit" disabled={loading || organizationLoading || !organizations.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50">{loading ? "Submitting…" : <><FiCheckCircle /> Submit visit request</>}</button></div>
        </form>
      </DashboardSection>
      <div className="space-y-5">
        <div className="rounded-3xl border border-indigo-500/15 bg-gradient-to-br from-indigo-900/30 via-slate-900/90 to-indigo-950/20 p-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-300"><FiShield /></span><p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">How approval works</p><h2 className="mt-2 text-lg font-semibold text-white">One request, clear next steps.</h2><div className="mt-5 space-y-4"><div className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-[10px] text-indigo-300">1</span><p className="text-xs leading-5 text-slate-400">The organization reviews your visit date and purpose.</p></div><div className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-[10px] text-indigo-300">2</span><p className="text-xs leading-5 text-slate-400">If approved, a visitor pass is generated for the visit.</p></div><div className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-[10px] text-indigo-300">3</span><p className="text-xs leading-5 text-slate-400">Show the pass at security when you arrive.</p></div></div></div>
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4"><p className="flex items-center gap-2 text-xs font-semibold text-slate-200"><FiClock className="text-indigo-300" /> Request preview</p><p className="mt-3 text-xs font-semibold text-slate-300">{selectedOrganization?.name || "Select an organization"}</p>{selectedOrganization?.address && <p className="mt-1 text-[11px] text-slate-500">{selectedOrganization.address}</p>}<p className="mt-2 line-clamp-3 text-[11px] text-slate-500">{formData.purpose || "Your visit purpose will appear here."}</p><p className="mt-3 text-[10px] text-slate-600">{formData.visitDate ? new Date(formData.visitDate).toLocaleString() : "Choose a date and time"}</p></div>
      </div>
    </div>
  </div>;
}
