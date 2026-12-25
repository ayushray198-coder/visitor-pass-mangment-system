import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet, matchPath, useLocation } from "react-router-dom";
import {
  FiBriefcase, FiCalendar, FiCreditCard, FiHome, FiLogIn,
  FiLogOut, FiMoreHorizontal, FiUser, FiUserPlus, FiUsers, FiClipboard, FiSettings,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext.jsx";
import { setMoreMenuOpen, toggleMoreMenu } from "../store/slices/dashboardUiSlice.js";
import { prefetchDashboardRoute } from "../utils/prefetchDashboardRoute.js";

const roleLinks = {
  visitor: [
    { section: "Overview", name: "Dashboard", path: "/dashboard", icon: <FiHome /> },
    { section: "Visits", name: "Create request", path: "/dashboard/create-appointment", icon: <FiCalendar /> },
    { section: "Visits", name: "My requests", path: "/dashboard/appointments", icon: <FiClipboard /> },
    { section: "Visits", name: "Passes", path: "/dashboard/passes", icon: <FiCreditCard /> },
    { section: "Account", name: "Organization", path: "/create-organization", icon: <FiBriefcase /> },
  ],
  admin: [
    { section: "Overview", name: "Dashboard", path: "/dashboard/admin", icon: <FiHome /> },
    { section: "People", name: "Manage users", path: "/dashboard/manage-users", icon: <FiUsers /> },
    { section: "People", name: "Create staff", path: "/dashboard/create-staff", icon: <FiUserPlus /> },
    { section: "People", name: "Organization settings", path: "/dashboard/organization-settings", icon: <FiSettings /> },
    { section: "Operations", name: "Visitors", path: "/dashboard/visitors", icon: <FiUsers /> },
    { section: "Operations", name: "Appointments", path: "/dashboard/appointments", icon: <FiCalendar /> },
    { section: "Operations", name: "Passes", path: "/dashboard/passes", icon: <FiCreditCard /> },
    { section: "Operations", name: "Check logs", path: "/dashboard/check-logs", icon: <FiClipboard /> },
  ],
  employee: [
    { section: "Overview", name: "Dashboard", path: "/dashboard/employee", icon: <FiHome /> },
    { section: "Workspace", name: "Visitors", path: "/dashboard/visitors", icon: <FiUsers /> },
    { section: "Workspace", name: "Appointments", path: "/dashboard/appointments", icon: <FiCalendar /> },
    { section: "Workspace", name: "Passes", path: "/dashboard/passes", icon: <FiCreditCard /> },
  ],
  security: [
    { section: "Overview", name: "Dashboard", path: "/dashboard/security", icon: <FiHome /> },
    { section: "Access control", name: "Check-in", path: "/dashboard/check-in", icon: <FiLogIn /> },
    { section: "Access control", name: "Check-out", path: "/dashboard/check-out", icon: <FiLogOut /> },
    { section: "Access control", name: "Check logs", path: "/dashboard/check-logs", icon: <FiClipboard /> },
  ],
};

const mobilePrimaryNames = {
  visitor: ["Dashboard", "Create request", "My requests", "Passes"],
  admin: ["Dashboard", "Visitors", "Appointments", "Passes"],
  employee: ["Dashboard", "Visitors", "Appointments", "Passes"],
  security: ["Dashboard", "Check-in", "Check-out", "Check logs"],
};

const mobileLabels = {
  Dashboard: "Home",
  "Create request": "Request",
  "My requests": "Requests",
  Visitors: "Visitors",
  Appointments: "Visits",
  Passes: "Passes",
  "Check-in": "Check-in",
  "Check-out": "Check-out",
  "Check logs": "Logs",
};

export default function DashboardLayout() {
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, logout } = useAuth();
  const moreOpen = useSelector((state) => state.dashboardUi.moreMenuOpen);
  useEffect(() => {
    dispatch(setMoreMenuOpen(false));
  }, [dispatch, location.pathname]);
  const links = roleLinks[user?.role] || [];
  const isActive = (link) => matchPath({ path: link.path, end: link.name === "Dashboard" }, location.pathname) !== null;
  const navGroups = links.reduce((groups, link) => {
    const existing = groups.find((group) => group.section === link.section);
    if (existing) existing.links.push(link);
    else groups.push({ section: link.section, links: [link] });
    return groups;
  }, []);
  const primaryNames = mobilePrimaryNames[user?.role] || [];
  const mobileLinks = primaryNames.map((name) => links.find((link) => link.name === name)).filter(Boolean);
  const moreLinks = links.filter((link) => !primaryNames.includes(link.name));
  const moreActive = moreLinks.some((link) => isActive(link));
  const activeLink = links.find(isActive);
  const pageTitle = activeLink?.name || "Dashboard";
  const initials = (user?.name || "User").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  const logoutHandler = async () => {
    await logout();
  };

  return <div className="min-h-screen bg-[#080b14] text-white">
    {moreOpen && <button type="button" aria-label="Close more navigation" onClick={() => dispatch(setMoreMenuOpen(false))} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />}

    <aside className="fixed inset-y-0 left-0 z-50 hidden h-dvh w-[276px] flex-col border-r border-white/[0.07] bg-[#0b0f19] shadow-2xl shadow-black/30 lg:flex">
      <div className="flex h-[86px] shrink-0 items-center border-b border-white/[0.06] px-5">
        <Link to={user?.role === "visitor" ? "/dashboard" : `/dashboard/${user?.role || "admin"}`} className="flex items-center gap-3 rounded-xl focus-visible:outline-indigo-400">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-lg font-bold shadow-lg shadow-indigo-950/40">V</span>
          <span><span className="block text-base font-semibold tracking-tight text-white">VisitFlow</span><span className="mt-0.5 block text-[11px] capitalize text-slate-500">{user?.role || "Workspace"} workspace</span></span>
        </Link>
      </div>
      <nav aria-label="Dashboard navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.map(({ section, links: sectionLinks }) => <div key={section}><p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">{section}</p><div className="space-y-1">{sectionLinks.map((link) => {
          const active = isActive(link);
          return <Link key={link.path} to={link.path} onMouseEnter={() => { void prefetchDashboardRoute(link.path); }} onFocus={() => { void prefetchDashboardRoute(link.path); }} aria-current={active ? "page" : undefined} className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition ${active ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/30" : "text-slate-400 hover:bg-white/[0.045] hover:text-slate-100"}`}><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[17px] transition ${active ? "bg-white/10 text-white" : "text-slate-500 group-hover:text-indigo-300"}`}>{link.icon}</span><span className="flex-1">{link.name}</span>{active && <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,.7)]" />}</Link>;
        })}</div></div>)}
      </nav>
      <div className="shrink-0 border-t border-white/[0.06] p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-indigo-400/20 bg-indigo-500/10 text-xs font-semibold text-indigo-200">{initials}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-200">{user?.name || "Workspace user"}</p><p className="mt-1 truncate text-[10px] text-slate-500">{user?.email || user?.role || "Signed in"}</p></div><span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" title="Signed in" /></div>
        <button type="button" onClick={logoutHandler} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-xs font-medium text-slate-400 transition hover:bg-red-500/[0.08] hover:text-red-300"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white/[0.04] text-base"><FiLogOut /></span>Sign out</button>
      </div>
    </aside>

    <div className="min-w-0 lg:ml-[276px]">
      <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between border-b border-white/[0.07] bg-[#0b0f19]/90 px-4 backdrop-blur-xl sm:min-h-[76px] sm:px-6 xl:px-8">
        <div className="min-w-0"><p className="truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-indigo-300 sm:text-[10px]">{user?.role || "Workspace"}</p><h1 className="mt-0.5 truncate text-base font-semibold text-white sm:text-lg">{pageTitle}</h1></div>
        <Link to="/dashboard/profile" aria-label="Open your profile and account settings" className="group flex min-w-0 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-1.5 transition hover:border-indigo-400/20 hover:bg-indigo-500/[0.05] sm:gap-3 sm:px-3 sm:py-2"><span className="hidden min-w-0 text-right sm:block"><span className="block max-w-32 truncate text-xs font-medium text-slate-200">{user?.name || "Your profile"}</span><span className="mt-1 block text-[10px] capitalize text-slate-500">{user?.role || "Account"}</span></span><span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-[11px] font-semibold text-indigo-200 ring-1 ring-indigo-400/20 transition group-hover:bg-indigo-500/20 sm:h-10 sm:w-10"><FiUser />{user?.isActive !== false && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0b0f19] bg-emerald-400" />}</span></Link>
      </header>
      <main className="mx-auto max-w-[1500px] p-3 pb-28 sm:p-6 sm:pb-28 lg:pb-8 xl:p-8"><Outlet /></main>
    </div>

    <nav aria-label="Mobile navigation" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-[24px] border border-white/[0.1] bg-[#101522]/95 px-2 pb-2 pt-2 shadow-[0_18px_55px_rgba(0,0,0,.52),0_4px_20px_rgba(79,70,229,.14)] ring-1 ring-white/[0.025] backdrop-blur-2xl lg:hidden" style={{ bottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}>
      <div className="relative flex items-stretch justify-around">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        {mobileLinks.map((link) => {
          const active = isActive(link);
          return <Link key={link.path} to={link.path} onTouchStart={() => { void prefetchDashboardRoute(link.path); }} onClick={() => dispatch(setMoreMenuOpen(false))} aria-label={link.name} aria-current={active ? "page" : undefined} className={`group flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[18px] px-0.5 transition duration-200 active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-300 ${active ? "bg-gradient-to-b from-indigo-400/[0.16] to-indigo-500/[0.06] text-indigo-200 shadow-[inset_0_1px_0_rgba(165,180,252,.18)]" : "text-slate-500 hover:bg-white/[0.045] hover:text-slate-200"}`}><span className={`grid h-7 w-10 place-items-center rounded-xl text-[19px] transition ${active ? "bg-indigo-400/[0.1] text-indigo-200 drop-shadow-[0_0_8px_rgba(129,140,248,.25)]" : "group-hover:text-slate-200"}`}>{link.icon}</span><span className={`max-w-full truncate px-1 text-[9px] font-medium ${active ? "text-indigo-100" : "text-slate-500 group-hover:text-slate-300"}`}>{mobileLabels[link.name] || link.name}</span></Link>;
        })}
        <button type="button" aria-expanded={moreOpen} aria-label="More navigation and account" onClick={() => dispatch(toggleMoreMenu())} className={`group flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[18px] px-0.5 transition duration-200 active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-300 ${moreOpen || moreActive ? "bg-gradient-to-b from-indigo-400/[0.16] to-indigo-500/[0.06] text-indigo-200 shadow-[inset_0_1px_0_rgba(165,180,252,.18)]" : "text-slate-500 hover:bg-white/[0.045] hover:text-slate-200"}`}><span className={`grid h-7 w-10 place-items-center rounded-xl text-[20px] ${moreOpen || moreActive ? "bg-indigo-400/[0.1] text-indigo-200" : "group-hover:text-slate-200"}`}><FiMoreHorizontal /></span><span className={`text-[9px] font-medium ${moreOpen || moreActive ? "text-indigo-100" : "text-slate-500 group-hover:text-slate-300"}`}>More</span></button>
      </div>
    </nav>

    {moreOpen && <section aria-label="More pages and account" className="fixed left-3 right-3 z-[60] rounded-2xl border border-white/[0.09] bg-[#111724] p-3 shadow-2xl shadow-black/50 lg:hidden" style={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }}><div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.03] p-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500/10 text-xs font-semibold text-indigo-200">{initials}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-200">{user?.name || "Workspace user"}</span><span className="mt-0.5 block truncate text-[10px] capitalize text-slate-500">{user?.role || "Signed in"}</span></span><button type="button" onClick={logoutHandler} className="rounded-lg border border-rose-400/10 px-3 py-2 text-[10px] font-semibold text-rose-300">Sign out</button></div>{moreLinks.length > 0 && <><p className="px-2 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">More pages</p><div className="grid grid-cols-2 gap-2">{moreLinks.map((link) => <Link key={link.path} to={link.path} onTouchStart={() => { void prefetchDashboardRoute(link.path); }} onMouseEnter={() => { void prefetchDashboardRoute(link.path); }} onClick={() => dispatch(setMoreMenuOpen(false))} aria-current={isActive(link) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-xs font-medium transition ${isActive(link) ? "border-indigo-400/20 bg-indigo-500/10 text-indigo-200" : "border-white/[0.05] text-slate-300 hover:bg-white/[0.04]"}`}><span className="text-base text-indigo-300">{link.icon}</span>{link.name}</Link>)}</div></>}</section>}
  </div>;
}
