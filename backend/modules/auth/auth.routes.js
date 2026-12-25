import express from "express"
import { signup, login, verifyOtp, forgotPassword, resetPassword, getCurrentUser, updateCurrentUser, changeCurrentUserPassword } from "./auth.controller.js"
import { protect } from "../../middleware/authMiddleware.js"
import upload from "../../middleware/uploadMiddleware.js";
const router = express.Router()

router.post("/signup", upload.single("photo"), signup);
router.post("/verify-otp", verifyOtp)
router.post("/login",login)
router.get("/me", protect, getCurrentUser)
router.patch("/me", protect, updateCurrentUser)
router.patch("/me/password", protect, changeCurrentUserPassword)
router.post("/forgot-password", forgotPassword)
router.post("/reset-password/:token", resetPassword)

export default router;
