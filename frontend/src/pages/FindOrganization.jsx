import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowRight, FiBriefcase, FiCalendar, FiInfo, FiMapPin, FiSearch, FiShield } from "react-icons/fi";
import Navbar from "../components/common/Navbar.jsx";
import Footer from "../components/common/Footer.jsx";
import Container from "../components/common/Container.jsx";
import Reveal from "../components/common/Reveal.jsx";
import { useOrganizations } from "../hooks/organizations/useOrganizations.js";
import { useAuth } from "../context/AuthContext.jsx";

const steps = [
  { icon: <FiBriefcase />, title: "Find the company", detail: "Search the organization name or open the visit link shared by the company." },
  { icon: <FiCalendar />, title: "Send your request", detail: "Choose a date and time, then tell the company why you need to visit." },
  { icon: <FiShield />, title: "Wait for approval", detail: "The company reviews your request. Once approved, your pass appears in your account." },
];

export default function FindOrganization() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token, user } = useAuth();
  const [input, setInput] = useState(() => searchParams.get("search") || "");
  const [search, setSearch] = useState(() => searchParams.get("search") || "");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 250);
    return () => clearTimeout(timer);
  }, [input]);

  const organizationsQuery = useOrganizations({ search });
  const organizations = organizationsQuery.data?.data || [];
  const returnTo = (id) => `/dashboard/create-appointment?organizationId=${encodeURIComponent(id)}`;

  const requestVisit = (organization) => {
    if (!token) {
      navigate(`/signup?organizationId=${encodeURIComponent(organization._id)}`);
      return;
    }
    if (user?.role !== "visitor") {
      toast.error("Use a visitor account to request a company visit.");
      return;
    }
    navigate(returnTo(organization._id));
  };

  const error = organizationsQuery.error?.response?.data?.message || "Company directory could not be loaded. Try again.";

  return <main className="min-h-screen overflow-hidden">
    <Navbar />
    <section className="relative pb-16 pt-36 sm:pb-20 sm:pt-40">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 -z-10 h-80 w-[min(90vw,900px)] -translate-x-1/2 rounded-full bg-cyan-500/[0.08] blur-[110px]" />
      <Container>
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-400/15 bg-cyan-400/[0.06] px-3.5 py-2 text-xs font-semibold tracking-wide text-cyan-200"><FiBriefcase /> VISITOR PORTAL</p>
          <h1 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">Who are you visiting?</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">Find the company you want to visit, send a request with your preferred time, then track approval and your entry pass here.</p>
        </Reveal>

        <Reveal delay={0.08} className="mx-auto mt-9 max-w-2xl">
          <label className="relative block">
            <span className="sr-only">Search organizations by name</span>
            <FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search a company or organization" className="h-14 w-full rounded-2xl border border-white/10 bg-slate-900/80 pl-12 pr-4 text-sm text-white shadow-xl shadow-black/10 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40 focus:ring-4 focus:ring-cyan-300/[0.06]" />
          </label>
          <p className="mt-2 px-1 text-xs text-slate-500">If the company sent you a VisitFlow link, open it to go straight to their visit request.</p>
        </Reveal>

        <div className="mx-auto mt-10 max-w-5xl">
          <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">DIRECTORY</p><h2 className="mt-1 text-xl font-semibold text-white">Available organizations</h2></div><span className="text-xs text-slate-500">{organizationsQuery.isLoading ? "Searching…" : `${organizations.length} found`}</span></div>

          {organizationsQuery.isError ? <div role="alert" className="rounded-2xl border border-rose-400/15 bg-rose-400/[0.05] p-5 text-sm text-rose-200">{error}<button type="button" onClick={() => organizationsQuery.refetch()} className="ml-3 underline">Try again</button></div>
            : organizationsQuery.isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025]" />)}</div>
              : organizations.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{organizations.map((organization, index) => <Reveal key={organization._id} delay={index * 0.035}>
                <article className="flex h-full flex-col rounded-2xl border border-white/[0.08] bg-slate-900/65 p-5 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/25 hover:bg-slate-900">
                  <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.04] text-lg font-bold text-cyan-200">{organization.logo ? <img src={organization.logo} alt="" className="h-full w-full object-cover" /> : organization.name?.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><h3 className="truncate font-semibold text-white">{organization.name}</h3><p className="mt-1 text-[11px] text-slate-500">Visit requests available</p></div></div>
                  <p className="mt-4 flex-1 text-xs leading-5 text-slate-400">Choose this organization to share your visit details and request an appointment with its team.</p>
                  <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-slate-500"><FiMapPin className="mt-1 shrink-0 text-cyan-300" />{organization.address || "Location details are shared by the company after approval."}</p>
                  {organization.visitorInstructions && <p className="mt-2 flex items-start gap-2 text-[11px] leading-5 text-slate-400"><FiInfo className="mt-1 shrink-0 text-indigo-300" />{organization.visitorInstructions}</p>}
                  <button type="button" disabled={Boolean(token && user?.role !== "visitor")} onClick={() => requestVisit(organization)} className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500">{token && user?.role !== "visitor" ? "Visitor account required" : <>Request a visit <FiArrowRight /></>}</button>
                  {!token && <Link to={`/login?returnTo=${encodeURIComponent(returnTo(organization._id))}`} className="mt-3 text-center text-xs font-medium text-slate-500 transition hover:text-cyan-200">Already have an account? Sign in</Link>}
                </article>
              </Reveal>)}</div>
                : <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-indigo-500/10 text-lg text-indigo-300"><FiBriefcase /></span><h3 className="mt-4 font-semibold text-white">{search ? "No matching company" : "No organizations listed yet"}</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">{search ? "Check the company name or ask their host to share the exact VisitFlow invite link." : "Ask your host or company reception for their VisitFlow invite link. A company administrator can also register the organization here."}</p><Link to="/signup" className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-300/20 hover:bg-white/[0.04]">Set up an organization <FiArrowRight /></Link></div>}
        </div>

        <div className="mx-auto mt-16 max-w-5xl border-t border-white/[0.06] pt-10"><div className="mb-6 text-center"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">HOW IT WORKS</p><h2 className="mt-2 text-2xl font-bold text-white">From company to confirmed visit</h2></div><div className="grid gap-4 md:grid-cols-3">{steps.map((step, index) => <Reveal key={step.title} delay={index * 0.08}><div className="h-full rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5"><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/[0.08] text-lg text-cyan-200">{step.icon}</span><span className="font-mono text-xs text-slate-600">0{index + 1}</span></div><h3 className="mt-5 font-semibold text-white">{step.title}</h3><p className="mt-2 text-xs leading-5 text-slate-400">{step.detail}</p></div></Reveal>)}</div></div>
        <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-indigo-400/10 bg-indigo-500/[0.045] p-4 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-5"><div><p className="text-sm font-semibold text-indigo-100">Are you setting up visits for your company?</p><p className="mt-1 text-xs leading-5 text-slate-400">Create an account, register your organization, and your team can review incoming requests.</p></div><Link to="/signup" className="mt-4 inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-cyan-200 hover:text-white sm:mt-0">Create company workspace <FiArrowRight /></Link></div>
      </Container>
    </section>
    <Footer />
  </main>;
}
