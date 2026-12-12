import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);

// read-all is declared before /:id/read so "read-all" is never
// swallowed by the :id parameter.
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);

router.delete("/:id", deleteNotification);

export default router;
