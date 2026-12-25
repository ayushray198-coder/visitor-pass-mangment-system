export const allowRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.role)) {
            return res.status(403).json({ success: false, code: "FORBIDDEN", message: "Access denied" })
        }

        next()
    }
}
