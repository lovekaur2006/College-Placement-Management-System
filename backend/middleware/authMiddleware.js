import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication token missing"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch (error) {
        // Distinguish expiry from tampering so the frontend knows
        // whether to log the user out silently or show an error.
        const expired = error.name === "TokenExpiredError";

        return res.status(401).json({
            success: false,
            code: expired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
            message: expired
                ? "Your session has expired. Please sign in again."
                : "Invalid authentication token"
        });
    }
};

export default authMiddleware;
