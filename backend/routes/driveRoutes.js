import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import uploadJD from "../middleware/uploadJD.js";

import {
    createDrive,
    getAllDrives,
    getDriveById,
    updateDrive,
    updateDriveStatus,
    deleteDrive,
    getEligibleStudents,
    recalculateEligibility
} from "../controllers/driveController.js";

const router = express.Router();

// Every route below is admin-only.
router.use(authMiddleware, adminMiddleware);

router.get("/", getAllDrives);
router.post("/", uploadJD.single("jd"), createDrive);

router.get("/:id", getDriveById);
router.put("/:id", uploadJD.single("jd"), updateDrive);
router.patch("/:id/status", updateDriveStatus);
router.delete("/:id", deleteDrive);

router.get("/:id/eligible-students", getEligibleStudents);
router.post("/:id/recalculate", recalculateEligibility);

export default router;
