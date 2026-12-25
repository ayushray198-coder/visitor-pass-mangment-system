import express from "express"

import { createOrganization , getOrganizations, getCurrentOrganization, updateCurrentOrganization, deactivateCurrentOrganization } from "./organizations.controller.js"
import { allowRoles } from "../../middleware/roleMiddleware.js"


import protect from "../../middleware/authMiddleware.js"


const router = express.Router()

router.post("/create", protect, createOrganization)
router.get("/", getOrganizations)
router.get("/current", protect, allowRoles("admin"), getCurrentOrganization)
router.patch("/current", protect, allowRoles("admin"), updateCurrentOrganization)
router.delete("/current", protect, allowRoles("admin"), deactivateCurrentOrganization)

export default router
