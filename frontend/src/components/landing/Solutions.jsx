import { FiActivity, FiCalendar, FiShield, FiUsers } from "react-icons/fi";
import Container from "../common/Container.jsx";
import GlassCard from "../common/GlassCard.jsx";
import SectionTitle from "../common/SectionTitle.jsx";
import Reveal from "../common/Reveal.jsx";

const solutions = [
  { icon: <FiUsers />, eyebrow: "For workplace admins", title: "Keep requests moving", copy: "Review appointments, manage staff access, and keep visitor records connected to your organization." },
  { icon: <FiCalendar />, eyebrow: "For employees", title: "Prepare for a visit", copy: "Create appointment requests and see the requests and passes available to your role." },
  { icon: <FiShield />, eyebrow: "For security teams", title: "Verify at the entrance", copy: "Use QR scanning or manual pass codes to check visitors in and out, then review check logs." },
  { icon: <FiActivity />, eyebrow: "For visitors", title: "Know what happens next", copy: "Submit an appointment request, follow its status, and open a pass when one is issued." }
];

const Solutions = () => (
  <section id="solutions" className="section-space scroll-mt-28">
    <Container>
      <SectionTitle title="A focused workspace for every role" subtitle="VisitFlow brings the current visitor request, approval, pass, and gate workflows into role-specific views." />
      <div className="grid gap-4 md:grid-cols-2">
        {solutions.map((item, index) => (
          <Reveal key={item.title} className={index === 0 ? "md:col-span-2" : ""} delay={index * 0.08}>
          <GlassCard className="group relative min-h-56 overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:border-indigo-300/20 hover:bg-white/[0.045] sm:p-8">
            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-indigo-500/[0.08] blur-2xl" />
            <div className="relative flex h-full flex-col">
              <div className="flex items-center gap-3 text-sm font-medium text-cyan-300"><span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-lg">{item.icon}</span>{item.eyebrow}</div>
              <h3 className="mt-6 text-2xl font-semibold text-white">{item.title}</h3>
              <p className="mt-3 max-w-2xl leading-7 text-slate-400">{item.copy}</p>
            </div>
          </GlassCard>
          </Reveal>
        ))}
      </div>
    </Container>
  </section>
);

export default Solutions;
