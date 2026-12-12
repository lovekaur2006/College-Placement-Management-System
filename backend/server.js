import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

import "./config/db.js";

import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import driveRoutes from "./routes/driveRoutes.js";

import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

// -----------------------------------------------------
// CORS
// app.use(cors()) allows every origin, which is fine in
// development but will not work once you send cookies or
// deploy. Whitelist the Vite dev server explicitly.
// -----------------------------------------------------

const allowedOrigins = (
    process.env.CLIENT_URL || "http://localhost:5173,http://localhost:3000"
).split(",");

app.use(
    cors({
        origin: (origin, cb) => {
            // no origin = curl, Postman, same-origin
            if (!origin || allowedOrigins.includes(origin)) {
                return cb(null, true);
            }
            return cb(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded JDs and resumes
app.use("/uploads", express.static("uploads"));

// -----------------------------------------------------
// ROUTES
// -----------------------------------------------------

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);

// Student: dashboard, drives, applications
app.use("/api/student", studentRoutes);

app.use("/api/notifications", notificationRoutes);

// Admin: students, stats, applications
app.use("/api/admin", adminRoutes);

// Admin: placement drives.
// This must be registered AFTER /api/admin, otherwise adminRoutes'
// router.use(authMiddleware, adminMiddleware) never sees these paths.
app.use("/api/admin/drives", driveRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
});
