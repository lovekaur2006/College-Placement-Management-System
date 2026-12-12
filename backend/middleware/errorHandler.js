import multer from "multer";

/**
 * Without this, a rejected upload (wrong file type, file too large)
 * crashes out of Express with an HTML error page, and the frontend's
 * response.json() throws "Unexpected token <".
 */
export const errorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const messages = {
            LIMIT_FILE_SIZE: "File is too large",
            LIMIT_UNEXPECTED_FILE: `Unexpected file field "${err.field}"`
        };

        return res.status(400).json({
            success: false,
            message: messages[err.code] || `Upload error: ${err.code}`
        });
    }

    if (err) {
        console.error("Unhandled error:", err);

        return res.status(err.status || 500).json({
            success: false,
            message: err.message || "Internal Server Error"
        });
    }

    return next();
};

export const notFound = (req, res) => {
    return res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};
