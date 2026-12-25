import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiCheckCircle, FiClock, FiLock, FiMail, FiRefreshCw, FiShield } from "react-icons/fi";
import { useForgotPassword } from "../hooks/auth/useForgotPassword.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [resetUrl, setResetUrl] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const forgotMutation = useForgotPassword();
  const loading = forgotMutation.isPending;

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendLink = async (event) => {
    event.preventDefault();
    if (loading || cooldown > 0) return;
    setError("");
    try {
      const data = await forgotMutation.mutateAsync(email.trim().toLowerCase());
      setSent(true);
      setResetUrl(data.data?.devResetUrl || "");
      setCooldown(60);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "We could not send the reset email right now. Please try again shortly.");
    }
  };

  const maskedEmail = email.replace(/^(.{1,2}).*(@.*)$/, "$1•••$2");

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070a12] px-4 py-10 text-white sm:px-6">
    <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-indigo-600/[0.12] blur-[100px]" />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-violet-600/[0.08] blur-[110px]" />
    <div className="relative w-full max-w-md">
      <Link to="/" className="mb-6 inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold shadow-lg shadow-indigo-950/40">V</span><span className="text-sm font-semibold tracking-tight text-slate-100">VisitFlow</span></Link>

      <section className="overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0d111c]/95 p-5 shadow-[0_30px_90px_rgba(0,0,0,.45)] backdrop-blur-xl sm:p-8">
        {!sent ? <>
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/15 bg-indigo-500/[0.08] text-xl text-indigo-300"><FiLock /></div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-300">Account recovery</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Forgot password?</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">Enter the email linked to your VisitFlow account. We’ll send a secure link to reset your password.</p>

          <form onSubmit={sendLink} className="mt-7 space-y-4">
            <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300">Email address</label>
            <div className="relative"><FiMail aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-slate-500" /><input id="reset-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-xl border border-white/[0.09] bg-slate-950/65 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-400/50 focus:ring-4 focus:ring-indigo-500/[0.08]" /></div>
            {error && <p role="alert" className="rounded-xl border border-rose-400/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs leading-5 text-rose-200">{error}</p>}
            <button type="submit" disabled={loading || cooldown > 0 || !email.trim()} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-55">{loading ? <><FiRefreshCw className="animate-spin" /> Sending secure link…</> : cooldown > 0 ? <><FiClock /> Try again in {cooldown}s</> : "Send reset link"}</button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3"><FiShield className="mt-0.5 shrink-0 text-sm text-indigo-300" /><p className="text-[11px] leading-5 text-slate-500">For your security, reset links expire after 15 minutes and can only be used once.</p></div>
        </> : <div className="py-2 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.07] text-2xl text-emerald-300"><FiCheckCircle /></span>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">Request received</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">Check your inbox</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-400">If an account matches <span className="font-medium text-slate-200">{maskedEmail}</span>, a secure reset link will arrive shortly. Check spam too.</p>
          <div className="mt-6 rounded-xl border border-white/[0.06] bg-slate-950/45 p-3 text-left"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Next steps</p><ol className="mt-2 space-y-2 text-xs leading-5 text-slate-400"><li><span className="mr-2 text-indigo-300">01</span>Open the email from VisitFlow.</li><li><span className="mr-2 text-indigo-300">02</span>Use the reset link within 15 minutes.</li><li><span className="mr-2 text-indigo-300">03</span>Choose a new password to sign in.</li></ol></div>
          {resetUrl && <a href={resetUrl} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500">Open reset page</a>}
          <button type="button" onClick={() => { setSent(false); setError(""); }} disabled={cooldown > 0} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] text-xs font-semibold text-slate-300 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"><FiRefreshCw />{cooldown > 0 ? `Resend available in ${cooldown}s` : "Try another email"}</button>
        </div>}
      </section>

      <Link to="/login" className="mx-auto mt-5 inline-flex w-full items-center justify-center gap-2 py-2 text-xs font-medium text-slate-500 transition hover:text-indigo-300"><FiArrowLeft /> Back to sign in</Link>
      <p className="mt-6 text-center text-[10px] leading-5 text-slate-600">Need help accessing your account? Contact your organization administrator.</p>
    </div>
  </main>;
}
