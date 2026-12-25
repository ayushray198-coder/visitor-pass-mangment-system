import { Link } from "react-router-dom";
import { FiArrowRight, FiLogIn } from "react-icons/fi";
import Container from "../common/Container.jsx";
import GlassCard from "../common/GlassCard.jsx";
import Reveal from "../common/Reveal.jsx";

const FinalCTA = () => (
  <section className="px-4 pb-24 pt-8 sm:px-6 lg:pb-32">
    <Container>
      <Reveal>
      <GlassCard className="relative overflow-hidden rounded-3xl border-indigo-300/15 px-6 py-10 text-center transition duration-300 hover:border-indigo-300/25 sm:px-10 sm:py-14">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.08] via-transparent to-indigo-500/[0.12]" />
        <div className="relative mx-auto max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Start with your team</p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">Make the next visitor arrival easier to manage.</h2>
          <p className="mt-4 leading-7 text-slate-400">Create an account to explore appointment requests, passes, and role-based workspaces.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/signup" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-3 font-semibold text-white transition hover:brightness-110">Create account <FiArrowRight /></Link>
            <Link to="/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 font-semibold text-white transition hover:bg-white/[0.08]"><FiLogIn /> Sign in</Link>
          </div>
        </div>
      </GlassCard>
      </Reveal>
    </Container>
  </section>
);

export default FinalCTA;
