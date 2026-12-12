import query from "../utils/dbQuery.js";
import { withFileUrls } from "../utils/fileUrl.js";

// =====================================================
// STUDENT DASHBOARD
// GET /api/student/dashboard
// =====================================================

export const getDashboard = async (req, res) => {
    try {
        const userId = req.user.id;

        // BUG FIX: the original query selected full_name, branch, batch
        // and profile_completed but NOT id - then used profile[0].id as
        // the student_id in the next query, which was always undefined,
        // so eligibleDrives came back empty for everyone.
        const profile = await query(
            `SELECT id, full_name, roll_no, course, branch, batch,
                    cgpa, tenth_percentage, twelfth_percentage,
                    active_backlogs, phone_number, resume_path,
                    profile_completed
             FROM student_profiles
             WHERE user_id = ?`,
            [userId]
        );

        if (profile.length === 0) {
            // 200, not 404: "no profile yet" is a normal state for a
            // student who just registered. The frontend uses this to
            // redirect them to the profile form.
            return res.status(200).json({
                success: true,
                profileCompleted: false,
                profile: null,
                eligibleDrives: [],
                stats: {
                    totalDrives: 0,
                    eligibleDrives: 0,
                    applications: 0,
                    unreadNotifications: 0
                },
                message: "Complete your profile to unlock placement drives"
            });
        }

        const studentId = profile[0].id;

        const eligibleDrives = await query(
            `SELECT pd.id, pd.company_name, pd.company_logo, pd.job_role,
                    pd.package_lpa, pd.location, pd.deadline,
                    pd.jd_pdf_path, pd.google_form_link, pd.status,
                    pd.min_cgpa,
                    (a.id IS NOT NULL) AS has_applied
             FROM drive_eligibility de
             JOIN placement_drives pd ON pd.id = de.drive_id
             LEFT JOIN applications a
                    ON a.drive_id = pd.id AND a.student_id = de.student_id
             WHERE de.student_id = ?
             ORDER BY pd.deadline ASC`,
            [studentId]
        );

        const [counts] = await query(
            `SELECT
                (SELECT COUNT(*) FROM placement_drives
                 WHERE status = 'ACTIVE')                       AS total_drives,
                (SELECT COUNT(*) FROM drive_eligibility
                 WHERE student_id = ?)                          AS eligible_drives,
                (SELECT COUNT(*) FROM applications
                 WHERE student_id = ?)                          AS applications,
                (SELECT COUNT(*) FROM notifications
                 WHERE student_id = ? AND is_read = FALSE)      AS unread`,
            [studentId, studentId, studentId]
        );

        const recentNotifications = await query(
            `SELECT id, title, message, is_read, created_at
             FROM notifications
             WHERE student_id = ?
             ORDER BY created_at DESC
             LIMIT 5`,
            [studentId]
        );

        return res.status(200).json({
            success: true,
            profileCompleted: Boolean(profile[0].profile_completed),
            profile: withFileUrls(profile[0]),
            eligibleDrives: eligibleDrives.map((drive) => ({
                ...withFileUrls(drive),
                has_applied: Boolean(drive.has_applied)
            })),
            recentNotifications,
            stats: {
                totalDrives: counts.total_drives,
                eligibleDrives: counts.eligible_drives,
                applications: counts.applications,
                unreadNotifications: counts.unread
            }
        });

    } catch (error) {
        console.error("getDashboard:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
