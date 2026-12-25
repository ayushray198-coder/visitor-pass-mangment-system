import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiCalendar, FiEdit2, FiMail, FiPhone, FiSave, FiTrash2, FiUser, FiUserCheck, FiX } from "react-icons/fi";
import { DashboardHeading, DashboardSection, StatCard } from "../../components/dashboard/DashboardUI.jsx";
import { useArchiveVisitor } from "../../hooks/visitors/useArchiveVisitor.js";
import { useUpdateVisitor } from "../../hooks/visitors/useUpdateVisitor.js";
import { useVisitor } from "../../hooks/visitors/useVisitor.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function VisitorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const viewerRole = user?.role;
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", purpose: "" });
  const visitorQuery = useVisitor(id);
  const visitor = visitorQuery.data?.data;
  const loading = visitorQuery.isLoading;
  const error = visitorQuery.error?.response?.data?.message || (visitorQuery.isError ? "Visitor details could not be loaded." : "");
  const updateVisitor = useUpdateVisitor(id);
  const archiveMutation = useArchiveVisitor(id);
  const saving = updateVisitor.isPending || archiveMutation.isPending;

  const saveChanges = async (event) => {
    event.preventDefault();
    try {
      const data = await updateVisitor.mutateAsync({ ...form, name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim(), purpose: form.purpose.trim() });
      setEditing(false);
      toast.success(data.message || "Visitor updated");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Visitor could not be updated");
    }
  };

  const archiveVisitor = async () => {
    try {
      await archiveMutation.mutateAsync();
      toast.success("Visitor record archived");
      navigate("/dashboard/visitors");
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Visitor could not be archived");
    } finally {
      setConfirmArchive(false);
    }
  };

  if (loading) return <div className="space-y-4" role="status"><div className="h-24 animate-pulse rounded-3xl bg-white/[0.04]" /><div className="h-44 animate-pulse rounded-3xl bg-white/[0.04]" /></div>;
  if (error || !visitor) return <div className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-7"><p className="text-sm text-rose-200">{error || "Visitor not found."}</p><Link to="/dashboard/visitors" className="mt-4 inline-flex items-center gap-2 text-sm text-indigo-300"><FiArrowLeft /> Back to visitors</Link></div>;

  const status = visitor.status || "pending";
  const statusTone = status === "checked-in" ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : status === "checked-out" ? "border-slate-400/15 bg-slate-400/[0.06] text-slate-300" : "border-amber-400/15 bg-amber-400/[0.06] text-amber-300";

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISITOR PROFILE" title={visitor.name} description="Contact details, visit purpose, and current record status." action={<div className="flex flex-wrap gap-2"><Link to="/dashboard/visitors" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs text-slate-300 hover:bg-white/[0.04]"><FiArrowLeft /> Directory</Link>{viewerRole !== "visitor" && <><button type="button" onClick={() => { if (!editing) setForm({ name: visitor.name || "", email: visitor.email || "", phone: visitor.phone || "", purpose: visitor.purpose || "" }); setEditing((current) => !current); }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-indigo-400/20 px-3 text-xs font-medium text-indigo-200 hover:bg-indigo-500/[0.08]">{editing ? <FiX /> : <FiEdit2 />}{editing ? "Close edit" : "Edit"}</button><button type="button" onClick={() => setConfirmArchive(true)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-400/15 px-3 text-xs font-medium text-rose-300 hover:bg-rose-500/[0.06]"><FiTrash2 /> Archive</button></>}</div>} />
    <div className="grid gap-4 sm:grid-cols-3"><StatCard title="Visit status" value={status.replace("-", " ")} icon={<FiUserCheck />} note="Updated from visitor check-in/out" /><StatCard title="Added to directory" value={new Date(visitor.createdAt).toLocaleDateString()} icon={<FiCalendar />} note="Visitor record creation date" /><StatCard title="Organization record" value="Verified" icon={<FiUser />} note="Scoped to your organization" /></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.65fr)]">
      <DashboardSection eyebrow="VISITOR INFORMATION" title={editing ? "Edit visitor record" : "Contact and visit details"}>
        {editing ? <form onSubmit={saveChanges} className="space-y-4"><label className="block"><span className="mb-1.5 block text-xs text-slate-400">Full name</span><input required maxLength={120} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-xs text-slate-400">Email</span><input required type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label><label className="block"><span className="mb-1.5 block text-xs text-slate-400">Phone</span><input required type="tel" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label></div><label className="block"><span className="mb-1.5 block text-xs text-slate-400">Visit purpose</span><textarea required maxLength={500} rows={4} value={form.purpose} onChange={(event) => setForm((current) => ({ ...current, purpose: event.target.value }))} className="w-full rounded-xl border border-white/[0.08] bg-slate-950/60 p-3 text-sm text-white outline-none focus:border-indigo-500/50" /></label><div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setForm({ name: visitor.name, email: visitor.email, phone: visitor.phone || "", purpose: visitor.purpose || "" }); setEditing(false); }} className="h-10 rounded-xl border border-white/10 px-4 text-xs text-slate-300">Cancel</button><button disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white disabled:opacity-50"><FiSave />{saving ? "Saving…" : "Save changes"}</button></div></form> : <><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiMail /> Email</p><a href={`mailto:${visitor.email}`} className="mt-2 block break-all text-sm text-indigo-300 hover:text-white">{visitor.email}</a></div><div className="rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><FiPhone /> Phone</p><a href={`tel:${visitor.phone || ""}`} className="mt-2 block text-sm text-slate-200">{visitor.phone || "Not provided"}</a></div></div><div className="mt-3 rounded-2xl border border-white/[0.06] bg-slate-950/30 p-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Visit purpose</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{visitor.purpose || "No purpose was recorded."}</p></div></>}</DashboardSection>
      <div className="rounded-3xl border border-indigo-500/15 bg-gradient-to-br from-indigo-900/30 via-slate-900/90 to-indigo-950/20 p-6"><span className={`inline-flex rounded-full border px-3 py-1 text-xs capitalize ${statusTone}`}>{status}</span><h2 className="mt-5 text-lg font-semibold text-white">Visitor record timeline</h2><div className="mt-5 space-y-4"><div className="flex gap-3"><span className="mt-1.5 h-2 w-2 rounded-full bg-indigo-400" /><div><p className="text-xs font-medium text-slate-200">Record created</p><p className="mt-1 text-[10px] text-slate-500">{new Date(visitor.createdAt).toLocaleString()}</p></div></div><div className="flex gap-3"><span className={`mt-1.5 h-2 w-2 rounded-full ${status === "pending" ? "bg-slate-600" : "bg-emerald-400"}`} /><div><p className="text-xs font-medium text-slate-200">Visit status</p><p className="mt-1 text-[10px] capitalize text-slate-500">{status}</p></div></div></div>{visitor.createdBy && <p className="mt-6 border-t border-white/[0.06] pt-4 text-[10px] text-slate-500">Added by {visitor.createdBy.name || visitor.createdBy.email}</p>}{viewerRole === "admin" && <Link to="/dashboard/check-logs" className="mt-5 inline-flex text-xs font-medium text-indigo-300 hover:text-white">Open access logs</Link>}</div>
    </div>
    {confirmArchive && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="archive-visitor-title" className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#111724] p-5 shadow-2xl"><h2 id="archive-visitor-title" className="text-base font-semibold text-white">Archive this visitor record?</h2><p className="mt-2 text-sm leading-6 text-slate-400">It will disappear from the active directory. Existing access history stays intact.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={saving} onClick={() => setConfirmArchive(false)} className="h-10 rounded-xl border border-white/10 px-4 text-xs text-slate-300">Keep record</button><button type="button" disabled={saving} onClick={archiveVisitor} className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white disabled:opacity-50">{saving ? "Archiving…" : "Archive record"}</button></div></section></div>}
  </div>;
}
