import express from "express"

import { getUsers, updateUserRole, updateUserStatus, createStaff, removeStaffAccess } from "./users.controller.js"

import { protect } from "../../middleware/authMiddleware.js"
import { allowRoles } from "../../middleware/roleMiddleware.js"

const router = express.Router()

router.get("/", protect, allowRoles("admin"), getUsers)
router.post("/create-staff", protect, allowRoles("admin"), createStaff)

router.patch("/:userId/role", protect, allowRoles("admin"), updateUserRole)
router.patch("/:userId/status", protect, allowRoles("admin"), updateUserStatus)
router.delete("/:userId/access", protect, allowRoles("admin"), removeStaffAccess)

export default router
