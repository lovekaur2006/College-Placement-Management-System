import fs from "fs";
import path from "path";
import multer from "multer";

const DESTINATION = "uploads/jd";

fs.mkdirSync(DESTINATION, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, DESTINATION),

    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, unique + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const isPdf = file.mimetype === "application/pdf";
    cb(isPdf ? null : new Error("Only PDF files are allowed"), isPdf);
};

export default multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 }
});
