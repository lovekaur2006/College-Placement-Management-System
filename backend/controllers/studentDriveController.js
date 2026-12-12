import query from "../utils/dbQuery.js";
import { withFileUrls } from "../utils/fileUrl.js";

/**
 * Every student endpoint needs student_profiles.id, not users.id.
 * This resolves it once and returns a 404 the frontend can act on.
 */
const getStudentId = async (userId) => {
    const rows = await query(
        "SELECT id FROM student_profiles WHERE user_id = ?",
        [userId]
    );

    return rows.length > 0 ? rows[0].id : null;
};

const attachBranches = async (drives) => {
    if (drives.length === 0) return [];

    const ids = drives.map((d) => d.id);
    const placeholders = ids.map(() => "?").join(",");

    const branchRows = await query(
        `SELECT drive_id, branch FROM drive_branches
         WHERE drive_id IN (${placeholders})`,
        ids
    );

    return drives.map((drive) => ({
        ...withFileUrls(drive),
        branches: branchRows
            .filter((row) => row.drive_id === drive.id)
            .map((row) => row.branch)
    }));
};

// =====================================================
// DRIVES FOR THE LOGGED-IN STUDENT
// GET /api/student/drives           -> eligible only
// GET /api/student/drives?all=true  -> every drive, flagged
// =====================================================

export const getStudentDrives = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Complete your profile to see placement drives",
                drives: []
            });
        }

        const showAll = String(req.query.all) === "true";

        const drives = await query(
            `SELECT pd.*,
                    (de.id IS NOT NULL) AS is_eligible,
                    (a.id  IS NOT NULL) AS has_applied,
                    a.status AS application_status,
                    a.applied_at
             FROM placement_drives pd
             LEFT JOIN drive_eligibility de
                    ON de.drive_id = pd.id AND de.student_id = ?
             LEFT JOIN applications a
                    ON a.drive_id  = pd.id AND a.student_id  = ?
             ${showAll ? "" : "WHERE de.id IS NOT NULL"}
             ORDER BY pd.deadline ASC`,
            [studentId, studentId]
        );

        const withBranches = await attachBranches(drives);

        // A closed drive or a passed deadline can't be applied to.
        const now = Date.now();

        const decorated = withBranches.map((drive) => ({
            ...drive,
            is_eligible: Boolean(drive.is_eligible),
            has_applied: Boolean(drive.has_applied),
            is_open:
                drive.status === "ACTIVE" &&
                new Date(drive.deadline).getTime() > now
        }));

        return res.status(200).json({
            success: true,
            count: decorated.length,
            drives: decorated
        });

    } catch (error) {
        console.error("getStudentDrives:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// SINGLE DRIVE (student view)
// GET /api/student/drives/:id
// =====================================================

export const getStudentDriveById = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const drives = await query(
            `SELECT pd.*,
                    (de.id IS NOT NULL) AS is_eligible,
                    (a.id  IS NOT NULL) AS has_applied,
                    a.status AS application_status
             FROM placement_drives pd
             LEFT JOIN drive_eligibility de
                    ON de.drive_id = pd.id AND de.student_id = ?
             LEFT JOIN applications a
                    ON a.drive_id  = pd.id AND a.student_id  = ?
             WHERE pd.id = ?`,
            [studentId, studentId, req.params.id]
        );

        if (drives.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        const [drive] = await attachBranches(drives);

        return res.status(200).json({
            success: true,
            drive: {
                ...drive,
                is_eligible: Boolean(drive.is_eligible),
                has_applied: Boolean(drive.has_applied)
            }
        });

    } catch (error) {
        console.error("getStudentDriveById:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// APPLY TO A DRIVE
// POST /api/student/drives/:id/apply
//
// Records the click, then hands back the Google Form link
// for the frontend to open.
// =====================================================

export const applyToDrive = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Complete your profile before applying"
            });
        }

        const driveId = req.params.id;

        const drives = await query(
            "SELECT * FROM placement_drives WHERE id = ?",
            [driveId]
        );

        if (drives.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        const drive = drives[0];

        // Server-side guard: never trust the button being hidden.
        const eligible = await query(
            `SELECT id FROM drive_eligibility
             WHERE drive_id = ? AND student_id = ?`,
            [driveId, studentId]
        );

        if (eligible.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not eligible for this drive"
            });
        }

        if (drive.status !== "ACTIVE") {
            return res.status(409).json({
                success: false,
                message: "This drive is closed"
            });
        }

        if (new Date(drive.deadline).getTime() < Date.now()) {
            return res.status(409).json({
                success: false,
                message: "The deadline for this drive has passed"
            });
        }

        const existing = await query(
            `SELECT id FROM applications
             WHERE drive_id = ? AND student_id = ?`,
            [driveId, studentId]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "You have already applied for this drive",
                google_form_link: drive.google_form_link
            });
        }

        const result = await query(
            `INSERT INTO applications (drive_id, student_id, status)
             VALUES (?, ?, 'APPLIED')`,
            [driveId, studentId]
        );

        await query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES (?, ?, ?)`,
            [
                studentId,
                "Application Submitted",
                `Your application for ${drive.company_name} (${drive.job_role}) has been recorded. Complete the company form to finish applying.`
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Application recorded",
            applicationId: result.insertId,
            google_form_link: drive.google_form_link
        });

    } catch (error) {
        console.error("applyToDrive:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// MY APPLICATIONS
// GET /api/student/applications
// =====================================================

export const getMyApplications = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found",
                applications: []
            });
        }

        const applications = await query(
            `SELECT a.id, a.status, a.applied_at,
                    pd.id AS drive_id, pd.company_name, pd.job_role,
                    pd.package_lpa, pd.location, pd.deadline,
                    pd.jd_pdf_path, pd.google_form_link, pd.status AS drive_status
             FROM applications a
             JOIN placement_drives pd ON pd.id = a.drive_id
             WHERE a.student_id = ?
             ORDER BY a.applied_at DESC`,
            [studentId]
        );

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications: applications.map(withFileUrls)
        });

    } catch (error) {
        console.error("getMyApplications:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// WITHDRAW AN APPLICATION
// DELETE /api/student/applications/:id
// =====================================================

export const withdrawApplication = async (req, res) => {
    try {
        const studentId = await getStudentId(req.user.id);

        if (!studentId) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const result = await query(
            `DELETE FROM applications
             WHERE id = ? AND student_id = ? AND status = 'APPLIED'`,
            [req.params.id, studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message:
                    "Application not found, or it has already moved past the applied stage"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Application withdrawn"
        });

    } catch (error) {
        console.error("withdrawApplication:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
