import { FiCheck, FiClock, FiLock, FiShield } from "react-icons/fi";
import Container from "../common/Container.jsx";
import GlassCard from "../common/GlassCard.jsx";
import SectionTitle from "../common/SectionTitle.jsx";
import Reveal from "../common/Reveal.jsx";

const controls = [
  { icon: <FiLock />, title: "Protected API access", text: "Authenticated endpoints check the current signed-in account." },
  { icon: <FiShield />, title: "Role checks", text: "Restricted routes and operations apply role checks on the backend." },
  { icon: <FiCheck />, title: "Pass verification", text: "Security can verify issued passes by QR scan or manual code." },
  { icon: <FiClock />, title: "Visit validity", text: "Pass validity is checked during check-in against its visit end time." }
];

const SecurityOverview = () => (
  <section id="security" className="section-space scroll-mt-28">
    <Container>
      <SectionTitle title="Designed around clear access steps" subtitle="The product connects authenticated workspaces, role checks, visitor passes, and recorded gate activity." />
      <div className="grid items-stretch gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Reveal className="h-full">
        <GlassCard className="relative flex min-h-[340px] flex-col justify-between overflow-hidden p-7 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/20 sm:p-9">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-sm text-cyan-200"><FiShield /> Access workflow</span>
            <h3 className="mt-6 max-w-md text-3xl font-bold leading-tight text-white">A pass is part of a visit, not a profile shortcut.</h3>
            <p className="mt-4 max-w-md leading-7 text-slate-400">Visitors request a visit, an organization reviews it, and security records entry using an issued pass.</p>
          </div>
          <div className="relative mt-8 flex flex-wrap gap-2 text-xs font-medium text-slate-300">
            {["Request", "Approval", "Pass", "Check-in"].map((step) => <span key={step} className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">{step}</span>)}
          </div>
        </GlassCard>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {controls.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.07}>
            <GlassCard className="h-full p-5 transition duration-300 hover:-translate-y-1 hover:border-indigo-300/20 hover:bg-white/[0.045] sm:p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-lg text-indigo-300">{item.icon}</span>
              <h3 className="mt-4 font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{item.text}</p>
            </GlassCard>
            </Reveal>
          ))}
        </div>
      </div>
    </Container>
  </section>
);

export default SecurityOverview;
