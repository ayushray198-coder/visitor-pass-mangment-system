import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiCalendar, FiCheckCircle, FiMail, FiPhone, FiUser, FiUsers } from "react-icons/fi";
import GlassCard from "../../components/common/GlassCard.jsx";
import { DashboardHeading } from "../../components/dashboard/DashboardUI.jsx";
import { useCreateVisitor } from "../../hooks/visitors/useCreateVisitor.js";

const initialForm = { name: "", email: "", phone: "", purpose: "" };

export default function CreateVisitor() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialForm);
  const createVisitor = useCreateVisitor();
  const loading = createVisitor.isPending;

  const handleChange = (event) => setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const data = await createVisitor.mutateAsync({ ...formData, name: formData.name.trim(), email: formData.email.trim().toLowerCase(), phone: formData.phone.trim(), purpose: formData.purpose.trim() });
      toast.success(data.message || "Visitor added successfully");
      navigate("/dashboard/visitors");
    } catch (error) {
      toast.error(error.response?.data?.message || "Visitor could not be added");
    }
  };

  return <div className="space-y-6">
    <DashboardHeading eyebrow="VISITOR OPERATIONS" title="Add a visitor" description="Create a visitor record with contact details and the reason for their visit." action={<Link to="/dashboard/visitors" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-slate-300 hover:bg-white/[0.04]"><FiArrowLeft /> Back to visitors</Link>} />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.75fr)]">
      <GlassCard className="p-5 sm:p-7">
        <div className="mb-6 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-300"><FiUser /></span><div><h2 className="font-semibold text-white">Visitor information</h2><p className="mt-1 text-xs text-slate-500">Fields marked * are required.</p></div></div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Full name *</span><span className="relative block"><FiUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input name="name" value={formData.name} onChange={handleChange} required maxLength={120} autoComplete="name" placeholder="Visitor name" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></span></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Email address *</span><span className="relative block"><FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input type="email" name="email" value={formData.email} onChange={handleChange} required autoComplete="email" placeholder="name@example.com" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></span></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Phone number *</span><span className="relative block"><FiPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input type="tel" name="phone" value={formData.phone} onChange={handleChange} required autoComplete="tel" placeholder="10-digit mobile number" className="h-11 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /></span></label>
            <div className="rounded-xl border border-white/[0.06] bg-slate-950/30 p-3"><p className="flex items-center gap-2 text-xs font-medium text-slate-300"><FiCalendar className="text-indigo-300" /> Visit status</p><p className="mt-2 text-xs text-amber-300">Pending</p><p className="mt-1 text-[10px] text-slate-600">Status updates when the visitor is checked in or out.</p></div>
          </div>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Visit purpose *</span><textarea name="purpose" value={formData.purpose} onChange={handleChange} required maxLength={500} rows={4} placeholder="Meeting, delivery, interview…" className="w-full resize-y rounded-xl border border-white/[0.08] bg-slate-950/60 px-3.5 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500/50" /><span className="mt-1 block text-right text-[10px] text-slate-600">{formData.purpose.length}/500</span></label>
          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:justify-end"><Link to="/dashboard/visitors" className="inline-flex h-10 items-center justify-center rounded-xl border border-white/[0.08] px-4 text-sm text-slate-400 hover:bg-white/[0.04]">Cancel</Link><button type="submit" disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50">{loading ? "Adding visitor…" : <><FiUsers /> Add visitor record</>}</button></div>
        </form>
      </GlassCard>
      <div className="space-y-5">
        <div className="rounded-3xl border border-indigo-500/15 bg-gradient-to-br from-indigo-900/30 via-slate-900/80 to-indigo-950/20 p-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-300"><FiCheckCircle /></span><h2 className="mt-4 text-lg font-semibold text-white">What happens next?</h2><ul className="mt-4 space-y-3 text-xs leading-5 text-slate-400"><li className="flex gap-2"><span className="text-indigo-300">01</span> Visitor details are saved to your organization directory.</li><li className="flex gap-2"><span className="text-indigo-300">02</span> The entry starts as pending until staff records the visit.</li><li className="flex gap-2"><span className="text-indigo-300">03</span> Use check-in/check-out to keep the visit status current.</li></ul></div>
        <GlassCard className="p-5"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Live preview</p><div className="mt-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-500/10 text-sm font-semibold text-indigo-200">{formData.name ? formData.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() : "V"}</span><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-200">{formData.name || "Visitor name"}</span><span className="mt-1 block truncate text-xs text-slate-500">{formData.email || "visitor@email.com"}</span></span></div><p className="mt-4 line-clamp-3 text-xs leading-5 text-slate-500">{formData.purpose || "Visit purpose preview will appear here."}</p></GlassCard>
      </div>
    </div>
  </div>;
}
