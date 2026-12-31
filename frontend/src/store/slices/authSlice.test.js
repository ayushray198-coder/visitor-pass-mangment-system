import assert from "node:assert/strict";
import test from "node:test";
import authReducer, { sessionAuthenticated, sessionEnded, sessionRecoveryRequired } from "./authSlice.js";

test("authenticated Redux state contains user metadata but no JWT fields", () => {
  const user = { id: "user-1", name: "Visitor", role: "visitor" };
  const state = authReducer(undefined, sessionAuthenticated(user));
  assert.equal(state.authStatus, "authenticated");
  assert.equal(state.isAuthenticated, true);
  assert.deepEqual(state.user, user);
  assert.equal("accessToken" in state, false);
  assert.equal("refreshToken" in state, false);
});

test("session recovery blocks authentication while preserving the previous account in memory", () => {
  const user = { id: "user-1", name: "Visitor", role: "visitor" };
  const authenticated = authReducer(undefined, sessionAuthenticated(user));
  const recovery = authReducer(authenticated, sessionRecoveryRequired({ canRecoverSession: true }));
  assert.equal(recovery.authStatus, "session_expired");
  assert.equal(recovery.isAuthenticated, false);
  assert.equal(recovery.canRecoverSession, true);
  assert.deepEqual(recovery.user, user);
});

test("authenticated state keeps only safe expiration metadata", () => {
  const user = { id: "user-1", role: "visitor" };
  const state = authReducer(undefined, sessionAuthenticated({
    user,
    accessTokenExpiresAt: "2026-01-02T00:00:00.000Z",
    refreshExpiresAt: "2026-01-08T00:00:00.000Z",
    refreshSessionAvailable: true,
  }));
  assert.equal(state.accessTokenExpiresAt, "2026-01-02T00:00:00.000Z");
  assert.equal(state.refreshExpiresAt, "2026-01-08T00:00:00.000Z");
  assert.equal(state.refreshSessionAvailable, true);
  assert.equal("accessToken" in state, false);
  assert.equal("refreshToken" in state, false);
});

test("ending a session clears the user and returns to unauthenticated state", () => {
  const authenticated = authReducer(undefined, sessionAuthenticated({ id: "user-1", role: "visitor" }));
  const state = authReducer(authenticated, sessionEnded());
  assert.equal(state.authStatus, "unauthenticated");
  assert.equal(state.isAuthenticated, false);
  assert.equal(state.user, null);
});
