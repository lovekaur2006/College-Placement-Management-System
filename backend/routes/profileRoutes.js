import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import uploadResume from "../middleware/uploadResume.js";

import {
    createProfile,
    getProfile,
    updateProfile,
    uploadResumeFile
} from "../controllers/profileController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getProfile);
router.post("/", createProfile);
router.put("/", updateProfile);

router.post("/upload-resume", uploadResume.single("resume"), uploadResumeFile);

export default router;
