let sessionKnown = false;
const recoveryMarkerKey = "visitflow:session-refresh-active";

export const setSessionKnown = (value) => { sessionKnown = Boolean(value); };
export const hasKnownSession = () => sessionKnown;

export const beginSessionRecoverySignal = () => {
  const owner = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  try { localStorage.setItem(recoveryMarkerKey, JSON.stringify({ owner, expiresAt: Date.now() + 90_000 })); }
  catch { /* Native Web Locks still serialize refreshes when storage is unavailable. */ }
  return owner;
};

export const endSessionRecoverySignal = (owner) => {
  try {
    const current = JSON.parse(localStorage.getItem(recoveryMarkerKey) || "null");
    if (current?.owner === owner) localStorage.removeItem(recoveryMarkerKey);
  } catch { /* Storage can be unavailable in private browsing. */ }
};

export const waitForSessionRecovery = async () => {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    let current;
    try { current = JSON.parse(localStorage.getItem(recoveryMarkerKey) || "null"); }
    catch { return; }
    if (!current || current.expiresAt <= Date.now()) return;
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  }
};
