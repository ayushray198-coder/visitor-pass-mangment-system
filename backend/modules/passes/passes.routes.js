import express from "express"

import protect from "../../middleware/authMiddleware.js"
import { genaratePass, getPasses , getSinglePass, revokePass} from "./passes.controller.js"
import { allowRoles } from "../../middleware/roleMiddleware.js"

const router = express.Router()

router.post("/generate", protect, allowRoles("admin","employee", "security"), genaratePass )
router.get("/" , protect,allowRoles("visitor","admin","employee"), getPasses)
router.get("/:id",protect,allowRoles("visitor", "admin","employee"), getSinglePass)
router.delete("/:id", protect, allowRoles("admin", "employee"), revokePass)
export default router
