import express from "express";
import protect from "../../middleware/authMiddleware.js"
import { allowRoles } from "../../middleware/roleMiddleware.js"

import { createVisitor, deleteVisitor, getVisitor, getVisitorById, updateVisitor } from "./visitors.controller.js";


const router = express.Router()

router.use(protect, allowRoles("admin", "employee"))
router.post("/", createVisitor)
router.get("/", getVisitor)
router.get("/:id", getVisitorById)
router.patch("/:id", updateVisitor)
router.delete("/:id", deleteVisitor)

export default router
