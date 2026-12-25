import jwt from "jsonwebtoken";
import User from "../modules/users/user.model.js"
import Organization from "../modules/organizations/organization.model.js"

export const protect = async (req, res, next) => {
    try {
        const [scheme, token] = (req.headers.authorization || "").split(" ")

        if (scheme !== "Bearer" || !token) {
            return res.status(401).json({ message: "Bearer token required" })
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await User.findById(decoded.id).select("-password +authVersion")

        if (!user ) {
            return res.status(401).json({ message: "Unauthorized" })
        }

        if (user.isActive === false) {
            return res.status(403).json({ message: "Your account is inactive. Contact your organization administrator." })
        }

        if (user.role !== "visitor" && user.organizationId) {
            const activeOrganization = await Organization.exists({ _id: user.organizationId, isActive: true })
            if (!activeOrganization) return res.status(403).json({ message: "This organization is inactive. Contact your workspace administrator." })
        }

        if ((decoded.authVersion || 0) !== (user.authVersion || 0)) {
            return res.status(401).json({ message: "Your session has expired. Please sign in again." })
        }

        req.user = user
        req.orgId = user.organizationId
        req.role = user.role
        
        next()
    } catch (error) {
        res.status(401).json({ message: "Invalid token" })
    }
}


export default protect
