import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { FiArrowUpRight } from "react-icons/fi";
import GlassCard from "../common/GlassCard.jsx";

const palette = ["#6366f1", "#818cf8", "#4f46e5", "#a5b4fc"];

export function DashboardHeading({ eyebrow = "WORKSPACE OVERVIEW", title, description, action }) {
  return <div className="mb-1 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">{eyebrow}</p>
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{description}</p>
    </div>
    {action}
  </div>;
}

export function StatCard({ title, value, icon, note, accent = "violet" }) {
  const tones = {
    violet: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/20",
    cyan: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/20",
    emerald: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/20",
    amber: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/20",
  };
  return <GlassCard className="group p-5 sm:p-6">
    <div className="flex items-start justify-between gap-4">
      <div><p className="text-sm font-medium text-slate-400">{title}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p></div>
      <span className={`ui-card-icon grid h-11 w-11 place-items-center rounded-2xl text-xl ring-1 ${tones[accent]}`}>{icon}</span>
    </div>
    {note && <p className="mt-4 border-t border-white/[0.06] pt-3 text-xs text-slate-500">{note}</p>}
  </GlassCard>;
}

export function MetricChart({ title, description, data, emptyMessage = "Analytics will appear when records are available." }) {
  const hasData = data.some((item) => item.value > 0);
  return <GlassCard className="p-5 sm:p-6">
    <div className="mb-3"><h2 className="text-lg font-semibold text-white">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>
    {hasData ? <div className="h-64 min-w-0 pt-2">
      <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ top: 4, right: 18, bottom: 4, left: 8 }} barCategoryGap={18}>
        <CartesianGrid horizontal={false} stroke="rgba(148,163,184,.12)" />
        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} allowDecimals={false} />
        <YAxis type="category" dataKey="name" width={112} axisLine={false} tickLine={false} tick={{ fill: "#cbd5e1", fontSize: 12 }} />
        <Tooltip cursor={{ fill: "rgba(99,102,241,.08)" }} contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, color: "#f8fafc" }} itemStyle={{ color: "#a5b4fc" }} />
        <Bar dataKey="value" name="Records" radius={[0, 8, 8, 0]} maxBarSize={24}>
          {data.map((entry, index) => <Cell key={entry.name} fill={palette[index % palette.length]} />)}
        </Bar>
      </BarChart></ResponsiveContainer>
    </div> : <div className="grid h-64 place-items-center text-center text-sm text-slate-500">{emptyMessage}</div>}
  </GlassCard>;
}

export function QuickLink({ to, icon, title, description, label = "Open" }) {
  return <Link to={to} className="ui-card ui-card--interactive group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-slate-900/70 p-4 transition hover:border-indigo-400/30 hover:bg-indigo-400/[0.05]">
    <span className="ui-card-icon grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-500/10 text-xl text-indigo-400">{icon}</span>
    <span className="min-w-0 flex-1"><span className="block font-medium text-white">{title}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span>
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition group-hover:text-indigo-300">{label} <FiArrowUpRight /></span>
  </Link>;
}

export function DashboardSection({ eyebrow, title, description, action, children, className = "" }) {
  return <section className={`ui-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-6 ${className}`}>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>{eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-300">{eyebrow}</p>}<h2 className="mt-1 text-lg font-semibold text-white">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>
      {action}
    </div>
    {children}
  </section>;
}

export function StatusBreakdown({ items }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const shades = { pending: "#fbbf24", approved: "#34d399", rejected: "#fb7185", active: "#6366f1", used: "#818cf8", expired: "#64748b" };
  return <div>
    <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
      {items.map((item) => <span key={item.label} style={{ width: total ? `${item.value / total * 100}%` : "0%", background: shades[item.label.toLowerCase()] || "#6366f1" }} />)}
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((item) => <div key={item.label} className="ui-card-tile rounded-2xl border border-white/[0.05] bg-slate-950/30 p-3"><p className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: shades[item.label.toLowerCase()] || "#6366f1" }} />{item.label}</p><p className="mt-2 text-xl font-semibold text-white">{item.value.toLocaleString()}</p></div>)}
    </div>
  </div>;
}

export function ActivityList({ items, emptyTitle = "Nothing here yet", emptyDescription = "New activity will show up here." }) {
  if (!items.length) return <div className="rounded-2xl border border-dashed border-white/[0.09] px-5 py-8 text-center"><p className="text-sm font-medium text-slate-300">{emptyTitle}</p><p className="mt-1 text-xs text-slate-500">{emptyDescription}</p></div>;
  return <div className="divide-y divide-white/[0.06]">
    {items.map((item) => <div key={item.id} className="ui-row flex items-start gap-3 rounded-xl px-2 py-3 first:pt-0 last:pb-0">
      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.status === "approved" || item.status === "active" ? "bg-emerald-400" : item.status === "rejected" || item.status === "expired" ? "bg-rose-400" : "bg-indigo-400"}`} />
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{item.title}</p><p className="mt-1 truncate text-xs text-slate-500">{item.description}</p></div>
      <div className="shrink-0 text-right"><span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium capitalize text-slate-300">{item.status || "recorded"}</span><p className="mt-2 text-[10px] text-slate-600">{item.date}</p></div>
    </div>)}
  </div>;
}
