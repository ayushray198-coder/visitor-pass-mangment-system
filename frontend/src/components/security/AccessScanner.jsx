import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import toast from "react-hot-toast";
import { FiActivity, FiAlertCircle, FiArrowRight, FiCheckCircle, FiClock, FiLogIn, FiLogOut, FiRefreshCw, FiShield, FiUsers } from "react-icons/fi";
import { DashboardHeading, DashboardSection, StatCard } from "../dashboard/DashboardUI.jsx";
import { useCheckAction } from "../../hooks/checkLogs/useCheckAction.js";

const modes = {
  checkIn: { title: "Visitor check-in", eyebrow: "ENTRY CONTROL", description: "Scan a visitor pass to verify access and record their arrival.", action: "check-in", icon: <FiLogIn />, success: "Visitor checked in" },
  checkOut: { title: "Visitor check-out", eyebrow: "EXIT CONTROL", description: "Scan a pass for a visitor currently on site to record their departure.", action: "check-out", icon: <FiLogOut />, success: "Visitor checked out" },
};

export default function AccessScanner({ mode = "checkIn" }) {
  const config = modes[mode];
  const scannerRef = useRef(null);
  const inFlightRef = useRef(false);
  const scanHandlerRef = useRef(null);
  const [cameraState, setCameraState] = useState("Starting camera…");
  const [cameraError, setCameraError] = useState("");
  const [cameraPaused, setCameraPaused] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [counts, setCounts] = useState({ total: 0, success: 0, failed: 0 });
  const checkAction = useCheckAction();
  const runCheckAction = checkAction.mutateAsync;

  const verifyPass = useCallback(async (rawCode) => {
    const passCode = String(rawCode || "").trim();
    if (!passCode) {
      toast.error("Enter a pass code first");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    const scannerRunning = Boolean(scannerRef.current?.isScanning);
    if (scannerRunning) {
      try { scannerRef.current.pause(true); } catch { /* The camera may not be running. */ }
      setCameraPaused(true);
    }
    try {
      const data = await runCheckAction({ action: config.action, passCode });
      const visitor = data.data?.visitorId;
      const result = { ok: true, passCode, visitorName: visitor?.name || "Verified visitor", email: visitor?.email || "", time: new Date().toLocaleTimeString() };
      setLastResult(result);
      setRecentScans((current) => [result, ...current].slice(0, 5));
      setCounts((current) => ({ total: current.total + 1, success: current.success + 1, failed: current.failed }));
      toast.success(data.message || config.success);
    } catch (requestError) {
      const result = { ok: false, passCode, visitorName: "Pass not accepted", email: requestError.response?.data?.message || "Check failed", time: new Date().toLocaleTimeString() };
      setLastResult(result);
      setRecentScans((current) => [result, ...current].slice(0, 5));
      setCounts((current) => ({ total: current.total + 1, success: current.success, failed: current.failed + 1 }));
      toast.error(result.email);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [config.action, config.success, runCheckAction]);

  useEffect(() => {
    scanHandlerRef.current = verifyPass;
  }, [verifyPass]);

  useEffect(() => {
    let disposed = false;
    let scanner;
    const startCamera = async () => {
      try {
        const cameras = await Html5Qrcode.getCameras();
        if (disposed) return;
        const rearCamera = cameras.find((camera) => /back|rear|environment/i.test(camera.label));
        const camera = rearCamera || cameras[0];
        scanner = new Html5Qrcode("access-qr-reader", { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(camera?.id || { facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 }, (decodedText) => scanHandlerRef.current?.(decodedText), () => {});
        if (disposed) {
          scanner.stop().catch(() => {});
          return;
        }
        setCameraState(camera?.label || "Camera ready");
      } catch (error) {
        if (!disposed) {
          setCameraState("Camera unavailable");
          setCameraError(error?.message || "Allow camera access or use manual pass entry.");
        }
      }
    };
    startCamera();
    return () => {
      disposed = true;
      if (scanner?.isScanning) scanner.stop().catch(() => {});
      scannerRef.current = null;
    };
  }, []);

  const resumeCamera = () => {
    try {
      scannerRef.current?.resume();
      setCameraPaused(false);
      setCameraError("");
      setCameraState("Camera ready");
    } catch {
      setCameraError("Camera could not resume. Reload the page or use manual pass entry.");
    }
  };

  const submitManualCode = async (event) => {
    event.preventDefault();
    await verifyPass(manualCode);
    setManualCode("");
  };

  return <div className="space-y-6">
    <DashboardHeading eyebrow={config.eyebrow} title={config.title} description={config.description} action={<Link to="/dashboard/check-logs" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-300 hover:bg-white/[0.04]"><FiActivity /> Access logs</Link>} />
    <div className="grid gap-4 sm:grid-cols-3"><StatCard title="Scans this session" value={counts.total} icon={<FiShield />} note="Since this page was opened" /><StatCard title="Accepted" value={counts.success} icon={<FiCheckCircle />} accent="emerald" note="Successfully recorded" /><StatCard title="Needs review" value={counts.failed} icon={<FiAlertCircle />} accent="amber" note="Rejected or invalid scans" /></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
      <DashboardSection eyebrow="LIVE SCANNER" title="Scan visitor pass" description="Keep the QR code inside the frame. The scanner pauses after each attempt so a pass is not recorded twice.">
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-black/30"><div id="access-qr-reader" className="min-h-[300px] w-full overflow-hidden sm:min-h-[380px]" />{cameraPaused && <div className="absolute inset-0 grid place-items-center bg-slate-950/55 p-5 backdrop-blur-[2px]"><div className="text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/15 text-xl text-indigo-200">{lastResult?.ok ? <FiCheckCircle /> : config.icon}</span><p className="mt-3 text-sm font-semibold text-white">{lastResult?.ok ? "Scan recorded" : "Ready for next scan"}</p><button type="button" onClick={resumeCamera} disabled={loading} className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"><FiRefreshCw /> Scan another pass</button></div></div>}</div>
        <div className="mt-3 flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs text-slate-400"><span className={`h-2 w-2 rounded-full ${cameraError ? "bg-amber-400" : "bg-emerald-400"}`} />{cameraError ? "Manual mode available" : cameraState}</span>{cameraPaused && <span className="text-[10px] text-slate-600">Camera is paused between scans</span>}</div>
        {cameraError && <p className="mt-2 text-xs text-amber-300">{cameraError}</p>}
      </DashboardSection>
      <div className="space-y-6">
        <DashboardSection eyebrow="MANUAL FALLBACK" title="Enter pass code" description="Use this when the QR code is damaged or camera access is unavailable.">
          <form onSubmit={submitManualCode} className="space-y-3"><label className="block"><span className="sr-only">Pass code</span><input value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder="Enter pass code" autoComplete="off" spellCheck="false" className="h-12 w-full rounded-xl border border-white/[0.08] bg-slate-950/60 px-4 font-mono text-sm tracking-wider text-white outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-600 focus:border-indigo-500/50" /></label><button type="submit" disabled={loading || !manualCode.trim()} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Verifying…" : <>{config.icon} Verify {mode === "checkIn" ? "entry" : "exit"}</>}</button></form>
        </DashboardSection>
        <DashboardSection eyebrow="LAST RESULT" title="Scan details">
          {lastResult ? <div aria-live="polite" className={`rounded-2xl border p-4 ${lastResult.ok ? "border-emerald-400/15 bg-emerald-400/[0.05]" : "border-rose-400/15 bg-rose-400/[0.05]"}`}><p className={`text-sm font-semibold ${lastResult.ok ? "text-emerald-200" : "text-rose-200"}`}>{lastResult.visitorName}</p><p className="mt-1 text-xs text-slate-400">{lastResult.email}</p><div className="mt-3 flex flex-wrap gap-3 text-[10px] text-slate-500"><span className="font-mono">{lastResult.passCode}</span><span className="inline-flex items-center gap-1"><FiClock /> {lastResult.time}</span></div></div> : <div className="rounded-2xl border border-dashed border-white/[0.08] px-4 py-8 text-center"><p className="text-xs text-slate-400">No scan yet</p><p className="mt-1 text-[10px] text-slate-600">Your latest verification result appears here.</p></div>}
        </DashboardSection>
      </div>
    </div>
    <DashboardSection eyebrow="THIS SESSION" title="Recent scans" description="A local session list of the latest scan attempts." action={<Link to="/dashboard/check-logs" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-white">Full audit trail <FiArrowRight /></Link>}>
      {recentScans.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{recentScans.map((scan, index) => <div key={`${scan.passCode}-${scan.time}-${index}`} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-slate-950/30 p-3"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${scan.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/10 text-rose-300"}`}>{scan.ok ? <FiCheckCircle /> : <FiAlertCircle />}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-200">{scan.visitorName}</span><span className="mt-1 block truncate font-mono text-[10px] text-slate-500">{scan.passCode}</span></span><span className="shrink-0 text-[10px] text-slate-600">{scan.time}</span></div>)}</div> : <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/[0.08] p-4"><FiUsers className="text-slate-600" /><p className="text-xs text-slate-500">No scan attempts in this session.</p></div>}
    </DashboardSection>
  </div>;
}
