import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

// NOTE: the file on disk is middleware/uploadCSV.js.
// The original project imported "../middleware/uploadCSV.js" while the
// file was named uploadcsv.js - that works on Windows but crashes on
// Linux/macOS and on deployment, because those filesystems are
// case-sensitive. Keep the file name and this import identical.
import uploadCSV from "../middleware/uploadCSV.js";

import {
    uploadStudentCSV,
    getAuthorizedStudents,
    addAuthorizedStudent,
    deleteAuthorizedStudent,
    getStudentProfiles,
    getStudentProfileById,
    getAdminStats,
    getAllApplications,
    updateApplicationStatus,
    broadcastNotification
} from "../controllers/adminController.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

// Authorized students
router.post("/upload-students", uploadCSV.single("file"), uploadStudentCSV);
router.get("/authorized-students", getAuthorizedStudents);
router.post("/authorized-students", addAuthorizedStudent);
router.delete("/authorized-students/:id", deleteAuthorizedStudent);

// Registered students
router.get("/students", getStudentProfiles);
router.get("/students/:id", getStudentProfileById);

// Analytics
router.get("/stats", getAdminStats);

// Applications
router.get("/applications", getAllApplications);
router.patch("/applications/:id/status", updateApplicationStatus);

// Notifications
router.post("/notifications", broadcastNotification);

export default router;
