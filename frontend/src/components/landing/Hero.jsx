import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowDown, FiShield } from "react-icons/fi";
import visitorPassImg from "../../assets/visitor-pass.png";
import Container from "../common/Container.jsx";
import LetterReveal from "../common/LetterReveal.jsx";

const MotionLink = motion.create(Link);

export default function Hero() {
  const reduceMotion = useReducedMotion();
  const rise = (delay = 0) => reduceMotion ? {} : {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] },
  };

  return (
    <section id="hero" className="relative isolate flex min-h-[min(900px,100svh)] items-center overflow-hidden pb-16 pt-32 sm:pb-20 sm:pt-36 lg:pt-40">
      <div aria-hidden="true" className="hero-orb hero-orb-cyan pointer-events-none absolute -top-40 left-1/2 -z-10 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-cyan-500/[0.12] blur-[120px] sm:h-[720px] sm:w-[720px]" />
      <div aria-hidden="true" className="hero-orb hero-orb-indigo pointer-events-none absolute -bottom-64 right-[-12rem] -z-10 h-[420px] w-[420px] rounded-full bg-indigo-600/[0.12] blur-[120px]" />
      <Container>
        <div className="relative z-10 grid items-center gap-12 lg:grid-cols-[1.08fr_.92fr] lg:gap-16">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <motion.div {...rise(0.05)} className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-4 py-2.5 text-xs font-semibold tracking-wide text-cyan-200 shadow-[0_0_32px_rgba(34,211,238,.08)] sm:text-sm">
              <span className="relative grid h-2 w-2 place-items-center"><span className="absolute h-2 w-2 animate-ping rounded-full bg-cyan-300/60" /><span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300" /></span>
              <FiShield aria-hidden="true" /> One workspace for every visit
            </motion.div>

            <h1 className="max-w-4xl text-[clamp(2.7rem,7vw,5.4rem)] font-black leading-[1.04] tracking-[-0.055em] text-white">
              <span className="block"><LetterReveal text="Smart Visitor" /></span>
              <span className="block"><LetterReveal text="Management" delay={0.28} /></span>
              <span className="hero-gradient-text block"><LetterReveal text="System" delay={0.52} /></span>
            </h1>

            <motion.p {...rise(0.95)} className="mt-7 max-w-xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
              Keep appointment requests, digital passes, and gate activity connected in one clear visitor management workspace.
            </motion.p>

            <motion.div {...rise(1.08)} className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
              <MotionLink to="/organizations" whileHover={reduceMotion ? undefined : { y: -2, scale: 1.025 }} whileTap={reduceMotion ? undefined : { scale: 0.98 }} className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-cyan-500/20 transition-shadow hover:shadow-cyan-400/30">
                Find an organization <span className="transition-transform duration-300 group-hover:translate-x-1"><FiArrowDown /></span>
              </MotionLink>
              <motion.a href="#features" whileHover={reduceMotion ? undefined : { y: -2 }} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-6 py-3 font-semibold text-slate-200 transition-colors hover:border-cyan-300/20 hover:bg-white/[0.07]">
                Explore features <FiArrowDown aria-hidden="true" className="text-cyan-300" />
              </motion.a>
            </motion.div>

            <motion.div {...rise(1.2)} className="mt-10 grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
              {["Appointment requests", "QR visitor passes", "Gate check-in/out"].map((label, index) => (
                <div key={label} className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3 text-xs font-medium text-slate-300 backdrop-blur-sm sm:text-[11px] lg:text-xs">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-cyan-400/[0.09] text-[10px] font-bold text-cyan-200">0{index + 1}</span>{label}
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div {...rise(0.42)} className="relative mx-auto w-full max-w-[440px] lg:max-w-[500px]">
            <div aria-hidden="true" className="absolute inset-[12%] rounded-full bg-cyan-400/[0.12] blur-[80px]" />
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -9, 0], rotate: [0, 0.5, 0] }}
              transition={reduceMotion ? undefined : { duration: 7, repeat: Infinity, ease: "easeInOut" }}
              className="relative"
            >
              <div className="absolute inset-4 rounded-[2rem] border border-cyan-300/15 bg-slate-900/40 shadow-[0_30px_100px_rgba(6,182,212,.12)] backdrop-blur-sm" />
              <img src={visitorPassImg} alt="Digital visitor pass preview" fetchPriority="high" className="relative z-10 h-auto w-full object-contain drop-shadow-[0_30px_55px_rgba(0,0,0,.32)]" />
              <motion.div {...rise(1.1)} className="absolute -bottom-2 left-0 z-20 flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/90 p-3.5 shadow-2xl backdrop-blur-xl sm:-left-8 sm:p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/10 text-lg text-emerald-300"><FiShield /></span>
                <span><span className="block text-xs font-semibold text-white">Access verified</span><span className="mt-1 block text-[10px] text-slate-400">Pass checked at the gate</span></span>
                <span className="ml-2 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.7)]" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
