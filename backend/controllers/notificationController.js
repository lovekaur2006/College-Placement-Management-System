import query from "../utils/dbQuery.js";

const getStudentId = async (userId) => {
    const rows = await query(
        "SELECT id FROM student_profiles WHERE user_id = ?",
        [userId]
    );

    return rows.length > 0 ? rows[0].id : null;
};

// =====================================================
// GET /api/notifications
// =====================================================

export const getNotifications = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            // An admin, or a student with no profile yet.
            return res.status(200).json({
                success: true,
                notifications: [],
                unreadCount: 0
            });
        }

        const notifications = await query(
            `SELECT id, title, message, is_read, created_at
             FROM notifications
             WHERE student_id = ?
             ORDER BY created_at DESC`,
            [studentId]
        );

        return res.status(200).json({
            success: true,
            notifications: notifications.map((n) => ({
                ...n,
                is_read: Boolean(n.is_read)
            })),
            unreadCount: notifications.filter((n) => !n.is_read).length
        });

    } catch (error) {
        console.error("getNotifications:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// GET /api/notifications/unread-count
// =====================================================

export const getUnreadCount = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(200).json({ success: true, unreadCount: 0 });
        }

        const [row] = await query(
            `SELECT COUNT(*) AS unread
             FROM notifications
             WHERE student_id = ? AND is_read = FALSE`,
            [studentId]
        );

        return res.status(200).json({
            success: true,
            unreadCount: row.unread
        });

    } catch (error) {
        console.error("getUnreadCount:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// PATCH /api/notifications/:id/read
// =====================================================

export const markAsRead = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        // student_id in the WHERE clause stops one student marking
        // another student's notification as read.
        const result = await query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE id = ? AND student_id = ?`,
            [req.params.id, studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read"
        });

    } catch (error) {
        console.error("markAsRead:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// PATCH /api/notifications/read-all
// =====================================================

export const markAllAsRead = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const result = await query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE student_id = ? AND is_read = FALSE`,
            [studentId]
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
            updated: result.affectedRows
        });

    } catch (error) {
        console.error("markAllAsRead:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// DELETE /api/notifications/:id
// =====================================================

export const deleteNotification = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const result = await query(
            "DELETE FROM notifications WHERE id = ? AND student_id = ?",
            [req.params.id, studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted"
        });

    } catch (error) {
        console.error("deleteNotification:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
