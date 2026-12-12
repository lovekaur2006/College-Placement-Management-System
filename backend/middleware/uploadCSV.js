import fs from "fs";
import path from "path";
import multer from "multer";

const DESTINATION = "uploads/csv";

// multer does not create the folder for you - if it is missing every
// upload fails with ENOENT.
fs.mkdirSync(DESTINATION, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, DESTINATION),

    filename: (req, file, cb) =>
        cb(null, `${Date.now()}${path.extname(file.originalname)}`)
});

const fileFilter = (req, file, cb) => {
    const isCsv =
        file.mimetype === "text/csv" ||
        file.mimetype === "application/vnd.ms-excel" ||
        file.mimetype === "application/octet-stream" ||
        file.originalname.toLowerCase().endsWith(".csv");

    cb(isCsv ? null : new Error("Only CSV files are allowed"), isCsv);
};

export default multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});
