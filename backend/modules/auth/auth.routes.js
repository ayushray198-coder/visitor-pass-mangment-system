import express from "express"
import { signup, login, verifyOtp, forgotPassword, resetPassword, getCurrentUser, updateCurrentUser, changeCurrentUserPassword, refreshSession, logoutSession, getSession, getSessions, deleteSession, logoutAll } from "./auth.controller.js"
import { protect } from "../../middleware/authMiddleware.js"
import upload from "../../middleware/uploadMiddleware.js";
import { authRateLimit } from "../../middleware/authRateLimit.js"
const router = express.Router()

router.post("/signup", authRateLimit({ limit: 30, windowMs: 15 * 60_000 }), authRateLimit({ limit: 5, windowMs: 15 * 60_000, includeEmail: true }), upload.single("photo"), signup);
router.post("/verify-otp", authRateLimit({ limit: 30, windowMs: 15 * 60_000 }), authRateLimit({ limit: 10, windowMs: 15 * 60_000, includeEmail: true }), verifyOtp)
router.post("/login", authRateLimit({ limit: 40, windowMs: 15 * 60_000 }), authRateLimit({ limit: 10, windowMs: 15 * 60_000, includeEmail: true }), login)
router.post("/refresh", authRateLimit({ limit: 30, windowMs: 10 * 60_000 }), refreshSession)
router.post("/logout", authRateLimit({ limit: 30, windowMs: 10 * 60_000 }), logoutSession)
router.get("/session", authRateLimit({ limit: 120, windowMs: 60_000 }), getSession)
router.get("/me", protect, getCurrentUser)
router.patch("/me", protect, updateCurrentUser)
router.patch("/me/password", protect, changeCurrentUserPassword)
router.get("/sessions", protect, getSessions)
router.delete("/sessions/:sessionId", protect, deleteSession)
router.post("/logout-all", protect, logoutAll)
router.post("/forgot-password", authRateLimit({ limit: 5, windowMs: 15 * 60_000, includeEmail: true }), forgotPassword)
router.post("/reset-password/:token", authRateLimit({ limit: 10, windowMs: 15 * 60_000 }), resetPassword)

export default router;
