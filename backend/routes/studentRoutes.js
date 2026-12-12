import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import { getDashboard } from "../controllers/dashboardController.js";

import {
    getStudentDrives,
    getStudentDriveById,
    applyToDrive,
    getMyApplications,
    withdrawApplication
} from "../controllers/studentDriveController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/dashboard", getDashboard);

router.get("/drives", getStudentDrives);
router.get("/drives/:id", getStudentDriveById);
router.post("/drives/:id/apply", applyToDrive);

router.get("/applications", getMyApplications);
router.delete("/applications/:id", withdrawApplication);

export default router;
