import { FiArrowRight, FiCheckCircle, FiCreditCard, FiUserPlus, FiUsers } from "react-icons/fi";
import Container from "../common/Container.jsx";
import GlassCard from "../common/GlassCard.jsx";
import SectionTitle from "../common/SectionTitle.jsx";
import Reveal from "../common/Reveal.jsx";

const steps = [
  { icon: <FiUserPlus />, label: "Find & request", detail: "A visitor finds the company in the directory, then requests a date with a visit purpose." },
  { icon: <FiCheckCircle />, label: "Review", detail: "An organization admin or employee reviews and approves or rejects it." },
  { icon: <FiCreditCard />, label: "Issue pass", detail: "An approved appointment can receive a digital pass with a QR code." },
  { icon: <FiUsers />, label: "Check in", detail: "Security verifies the pass and records the visitor arrival." }
];

const WorkflowShowcase = () => (
  <section id="workflow" className="section-space scroll-mt-28">
    <Container>
      <SectionTitle title="One clear visitor journey" subtitle="From appointment request to gate check-in, each step has a place in the workflow." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => (
          <Reveal key={step.label} delay={index * 0.08}>
          <GlassCard className="group h-full p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:bg-white/[0.045]">
            <div className="flex items-center justify-between">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-xl text-cyan-300">{step.icon}</span>
              <span className="text-sm font-semibold tracking-[0.2em] text-slate-500">0{index + 1}</span>
            </div>
            <h3 className="mt-6 text-xl font-semibold text-white">{step.label}</h3>
            <p className="mt-3 leading-7 text-slate-400">{step.detail}</p>
            {index < steps.length - 1 && <FiArrowRight aria-hidden="true" className="mt-5 hidden text-cyan-300/70 xl:block" />}
          </GlassCard>
          </Reveal>
        ))}
      </div>
    </Container>
  </section>
);

export default WorkflowShowcase;
