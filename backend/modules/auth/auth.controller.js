import {
  authenticateUser,
  beginSignup,
  getCurrentProfile,
  requestPasswordReset,
  resetPasswordWithToken,
  updateCurrentPassword,
  updateCurrentProfile,
  verifySignupOtp,
} from "./auth.service.js"
import { sendControllerError } from "../shared/http-error.js"

export const signup = async (req, res) => {
  try {
    await beginSignup(req.body, req.file?.path || "")
    return res.status(202).json({ success: true, message: "Verification code sent to your email." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const verifyOtp = async (req, res) => {
  try {
    const data = await verifySignupOtp(req.body.email, req.body.otp)
    return res.status(201).json({ success: true, message: "Account created successfully.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const login = async (req, res) => {
  try {
    const data = await authenticateUser(req.body.email, req.body.password)
    return res.status(200).json({ success: true, message: "Login successful.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const getCurrentUser = async (req, res) => {
  try {
    const data = await getCurrentProfile(req.user._id)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const updateCurrentUser = async (req, res) => {
  try {
    const data = await updateCurrentProfile(req.user._id, req.body)
    return res.status(200).json({ success: true, message: "Profile updated.", data })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const changeCurrentUserPassword = async (req, res) => {
  try {
    const token = await updateCurrentPassword(req.user._id, req.body)
    return res.status(200).json({ success: true, message: "Password changed. Other sessions have been signed out.", data: { token } })
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const forgotPassword = async (req, res) => {
  try {
    const result = await requestPasswordReset(req.body.email)
    return res.status(result.status).json(result.body)
  } catch (error) {
    return sendControllerError(res, error)
  }
}

export const resetPassword = async (req, res) => {
  try {
    await resetPasswordWithToken(req.params.token, req.body.password)
    return res.status(200).json({ success: true, message: "Password reset successful." })
  } catch (error) {
    return sendControllerError(res, error)
  }
}
