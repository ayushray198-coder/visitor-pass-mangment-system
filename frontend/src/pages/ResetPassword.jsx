import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiCheck, FiCheckCircle, FiEye, FiEyeOff, FiLock, FiShield } from "react-icons/fi";
import { useResetPassword } from "../hooks/auth/useResetPassword.js";

export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");
  const resetMutation = useResetPassword(token);
  const loading = resetMutation.isPending;

  const meetsLength = password.length >= 8;
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!meetsLength || !passwordsMatch || loading) return;
    setError("");
    try {
      await resetMutation.mutateAsync(password);
      setComplete(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "This reset link could not be used. Request a new link and try again.");
    }
  };

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070a12] px-4 py-10 text-white sm:px-6">
    <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-indigo-600/[0.12] blur-[100px]" />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-violet-600/[0.08] blur-[110px]" />
    <div className="relative w-full max-w-md">
      <Link to="/" className="mb-6 inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold shadow-lg shadow-indigo-950/40">V</span><span className="text-sm font-semibold tracking-tight text-slate-100">VisitFlow</span></Link>
      <section className="overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0d111c]/95 p-5 shadow-[0_30px_90px_rgba(0,0,0,.45)] backdrop-blur-xl sm:p-8">
        {complete ? <div className="py-3 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.07] text-2xl text-emerald-300"><FiCheckCircle /></span><p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">Password updated</p><h1 className="mt-2 text-2xl font-semibold tracking-tight">You’re all set</h1><p className="mt-3 text-sm leading-6 text-slate-400">Your password was changed and other signed-in sessions were ended.</p><Link to="/login" className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500">Continue to sign in</Link></div> : <>
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/15 bg-indigo-500/[0.08] text-xl text-indigo-300"><FiLock /></div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-300">Secure account recovery</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">Create a new password</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">Choose a strong password you don’t use for other accounts.</p>
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <label htmlFor="new-password" className="block text-xs font-medium text-slate-300">New password</label>
            <div className="relative"><FiLock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input id="new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="h-12 w-full rounded-xl border border-white/[0.09] bg-slate-950/65 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-400/50 focus:ring-4 focus:ring-indigo-500/[0.08]" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-white/[0.05] hover:text-slate-200">{showPassword ? <FiEyeOff /> : <FiEye />}</button></div>
            <label htmlFor="confirm-password" className="block pt-1 text-xs font-medium text-slate-300">Confirm new password</label>
            <input id="confirm-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the new password again" className="h-12 w-full rounded-xl border border-white/[0.09] bg-slate-950/65 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-400/50 focus:ring-4 focus:ring-indigo-500/[0.08]" />
            <div className="flex flex-wrap gap-2 text-[10px]"><span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${meetsLength ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : "border-white/[0.07] text-slate-500"}`}><FiCheck />At least 8 characters</span>{confirmPassword && <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${passwordsMatch ? "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300" : "border-amber-400/15 bg-amber-400/[0.06] text-amber-300"}`}>{passwordsMatch ? "Passwords match" : "Passwords do not match"}</span>}</div>
            {error && <div role="alert" className="rounded-xl border border-rose-400/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs leading-5 text-rose-200">{error}{/expired|invalid|used/i.test(error) && <Link to="/forgot-password" className="ml-1 underline">Request a new link</Link>}</div>}
            <button type="submit" disabled={loading || !meetsLength || !passwordsMatch} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-55">{loading ? "Updating password…" : "Reset password"}</button>
          </form>
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3"><FiShield className="mt-0.5 shrink-0 text-sm text-indigo-300" /><p className="text-[11px] leading-5 text-slate-500">This link is single-use. Updating your password signs out other sessions.</p></div>
        </>}
      </section>
      {!complete && <Link to="/login" className="mx-auto mt-5 inline-flex w-full items-center justify-center gap-2 py-2 text-xs font-medium text-slate-500 transition hover:text-indigo-300"><FiArrowLeft /> Back to sign in</Link>}
    </div>
  </main>;
}
